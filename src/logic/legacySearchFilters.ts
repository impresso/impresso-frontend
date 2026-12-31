import type { LocationQuery, RouteLocationNormalized, RouteLocationRaw } from 'vue-router'
import { serializeFilters } from '@/logic/filters'
import { CommonQueryParameters } from '@/router/util'

/**
 * Before the adoption of the `sq` URL query parameter, filters were stored
 * as serialised JSON in the query parameter `f`.
 *
 * Returns the query with `f` converted to `sq`, or `undefined` if there is
 * nothing to convert or `f` is not a valid list of filters.
 */
export function migrateLegacySearchFilters(query: LocationQuery): LocationQuery | undefined {
  const { [CommonQueryParameters.LegacySearchFilters]: f, ...otherParameters } = query
  const serialisedLegacyFilters = Array.isArray(f) ? f[0] : f
  if (serialisedLegacyFilters == null) return undefined

  try {
    const filters = JSON.parse(serialisedLegacyFilters)
    if (!Array.isArray(filters)) throw new Error('Not a list of filters')
    return {
      ...otherParameters,
      [CommonQueryParameters.SearchFilters]: serializeFilters(filters)
    }
  } catch (e) {
    console.warn(
      `Could not convert the legacy filters query parameter "${CommonQueryParameters.LegacySearchFilters}"`,
      e
    )
    return undefined
  }
}

/**
 * Navigation guard: ensures that old links still work by converting their
 * filters before any page reads them.
 */
export function redirectLegacySearchFilters(to: RouteLocationNormalized): true | RouteLocationRaw {
  const query = migrateLegacySearchFilters(to.query)
  return query == null ? true : { path: to.path, query, hash: to.hash }
}
