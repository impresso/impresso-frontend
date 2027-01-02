import { defineStore } from 'pinia'
import {
  app,
  MEDIA_COOKIE_NAME,
  me as meService,
  termsOfUse as termsOfUseService,
  MIDDLELAYER_MEDIA_PATH
} from '@/services'
import User from '@/models/User'
import {
  InstitutionalAccessGroup,
  PlanEducational,
  PlanGuest,
  PlanImpressoUser,
  PlanNone,
  PlanResearcher,
  SpecialMembershipRequestsEnabledGroup
} from '@/constants'
import { useUserPlanRequest } from '@/composables/useUserPlanRequest'
import { useFeaturesStore } from '@/stores/features'
import { useJobsStore } from '@/stores/jobs'
import { removeCookie, setCookie } from '@/util/cookies'
import { TermsOfUse } from '@/services/types'
import { decodeJwt } from '@/util/auth'
import type { ImpressoGlobalMetadata } from '@/models/ImpressoMetadata'

export interface State {
  userData: User | false
  bitmap: string
  rememberCredentials: boolean
  redirectionParams: any
  acceptTermsDate: string | null
  acceptTermsDateOnLocalStorage: string | null
  // true once the ToU status is known, i.e. after a successful or failed
  // terms-of-use lookup. Needed so UIs can tell "not accepted" apart from
  // "not fetched yet", which is not persisted across reloads.
  termsOfUseChecked: boolean
  hasPendingChangePlanRequest: boolean
}

interface IAuthResult {
  accessToken?: string
  authentication?: {
    payload?: {
      exp?: number // expiration timestamp
    }
  }
  user?: User
}

export const useUserStore = defineStore('user', {
  state: (): State => ({
    userData: false,
    bitmap: 'AQ==',
    rememberCredentials: false,
    redirectionParams: {},
    // this is not stored on localStorage, and if it is not null is a ISO date string
    acceptTermsDate: null,
    // this is stored on localStorage
    acceptTermsDateOnLocalStorage: null,
    termsOfUseChecked: false,
    //
    hasPendingChangePlanRequest: false
  }),
  getters: {
    user(state) {
      return state.userData
    },
    isLoggedIn(state) {
      return state.userData !== false
    },
    userPlan(state) {
      if (!state.acceptTermsDate) {
        return PlanGuest
      }
      let userPlan = state.userData !== null ? PlanNone : PlanGuest
      if (state.userData && Array.isArray(state.userData?.groups)) {
        const SortedAvailablePlans = [PlanResearcher, PlanEducational, PlanImpressoUser]
        for (const planName of SortedAvailablePlans) {
          if (state.userData.groups.some(g => g.name === planName)) {
            userPlan = planName
            break
          }
        }
      }
      if (userPlan === PlanNone && state.hasPendingChangePlanRequest) {
        userPlan = PlanImpressoUser // default to Impresso User if no plan is set but there is a pending request
      }
      return userPlan
    },
    userHasInstitutionAccess(state) {
      if (state.userData && Array.isArray(state.userData?.groups)) {
        return state.userData.groups.some(g => g.name === InstitutionalAccessGroup)
      }
      return false
    },
    userHasSpecialMembershipRequestsGroup(state) {
      if (state.userData && Array.isArray(state.userData?.groups)) {
        return state.userData.groups.some(g => g.name === SpecialMembershipRequestsEnabledGroup)
      }
      return false
    }
  },
  actions: {
    setAcceptTermsDate(date: string | null) {
      this.acceptTermsDate = date
      this.acceptTermsDateOnLocalStorage = date
      this.termsOfUseChecked = true
    },
    setPendingChangePlanRequest(v: boolean) {
      this.hasPendingChangePlanRequest = v
    },
    setBitmap(bitmap: string) {
      this.bitmap = bitmap
    },
    logout() {
      return (app as any)
        .logout()
        .catch(err => {
          console.error('error in store/User/LOGOUT')
          console.error(err)
        })
        .finally(() => {
          // remove from localstorage
          localStorage.removeItem('feathers-jwt')
          removeCookie(MEDIA_COOKIE_NAME, MIDDLELAYER_MEDIA_PATH)
          // clean terms date and bitmap
          this.userData = false
          this.bitmap = 'AQ=='
          this.acceptTermsDate = null
          this.acceptTermsDateOnLocalStorage = null
          this.termsOfUseChecked = false
          // the next user may have another plan and other tasks
          this.hasPendingChangePlanRequest = false
          useJobsStore().$reset()
          // restore the global feature flags, dropping group-based overrides
          useFeaturesStore().setFeatures(
            (window as unknown as ImpressoGlobalMetadata).impressoFeatures
          )
        })
    },
    setUserData(user: User | false) {
      if (user) {
        this.userData = new User({ ...user })
      } else {
        this.userData = false
      }
    },
    // Temporary: enable features reserved to selected user groups. It only
    // ever turns a feature on, so the global flag keeps working as before.
    applyGroupFeatures() {
      if (this.userHasSpecialMembershipRequestsGroup) {
        useFeaturesStore().setFeatureEnabled('specialMembershipRequests', true)
      }
    },
    async refreshUser() {
      return meService
        .find()
        .then(d => {
          console.info('[store/user]', d)
          const user = new User({
            ...d
          })
          this.userData = user
          this.applyGroupFeatures()
          return user
        })
        .catch(err => {
          if (err.response?.status === 401) {
            this.userData = false
          }
          throw err
        })
    },
    async login({ email, password }: { email: string; password: string }) {
      const authResult = await app.authenticate({ strategy: 'local', email, password })

      const { accessToken, authentication, user: partialUser } = authResult as IAuthResult
      const { bitmap } = decodeJwt(accessToken)
      console.info('[store/user] Authentication response:', Object.keys(authResult))
      this.setBitmap(bitmap)

      const { isPending, fetchPlanRequest } = useUserPlanRequest()
      const planRequestLoaded = fetchPlanRequest()

      const termsOfuse: TermsOfUse | null = await termsOfUseService
        .find()
        .then((data: TermsOfUse) => {
          console.debug('[store/user] call termsOfUseService.find() success:', data)
          return data
        })
        .catch(err => {
          console.error(
            '[store/user] call termsOfUseService.find() error:',
            err.message,
            err.data,
            err.code
          )
          return null
        })
      // setAcceptTermsDate also flags termsOfUseChecked, so the Terms of Use
      // modal knows the status is resolved and opens if the user has not accepted.
      if (termsOfuse && termsOfuse.dateAcceptedTerms) {
        this.setAcceptTermsDate(new Date(termsOfuse.dateAcceptedTerms).toISOString())
      } else {
        console.warn('[store/user] termsOfuse is null or dateAcceptedTerms is undefined.')
        this.setAcceptTermsDate(null)
      }

      console.debug('[store/user] user', partialUser.username, 'logged in!')

      // Set the access token in a cookie on the media path only.
      // It is used to authorize the use of media files: images, audio.
      setCookie(MEDIA_COOKIE_NAME, accessToken, {
        expires: new Date(authentication?.payload?.exp * 1000),
        sameSite: window.location.hostname === 'dev.impresso-project.ch' ? 'None' : 'Lax', // allow cross-site cookie in dev environment.
        secure: window.location.hostname !== 'localhost', // allow non-secure cookie on localhost
        path: MIDDLELAYER_MEDIA_PATH
      })

      // Not using cookies to exclude CSRF attacks (https://feathersjs.com/guides/security)
      // const expiredDate = new Date(authentication?.payload?.exp * 1000)
      // document.cookie =
      //   'feathers-jwt=' + accessToken + '; expires=' + expiredDate.toUTCString() + '; path=/'
      // Known before the user data are set: otherwise a user who is waiting for
      // a plan would be asked to select one.
      await planRequestLoaded
      this.setPendingChangePlanRequest(isPending.value)

      const user = await this.refreshUser()
      return user
    },
    setRememberCredentials(remember: boolean) {
      this.rememberCredentials = remember
    },
    setRedirectionRoute(params) {
      console.debug('[tores/user] setRedirectionRoute params:', params)
      this.redirectionParams = params
    }
  },
  persist: { paths: ['rememberCredentials', 'userData', 'acceptTermsDateOnLocalStorage'] }
})
