import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { watch } from 'vue'
import { PlanImpressoUser, PlanNone, PlanResearcher } from '@/constants'
import { app, me, termsOfUse, userChangePlanRequest } from '@/services'
import { useJobsStore } from './jobs'
import { useUserStore } from './user'

vi.mock('@/services', () => ({
  app: { authenticate: vi.fn(), logout: vi.fn() },
  me: { find: vi.fn() },
  termsOfUse: { find: vi.fn() },
  userChangePlanRequest: { find: vi.fn() },
  jobs: { find: vi.fn() },
  MEDIA_COOKIE_NAME: 'media',
  MIDDLELAYER_MEDIA_PATH: '/media'
}))
vi.mock('@/util/auth', () => ({ decodeJwt: () => ({ bitmap: 'AQ==' }) }))

const notFound = Object.assign(new Error('Not found'), { code: 404 })

/** Sign in as a user with these groups and this answer to the plan request lookup. */
const login = (username: string, groups: string[], planRequest: unknown) => {
  vi.mocked(app.authenticate).mockResolvedValue({ accessToken: 'token', user: { username } } as any)
  vi.mocked(me.find).mockResolvedValue({
    username,
    groups: groups.map(name => ({ name }))
  } as any)
  if (planRequest instanceof Error) {
    vi.mocked(userChangePlanRequest.find).mockRejectedValue(planRequest)
  } else {
    vi.mocked(userChangePlanRequest.find).mockResolvedValue(planRequest as any)
  }
  return useUserStore().login({ email: `${username}@example.com`, password: 'test' })
}

describe('signing in with a different account', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal('localStorage', { removeItem: vi.fn() })
    setActivePinia(createPinia())
    vi.mocked(app.logout).mockResolvedValue(null as any)
    vi.mocked(termsOfUse.find).mockResolvedValue({ dateAcceptedTerms: '2026-01-01' } as any)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('does not keep the pending plan request of the previous user', async () => {
    const store = useUserStore()
    await login('ada', [], { status: 'pending' })
    expect(store.userPlan).toBe(PlanImpressoUser)

    await store.logout()
    expect(store.hasPendingChangePlanRequest).toBe(false)

    await login('ben', [], notFound)
    expect(store.userPlan).toBe(PlanNone)
  })

  it('replaces the pending plan request also without a logout', async () => {
    await login('ada', [], { status: 'pending' })
    await login('ben', [], { status: 'rejected' })
    expect(useUserStore().userPlan).toBe(PlanNone)
  })

  it('knows a pending plan request before the user is set', async () => {
    const store = useUserStore()
    const plans: string[] = []
    watch(
      () => store.userData,
      () => plans.push(store.userPlan),
      { flush: 'sync' }
    )
    await login('ada', [], { status: 'pending' })
    expect(plans).toEqual([PlanImpressoUser])
  })

  it('signs in when the plan request cannot be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await login('ada', [PlanResearcher], new Error('Timeout'))
    expect(useUserStore().userPlan).toBe(PlanResearcher)
  })

  it('clears the tasks of the previous user at logout, also when the server fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await login('ada', [], notFound)
    const jobs = useJobsStore()
    jobs.$patch({ items: [{ id: 7 } as any], totalItems: 1, pendingAdditionIds: [7] })
    vi.mocked(app.logout).mockRejectedValue(new Error('Offline'))

    await useUserStore().logout()
    expect(jobs.$state).toMatchObject({ items: [], totalItems: 0, pendingAdditionIds: [] })
  })
})
