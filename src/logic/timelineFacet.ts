import type { FacetType, Filter } from '@/models'
import Facet from '@/models/Facet'
import type { SearchFacet } from '@/models/generated/deprecated/models'
import { getSearchFacetsService } from '@/services'

// Passage dates are indexed in meta_date_dt. The year terms facet is empty.
// The daterange facet returns annual ISO boundaries, including zero-count years.
export async function loadTimelineFacet(
  index: string,
  type: FacetType,
  filters: Filter[],
  limit: number
) {
  const passageYears = index === 'tr_passages' && type === 'year'
  const requested = passageYears ? 'daterange' : type
  const response = await getSearchFacetsService(index).find({
    query: { facets: [requested], limit, filters }
  })
  const found: SearchFacet | undefined = response.data.find(
    (f: SearchFacet) => f.type === requested
  )
  if (!found) return new Facet({ type })
  if (!passageYears) return Facet.fromSearchFacet({ ...found, type })

  const buckets = found.buckets.flatMap(bucket => {
    if (!('value' in bucket) || !bucket.count) return []
    const year = /^(\d{4})-01-01T/.exec(String(bucket.value))?.[1]
    return year ? [{ value: year, count: bucket.count }] : []
  })
  return new Facet({ type: 'year', buckets, numBuckets: buckets.length })
}
