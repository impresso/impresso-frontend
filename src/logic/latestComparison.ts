import type { Filter } from '@/models'
import {
  buildIntersection,
  queryParameterToComparable,
  serializeComparable
} from '@/logic/searchQueriesComparison'
import { serializeFilters } from '@/logic/filters'
import { getLatestSerializedSearchQuery, setLatestSerializedSearchQuery } from '@/logic/storage'

const LatestComparisonKey = 'impressoLatestComparison'

type RouteQuery = Record<string, unknown>
interface VisitedRoute {
  name?: unknown
  query: RouteQuery
}

export interface LatestComparison {
  /** URL parameters of the Inspect & Compare page: left, right, mode, ... */
  query: Record<string, string>
  /** The latest search query at the time the comparison was open. */
  searchQuery: string
}

const firstString = (value: unknown): string | undefined => {
  const first = Array.isArray(value) ? value[0] : value
  return typeof first === 'string' ? first : undefined
}

/** Same serialization for the same filters; also resolves `c:<collection id>`. */
const normalize = (value: string | undefined): string =>
  serializeComparable(queryParameterToComparable(value)) ?? ''

// The comparison belongs to the tab: two tabs can hold two comparisons.
export function getLatestComparison(): LatestComparison | undefined {
  try {
    const stored = JSON.parse(sessionStorage.getItem(LatestComparisonKey) ?? 'null')
    return stored?.query != null ? stored : undefined
  } catch {
    return undefined
  }
}

/**
 * Remember what the user is looking at, so that the links of the main menu can
 * lead back to it. To be called for each visited route.
 */
export function recordVisitedRoute(to: VisitedRoute, from?: VisitedRoute): void {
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

  const query = Object.fromEntries(
    Object.entries(to.query)
      .map(([key, value]) => [key, firstString(value)])
      .filter(([, value]) => value != null)
  ) as Record<string, string>

  sessionStorage.setItem(
    LatestComparisonKey,
    JSON.stringify({
      query,
      searchQuery: getLatestSerializedSearchQuery() ?? ''
    } satisfies LatestComparison)
  )
}

/**
 * URL parameters for the link to Inspect & Compare. Leads back to the latest
 * comparison as long as the current search query comes from it (A, B, the results
 * in common, or a query that has not changed since). Otherwise the current search
 * query starts a new comparison.
 */
export function getCompareRouteQuery(
  searchQuery: string,
  latest: LatestComparison | undefined = getLatestComparison()
): Record<string, string> {
  const newComparison = { left: searchQuery }
  if (latest == null) return newComparison

  const { left, right } = latest.query
  const sides = [left, right].map(normalize).filter(side => side !== '')
  if (sides.length === 0) return newComparison

  const common: Filter[] | undefined = buildIntersection(
    queryParameterToComparable(left),
    queryParameterToComparable(right)
  ).filters
  const related = [
    ...sides,
    normalize(latest.searchQuery),
    ...(common != null ? [normalize(serializeFilters(common))] : [])
  ]
  return related.includes(normalize(searchQuery)) ? latest.query : newComparison
}
