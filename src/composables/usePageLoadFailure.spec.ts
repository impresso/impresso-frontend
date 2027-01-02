// @vitest-environment jsdom
import axios from 'axios'
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import {
  dismissPageLoadFailure,
  isPageLoadError,
  pageLoadFailure,
  refreshPage,
  reportPageLoadFailure,
  watchPageLoadFailures
} from './usePageLoadFailure'

const page = (script: string) =>
  `<html><head><script type="module" src="${script}"></script></head></html>`
const location = { assign: vi.fn(), reload: vi.fn() }
const missingFile = new TypeError(
  'Failed to fetch dynamically imported module: https://example.org/app/assets/Page-abc.js'
)

beforeEach(() => {
  document.head.innerHTML = '<script type="module" src="/app/assets/index-old.js"></script>'
  vi.spyOn(axios, 'get').mockResolvedValue({ data: page('/app/assets/index-new.js') })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  dismissPageLoadFailure()
  vi.restoreAllMocks()
  location.assign.mockReset()
  location.reload.mockReset()
})

describe('isPageLoadError', () => {
  it.each([
    'Failed to fetch dynamically imported module: https://example.org/Page.js',
    'error loading dynamically imported module: https://example.org/Page.js',
    'Importing a module script failed.',
    'Unable to preload CSS for /app/assets/Page.css'
  ])('recognises "%s"', message => {
    expect(isPageLoadError(new TypeError(message))).toBe(true)
  })

  it.each([new TypeError('Failed to fetch'), new Error('x is undefined'), null, undefined, 'text'])(
    'ignores %s',
    error => {
      expect(isPageLoadError(error)).toBe(false)
    }
  )
})

describe('reportPageLoadFailure', () => {
  it('finds a new version by its entry script', async () => {
    await reportPageLoadFailure()
    expect(pageLoadFailure.value).toBe('newVersion')
  })

  it('does not announce a new version when the deployed one is the same', async () => {
    vi.mocked(axios.get).mockResolvedValue({ data: page('/app/assets/index-old.js') })
    await reportPageLoadFailure()
    expect(pageLoadFailure.value).toBe('connection')
  })

  it('does not announce a new version when the server cannot be reached', async () => {
    vi.mocked(axios.get).mockRejectedValue(new Error('Network Error'))
    await reportPageLoadFailure()
    expect(pageLoadFailure.value).toBe('connection')
  })

  it('checks once when the same failure is reported twice', async () => {
    await Promise.all([reportPageLoadFailure(), reportPageLoadFailure('/app/topics')])
    expect(axios.get).toHaveBeenCalledOnce()
    refreshPage(location)
    expect(location.assign).toHaveBeenCalledWith('/app/topics')
  })
})

describe('refreshPage', () => {
  it('reloads the current page when no navigation failed', async () => {
    await reportPageLoadFailure()
    refreshPage(location)
    expect(location.reload).toHaveBeenCalledOnce()
    expect(location.assign).not.toHaveBeenCalled()
  })

  it('forgets the address when the message is dismissed', async () => {
    await reportPageLoadFailure('/app/topics')
    dismissPageLoadFailure()
    expect(pageLoadFailure.value).toBeNull()
    refreshPage(location)
    expect(location.reload).toHaveBeenCalledOnce()
  })
})

describe('watchPageLoadFailures', () => {
  const createTestRouter = (error: Error) => {
    const router = createRouter({
      history: createMemoryHistory('/app/'),
      routes: [
        { path: '/', component: { template: '<div />' } },
        { path: '/topics', component: () => Promise.reject(error) }
      ]
    })
    watchPageLoadFailures(router)
    return router
  }

  it('remembers the page the user wanted to open, with its query', async () => {
    const router = createTestRouter(missingFile)
    await router.push('/topics?q=ship').catch(() => {})
    await flushPromises()
    expect(pageLoadFailure.value).toBe('newVersion')
    refreshPage(location)
    expect(location.assign).toHaveBeenCalledWith('/app/topics?q=ship')
  })

  it('leaves other navigation errors alone', async () => {
    const error = new Error('x is undefined')
    await createTestRouter(error)
      .push('/topics')
      .catch(() => {})
    await flushPromises()
    expect(pageLoadFailure.value).toBeNull()
    expect(console.error).toHaveBeenCalledWith(error)
  })

  it('reports a component that fails to load without a navigation', async () => {
    createTestRouter(missingFile)
    window.dispatchEvent(new Event('vite:preloadError'))
    await flushPromises()
    expect(pageLoadFailure.value).toBe('newVersion')
  })
})
