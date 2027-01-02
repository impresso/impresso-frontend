import axios from 'axios'
import { ref } from 'vue'
import type { Router } from 'vue-router'

/**
 * - `newVersion`: a new version was deployed, so the files this page asks for are gone.
 * - `connection`: the file could not be loaded for another reason, such as a lost connection.
 */
export type PageLoadFailureReason = 'newVersion' | 'connection'

/** Why a part of the app could not be loaded. It is `null` when there is nothing to tell the user. */
export const pageLoadFailure = ref<PageLoadFailureReason | null>(null)

// The address the user wanted to open, when the failure stopped a navigation.
let targetHref: string | null = null

// Each browser has its own message. The last one is Vite's, for a missing style sheet.
const MESSAGES = [
  'Failed to fetch dynamically imported module', // Chromium
  'error loading dynamically imported module', // Firefox
  'Importing a module script failed', // Safari
  'Unable to preload CSS for'
]

/** Is this the error of a page or component file that could not be loaded? */
export function isPageLoadError(error: unknown): boolean {
  const message = (error as Error | null)?.message
  return typeof message === 'string' && MESSAGES.some(text => message.includes(text))
}

const getEntryScript = (page: Document) =>
  page.querySelector('script[type="module"][src]')?.getAttribute('src') ?? null

/** The name of the entry script changes with each version: compare it with the one on the server. */
async function findReason(): Promise<PageLoadFailureReason> {
  try {
    const { data } = await axios.get<string>(import.meta.env.VITE_APP_BASE_URL ?? '/', {
      responseType: 'text',
      timeout: 4000,
      headers: { 'Cache-Control': 'no-cache' }
    })
    const deployed = getEntryScript(new DOMParser().parseFromString(data, 'text/html'))
    return deployed && deployed !== getEntryScript(document) ? 'newVersion' : 'connection'
  } catch {
    return 'connection'
  }
}

let pendingCheck: Promise<void> | null = null

/** One failure can be reported more than once: the user still gets a single message. */
export function reportPageLoadFailure(href?: string): Promise<void> {
  if (href) targetHref = href
  pendingCheck ??= findReason().then(reason => {
    pageLoadFailure.value = reason
    pendingCheck = null
  })
  return pendingCheck
}

export function dismissPageLoadFailure() {
  pageLoadFailure.value = null
  targetHref = null
}

/** Loads the current version of the app, at the address the user wanted to open. */
export function refreshPage(location: Pick<Location, 'assign' | 'reload'> = window.location) {
  if (targetHref) {
    location.assign(targetHref)
  } else {
    location.reload()
  }
}

/** Reports pages and components that cannot be loaded, whether or not a link asked for them. */
export function watchPageLoadFailures(router: Router) {
  window.addEventListener('vite:preloadError', () => void reportPageLoadFailure())
  router.onError((error, to) => {
    if (!isPageLoadError(error)) {
      // the router only logs errors itself when it has no error handler
      console.error(error)
      return
    }
    console.warn('[pageLoadFailure] Could not load', to.fullPath, error)
    void reportPageLoadFailure(router.resolve(to).href)
  })
}
