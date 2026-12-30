import { ref, shallowRef } from 'vue'
import type { FeathersError } from '@feathersjs/errors'
import type { FacetType, Filter } from '@/models'
import Facet from '@/models/Facet'
import type { SearchFacet } from '@/models/generated/deprecated/models'
import { getSearchFacetsService } from '@/services'

export type TimelineFacetStatus = 'idle' | 'loading' | 'success' | 'error'

export interface TimelineFacetQuery {
  searchIndex: string
  facetType: FacetType
  filters: Filter[]
  limit: number
}

// Passage dates are indexed in meta_date_dt. The year terms facet is empty.
// The daterange facet returns annual ISO boundaries, including zero-count years.
const isPassageYears = ({ searchIndex, facetType }: TimelineFacetQuery) =>
  searchIndex === 'tr_passages' && facetType === 'year'

const toYearFacet = (found: SearchFacet): Facet => {
  const buckets = found.buckets.flatMap(bucket => {
    if (!('value' in bucket) || !bucket.count) return []
    const year = /^(\d{4})-01-01T/.exec(String(bucket.value))?.[1]
    return year ? [{ value: year, count: bucket.count }] : []
  })
  return new Facet({ type: 'year', buckets, numBuckets: buckets.length })
}

const requestFacet = async (query: TimelineFacetQuery): Promise<Facet> => {
  const { searchIndex, facetType, filters, limit } = query
  const requestedType = isPassageYears(query) ? 'daterange' : facetType
  const response = await getSearchFacetsService(searchIndex).find({
    query: { facets: [requestedType], limit, filters }
  })
  const found: SearchFacet | undefined = response.data.find(
    (f: SearchFacet) => f.type === requestedType
  )
  if (!found) return new Facet({ type: facetType })
  return isPassageYears(query)
    ? toYearFacet(found)
    : Facet.fromSearchFacet({ ...found, type: facetType })
}

/**
 * Loads the facet behind a timeline. Only the latest request updates the state,
 * so a slow response cannot replace the result of a newer query.
 */
export function useTimelineFacet() {
  const facet = shallowRef<Facet | null>(null)
  const status = ref<TimelineFacetStatus>('idle')
  const error = shallowRef<FeathersError | null>(null)
  let latestRequest = 0

  const fetchTimelineFacet = async (query: TimelineFacetQuery) => {
    const request = ++latestRequest
    status.value = 'loading'
    error.value = null
    facet.value = null

    try {
      const result = await requestFacet(query)
      if (request !== latestRequest) return
      facet.value = result
      status.value = 'success'
    } catch (err) {
      if (request !== latestRequest) return
      error.value = err as FeathersError
      status.value = 'error'
      console.error('[useTimelineFacet] Could not load the facet', error.value?.message)
    }
  }

  return { facet, status, error, fetchTimelineFacet }
}
