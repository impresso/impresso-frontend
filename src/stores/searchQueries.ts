import { defineStore } from 'pinia'
import { serializeFilters } from '@/logic/filters'
import {
  buildIntersection,
  queryParameterToComparable,
  serializeComparable
} from '@/logic/searchQueriesComparison'
import { getLatestSerializedSearchQuery, setLatestSerializedSearchQuery } from '@/logic/storage'

export const SearchQueryHistoryLimit = 10

export interface SearchQueryHashEntry {
  hash: string
  createdAt?: number
  timestamp: number
  summary?: string
}

export interface LatestComparison {
  /** URL parameters of the Inspect & Compare page: left, right, mode, ... */
  query: Record<string, string>
  /** The latest search query at the time the comparison was open. */
  searchQuery: string
}

export interface SearchQueriesState {
  entries: SearchQueryHashEntry[]
  latestComparison: LatestComparison | null
}

interface VisitedRoute {
  name?: unknown
  query: Record<string, unknown>
}

const firstString = (value: unknown): string | undefined => {
  const first = Array.isArray(value) ? value[0] : value
  return typeof first === 'string' ? first : undefined
}

/** Same serialization for the same filters; also resolves `c:<collection id>`. */
const normalize = (value: string | undefined): string =>
  serializeComparable(queryParameterToComparable(value)) ?? ''

export const useSearchQueriesStore = defineStore('searchQueries', {
  state: (): SearchQueriesState => ({
    entries: [],
    latestComparison: null
  }),
  getters: {
    all(state): SearchQueryHashEntry[] {
      return state.entries
    },
    byHash: state => {
      return (hash: string): SearchQueryHashEntry | undefined => {
        return state.entries.find(entry => entry.hash === hash)
      }
    },
    latest(state): SearchQueryHashEntry | undefined {
      return state.entries[0]
    },
    /**
     * URL parameters for the link to Inspect & Compare. Leads back to the latest
     * comparison as long as the current search query comes from it (A, B, the results
     * in common, or a query that has not changed since). Otherwise the current search
     * query starts a new comparison.
     */
    compareRouteQuery: state => {
      return (searchQuery: string): Record<string, string> => {
        const newComparison = { left: searchQuery }
        if (state.latestComparison == null) return newComparison

        const { query, searchQuery: previousSearchQuery } = state.latestComparison
        const sides = [query.left, query.right].map(normalize).filter(side => side !== '')
        if (sides.length === 0) return newComparison

        const common = buildIntersection(
          queryParameterToComparable(query.left),
          queryParameterToComparable(query.right)
        ).filters
        const related = [
          ...sides,
          normalize(previousSearchQuery),
          ...(common != null ? [normalize(serializeFilters(common))] : [])
        ]
        return related.includes(normalize(searchQuery)) ? query : newComparison
      }
    }
  },
  actions: {
    recordHash(hash: string, summary?: string) {
      const normalizedHash = hash.trim()
      if (!normalizedHash) {
        return
      }

      const now = Date.now()
      const existingIndex = this.entries.findIndex(entry => entry.hash === normalizedHash)

      if (existingIndex !== -1) {
        const existingEntry = this.entries[existingIndex]
        const updatedEntry: SearchQueryHashEntry = {
          ...existingEntry,
          createdAt: existingEntry.createdAt ?? existingEntry.timestamp,
          timestamp: now,
          summary: summary ?? existingEntry.summary
        }
        this.entries.splice(existingIndex, 1)
        this.entries.unshift(updatedEntry)
        return
      }

      this.entries.unshift({
        hash: normalizedHash,
        createdAt: now,
        timestamp: now,
        summary
      })

      if (this.entries.length > SearchQueryHistoryLimit) {
        this.entries = this.entries.slice(0, SearchQueryHistoryLimit)
      }
    },
    /**
     * Remember what the user is looking at, so that the links of the main menu can
     * lead back to it. To be called for each visited route.
     * It does not add to `entries`: that list shows the summary of a search, which
     * only the Search page has.
     */
    recordVisitedRoute(to: VisitedRoute, from?: VisitedRoute) {
      if (to.name !== 'compare') {
        const sq = firstString(to.query.sq)
        if (sq != null) setLatestSerializedSearchQuery(sq)
        return
      }

      // Follow the panel that has just been changed. A comparison opened from a link
      // does not replace the user's latest search query until they change it.
      if (from?.name === 'compare') {
        const changed = ['left', 'right']
          .filter(side => firstString(to.query[side]) !== firstString(from.query[side]))
          .map(side => firstString(to.query[side]))
          .find(value => normalize(value) !== '')
        if (changed != null) {
          setLatestSerializedSearchQuery(changed.startsWith('c:') ? normalize(changed) : changed)
        }
      }

      this.latestComparison = {
        query: Object.fromEntries(
          Object.entries(to.query).flatMap(([key, value]) => {
            const first = firstString(value)
            return first != null ? [[key, first]] : []
          })
        ),
        searchQuery: getLatestSerializedSearchQuery() ?? ''
      }
    },
    removeHash(hash: string) {
      const normalizedHash = hash.trim()
      if (!normalizedHash) {
        return
      }
      this.entries = this.entries.filter(entry => entry.hash !== normalizedHash)
    },
    clear() {
      this.entries = []
    }
  },
  persist: [
    { paths: ['entries'] },
    // The comparison belongs to the tab: two tabs can hold two comparisons.
    { paths: ['latestComparison'], storage: globalThis.sessionStorage }
  ]
})
