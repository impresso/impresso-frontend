import axios from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('axios', () => ({ default: { get: vi.fn() } }))
vi.mock('@/services', () => ({
  app: { reAuthenticate: vi.fn().mockResolvedValue(null) },
  version: {
    find: vi.fn().mockResolvedValue({
      version: 'test',
      apiVersion: { version: 'test', branch: 'test', revision: 'test' },
      documentsDateSpan: { firstDate: '1900-01-01', lastDate: '2000-01-01' },
      newspapers: {},
      features: {}
    })
  },
  termsOfUse: {},
  userChangePlanRequest: {}
}))
vi.mock('@/services/utils', () => ({
  reducedTimeoutPromise: () => new Promise(() => {})
}))
vi.mock('@/stores/user', () => ({
  useUserStore: () => ({ user: null })
}))
vi.mock('@/stores/notifications', () => ({
  useNotificationsStore: vi.fn()
}))

describe('startup maintenance announcement', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.resetModules()
    vi.clearAllMocks()
  })

  it.each([
    ['false', false],
    [undefined, false],
    ['true', true]
  ])('loads an announcement with maintenance %s: %s', async (value, enabled) => {
    vi.stubEnv('VITE_MAINTENANCE', value)
    vi.stubEnv('VITE_ANNOUNCEMENT_MD_URL', 'https://example.com/announcement.md')
    vi.stubEnv('VITE_APP_GIT_REPO', 'https://example.com/app')
    vi.stubEnv('VITE_MIDDLE_LAYER_GIT_REPO', 'https://example.com/api')
    vi.stubGlobal('localStorage', { getItem: vi.fn(() => null) })
    vi.mocked(axios.get).mockResolvedValue({ data: '---\nid: notice\n---\nMaintenance message' })

    const { initSequence } = await import('@/init')
    const { announcement } = await import('@/composables/useAnnouncement')
    await initSequence()

    if (enabled) {
      expect(axios.get).toHaveBeenCalledOnce()
      expect(announcement.value).toMatchObject({ id: 'notice', body: 'Maintenance message' })
    } else {
      expect(axios.get).not.toHaveBeenCalled()
      expect(announcement.value).toBeNull()
    }
  })
})
