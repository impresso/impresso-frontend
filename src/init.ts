import { decodeJwt } from './util/auth'
import {
  app as appService,
  termsOfUse as termsOfUseService,
  userChangePlanRequest as userChangePlanRequestService,
  version as versionService
} from '@/services'
import { PlanNone } from './constants'
import type {
  ImpressoDataProvider,
  ImpressoFeatures,
  ImpressoGlobalMetadata
} from './models/ImpressoMetadata'
import type { TermsOfUse, UserChangePlanRequest } from './services/types'
import { reducedTimeoutPromise } from './services/utils'
import { useNotificationsStore } from './stores/notifications'
import { useUserStore } from './stores/user'
import { loadAnnouncement } from './composables/useAnnouncement'
import { isMaintenanceEnabled } from './util/maintenance'

export type Features = ImpressoFeatures

const DefaultImpressoFeatures = {
  textReuse: { enabled: true },
  viewPlans: { enabled: true },
  specialMemberships: { enabled: true },
  specialMembershipRequests: { enabled: false },
  enableUserCollection: { enabled: true },
  quota: { enabled: true }
} satisfies Features

type ApiVersion = {
  version: string
  branch: string
  revision: string
}

type DocumentsDateSpan = {
  firstDate: string
  lastDate: string
}

type VersionResponse = {
  version: string
  apiVersion: ApiVersion
  documentsDateSpan: DocumentsDateSpan
  newspapers: Record<string, unknown>
  features: Features
  partnerInstitutions?: ImpressoDataProvider[]
}

export const loadVersion = async () => {
  const res: VersionResponse = await Promise.race([
    reducedTimeoutPromise({
      ms: 2450,
      service: 'version'
    }),
    versionService.find().then(res => {
      console.info('[init:loadVersion] Version data loaded:', res)
      return res
    })
  ])
    .then(res => ({
      version: res.version,
      apiVersion: res.apiVersion,
      documentsDateSpan: res.documentsDateSpan,
      newspapers: res.newspapers,
      features: res.features,
      partnerInstitutions: res.partnerInstitutions
    }))
    .catch(err => {
      console.warn('[init:loadVersion] error:', err)
      return {
        apiVersion: { version: 'n/a', branch: 'n/a', revision: 'n/a' },
        version: 'n/a',
        documentsDateSpan: { firstDate: '1700-01-01', lastDate: new Date().toISOString() },
        newspapers: {},
        features: DefaultImpressoFeatures
      } as VersionResponse
    })

  console.info(
    '%cimpresso-middle-layer version',
    'font-weight: bold',
    '\n - tag:',
    res.apiVersion.version,
    '\n - branch:',
    res.apiVersion.branch,
    `\n - url: https://github.com/impresso/impresso-middle-layer/commit/${res.apiVersion.revision}`,
    '\n - name:',
    res.version,
    '\n - date range: ',
    res.documentsDateSpan,
    '\n - features:',
    res.features
  )
  const glob: ImpressoGlobalMetadata = window
  glob.impressoFrontendVersion = import.meta.env.VITE_GIT_TAG
  glob.impressoFrontendRevision = import.meta.env.VITE_GIT_REVISION
  glob.impressoFrontendBranch = import.meta.env.VITE_GIT_BRANCH
  glob.impressoVersion = res.version
  glob.impressoApiVersion = res.apiVersion
  glob.impressoDocumentsDateSpan = res.documentsDateSpan
  glob.impressoNewspapers = res.newspapers
  glob.impressoDataProviders = res.partnerInstitutions

  glob.impressoFeatures = { ...DefaultImpressoFeatures, ...res.features }
  glob.impressoDocumentsYearSpan = {
    firstYear: new Date(res.documentsDateSpan.firstDate).getFullYear(),
    lastYear: new Date(res.documentsDateSpan.lastDate).getFullYear()
  }
  glob.impressoInfo = {
    frontend: {
      version: glob.impressoFrontendVersion,
      revision: glob.impressoFrontendRevision,
      branch: glob.impressoFrontendBranch,
      gitRepoUrl: import.meta.env.VITE_APP_GIT_REPO,
      gitCommitUrl: `${import.meta.env.VITE_APP_GIT_REPO}/commit/${glob.impressoFrontendRevision}`,
      gitCommitUrlLabel: import.meta.env.VITE_APP_GIT_REPO.split('/').slice(3, 5).join('/')
    },
    middleLayer: {
      version: glob.impressoApiVersion.version ?? 'latest',
      revision: glob.impressoApiVersion.revision,
      branch: glob.impressoApiVersion.branch,
      gitRepoUrl: import.meta.env.VITE_MIDDLE_LAYER_GIT_REPO,
      gitCommitUrl: `${import.meta.env.VITE_MIDDLE_LAYER_GIT_REPO}/commit/${glob.impressoApiVersion.revision}`,
      gitCommitUrlLabel: import.meta.env.VITE_MIDDLE_LAYER_GIT_REPO.split('/').slice(3, 5).join('/')
    },
    project: {
      repoUrl: import.meta.env.VITE_PROJECT_GIT_URL,
      repoUrlLabel: import.meta.env.VITE_PROJECT_GIT_LABEL
    }
  }
}

export const initSequence = async () => {
  if (isMaintenanceEnabled(import.meta.env.VITE_MAINTENANCE)) {
    void loadAnnouncement()
  }
  await loadVersion()
  const userStore = useUserStore()
  let shouldRefreshUser = false

  await Promise.race([
    appService.reAuthenticate(true),
    reducedTimeoutPromise({ ms: 2000, service: 'app.reAuthenticate' })
  ])
    .catch(err => {
      if (err.code === 401) {
         
        console.debug('[init:initSequence] Not authenticated (status 401):', err.message)
        if (userStore.user) {
           
          console.debug(
            '[init:initSequence] Authentication failed. However, previous user metadata are still present in localStorage. Forcing logout.'
          )
          userStore.logout()
          const notificationsStore = useNotificationsStore()
          notificationsStore.displayError({
            error: err,
            origin: 'services.app.reAuthenticate'
          })
        }
      } else {
        console.error(err)
      }
    })
    .then((res: any) => {
      if (!res) {
        console.debug('[init:initSequence] No reAuthenticateResponse')
        // force logout
        if (userStore.user) {
          userStore.logout()
        }
        return
      }
      const payload = decodeJwt(res.accessToken)
      const { bitmap, groups } = payload
       
      console.debug('[init:initSequence] Loading app & data version:', Object.keys(res))
      console.debug(
        '[init:initSequence] from JWT - uid:',
        res.user.uid,
        '- bitmap:',
        bitmap,
        '- groups:',
        groups
      )
      userStore.setBitmap(bitmap)
      shouldRefreshUser = true
    })
  if (!shouldRefreshUser) {
    return
  }
  console.debug('[init:initSequence] refreshUser()')
  await userStore.refreshUser()
}

export const initUserTermsOfUse = async () => {
  const userStore = useUserStore()
  if (!userStore.user) {
    console.debug('[init:initUserTermsOfUse] No user data available, skipping eligibility check.')
    return
  }
  // check terms of use acceptance
  const termsOfuse: TermsOfUse | null = await termsOfUseService
    .find()
    .then((data: TermsOfUse) => {
      console.debug('[init:initUserTermsOfUse] call termsOfUseService.find() success:', data)
      return data
    })
    .catch(err => {
      console.error(
        '[init:initUserTermsOfUse] call termsOfUseService.find() error:',
        err.message,
        err.data,
        err.code
      )
      return null
    })
  // setAcceptTermsDate also flags termsOfUseChecked, so the UI knows the
  // ToU status is resolved even when the lookup failed.
  if (!termsOfuse?.dateAcceptedTerms) {
    console.debug('[init:initUserTermsOfUse] No terms of use accepted date found.')
    userStore.setAcceptTermsDate(null)
    return
  } else {
    userStore.setAcceptTermsDate(new Date(termsOfuse.dateAcceptedTerms).toISOString())
  }
}

export const initUserPlan = async () => {
  const userStore = useUserStore()
  if (!userStore.user) {
    console.debug('[init:initUserPlan] No user data available, skipping plan check.')
    return
  }
  console.debug('[init:initUserPlan] Checking user plan...', userStore.userPlan)

  if (userStore.userPlan !== PlanNone) {
    console.debug('[init:initUserPlan] User has a valid plan:', userStore.userPlan)
    // user has a valid plan, no need to check further
    return
  }

  console.debug(
    '[init:initUserPlan] User has no plan, check igf there is a pending plan change request.'
  )
  const userChangePlanRequest: UserChangePlanRequest | null = await userChangePlanRequestService
    .find()
    .then((data: UserChangePlanRequest) => {
      console.info('[init:initUserPlan] @useEffect - userChangePlanRequestService', data)
      return data
    })
    .catch(err => {
      if (err.code === 404) {
        // If no change plan request exists, we can ignore this error
        console.warn(
          '[init:initUserPlan] No change plan request found, ignoring error:',
          err.message
        )
      } else {
        console.error('[init:initUserPlan] Error fetching change plan request:', err)
      }
      return null
    })
  if (userChangePlanRequest && userChangePlanRequest.status === 'pending') {
    console.debug('[init:initUserPlan] User has a pending change plan request!')
    userStore.setPendingChangePlanRequest(true)
  } else {
    console.debug('[init:initUserPlan] No pending change plan request found.')
    userStore.setPendingChangePlanRequest(false)
  }
}

export const initSequenceDone = () => {
  const notificationsStore = useNotificationsStore()
  notificationsStore.setInitSequenceDone()
  console.debug('[init:initSequenceDone] Init sequence done.')
}
