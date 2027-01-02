import { defineStore } from 'pinia'
import type { FacetType } from '@/models'

export interface State {
  lastNotificationDate: string
  /** Highest job id the user has already seen in the tasks dropdown. */
  lastSeenJobId: number
  language_code: string
  cookiesAccepted: boolean
  searchDisplayStyle: string
  /**
   * If true or not set - show extended datalab code in the
   * 'try in datalab' modal.
   */
  showExtendedDatalabCode: boolean
  /** If true, the guide of the Corpus overview opens by itself. False once the user closed it. */
  showGettingStartedInSourcesOverview: boolean
  /** If true, the Navigator of the Corpus overview opens reduced. */
  sourcesOverviewNavigatorReduced: boolean
  /** Facets that the user keeps at the top of the facet list, on all pages. */
  pinnedFacetTypes: FacetType[]
}

export const useSettingsStore = defineStore('settings', {
  state: (): State => ({
    lastNotificationDate: new Date(0).toISOString(),
    lastSeenJobId: 0,
    language_code: 'en',
    cookiesAccepted: false,
    searchDisplayStyle: 'list',
    showExtendedDatalabCode: true,
    showGettingStartedInSourcesOverview: true,
    // On phones, the open navigator would cover the timeline.
    sourcesOverviewNavigatorReduced: window.innerWidth < 768,
    pinnedFacetTypes: []
  }),
  getters: {
    lastNotificationDateAsDate(state) {
      return new Date(state.lastNotificationDate)
    }
  },
  actions: {
    updateLastNotificationDate(date?: Date) {
      this.lastNotificationDate = date != null ? date.toISOString() : new Date().toISOString()
    },
    updateLastSeenJobId(id: number) {
      if (id > this.lastSeenJobId) this.lastSeenJobId = id
    },
    setLanguageCode(code: string) {
      this.language_code = code
    },
    setCookiesAccepted(accepted: boolean) {
      this.cookiesAccepted = accepted
    },
    updateSearchDisplayStyle(style: string) {
      this.searchDisplayStyle = style
    },
    setShowExtendedDatalabCode(show: boolean) {
      this.showExtendedDatalabCode = show
    },
    setShowGettingStartedInSourcesOverview(show: boolean) {
      this.showGettingStartedInSourcesOverview = show
    },
    setSourcesOverviewNavigatorReduced(reduced: boolean) {
      this.sourcesOverviewNavigatorReduced = reduced
    },
    togglePinnedFacetType(type: FacetType) {
      this.pinnedFacetTypes = this.pinnedFacetTypes.includes(type)
        ? this.pinnedFacetTypes.filter(pinnedType => pinnedType !== type)
        : [...this.pinnedFacetTypes, type]
    }
  },
  persist: {
    paths: [
      'termsAgreed',
      'cookiesAccepted',
      'lastNotificationDate',
      'lastSeenJobId',
      'language_code',
      'searchDisplayStyle',
      'showExtendedDatalabCode',
      'showGettingStartedInSourcesOverview',
      'sourcesOverviewNavigatorReduced',
      'pinnedFacetTypes'
    ]
  }
})
