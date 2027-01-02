import type { Filter, Bucket } from '@/models'
import type {
  SearchFacet,
  SearchFacetBucket,
  SearchFacetRangeBucket
} from '@/models/generated/deprecated/models'
import type {
  FacetItem as DivergingBarsFacetItem,
  FacetContainer as DivergingBarsFacetContainer
} from '@/components/modules/searchQueriesComparison/DivergingBarsChartPanel.vue'
import type {
  ComparableItem,
  FacetContainer
} from '@/components/modules/searchQueriesComparison/SideBySideFacetsPanel.vue'
import {
  optimizeFilters,
  deserializeFilters,
  serializeFilters,
  SupportedFiltersByContext
} from '@/logic/filters'
import { ComparableTypes, comparableToQuery, type Comparable } from '@/logic/queryComparison'
import { isBucket } from '@/models/typeGuards'
import { includes } from '@/util/fn'

export type IBucket = SearchFacetBucket | SearchFacetRangeBucket

export interface QueryResult {
  id?: string
  type: string
  title: string
  facets: SearchFacet[]
  total: number
}

export type QueriesResults = [
  QueryResult | undefined,
  QueryResult | undefined,
  QueryResult | undefined
]

// Comparison buckets use Solr's val, whereas search facets use value.
interface ComparisonFacet {
  type: string
  numBuckets: number
  buckets: Array<{
    val?: string | number
    value?: string | number
    count: number
    item?: unknown
    label?: string
  }>
}

export interface ComparisonResult {
  intersectionFacets: ComparisonFacet[]
  facetsIds: FacetContainer['id'][]
  facetsSets: ComparisonFacet[][]
}

export type BucketLabelFn = (bucket: any, facetType: string) => string | undefined

export const QueryIndex = Object.freeze({
  Left: 0,
  Intersection: 1,
  Right: 2
})

export const Mode = Object.freeze({
  Inspect: 'inspect',
  Compare: 'compare'
})
export type ModeValue = (typeof Mode)[keyof typeof Mode]

export const Scales = ['linear', 'sqrt'] as const
export type Scale = (typeof Scales)[number]

export const SortingMethods = Object.freeze({
  /** Sort items by highest cumulative overlap in percents. */
  HighestTotalIntersectionInPercents: (
    itemA: DivergingBarsFacetItem,
    itemB: DivergingBarsFacetItem
  ) => {
    const totalPc = (item: DivergingBarsFacetItem) =>
      item.intersection / item.left + item.intersection / item.right
    return totalPc(itemB) - totalPc(itemA)
  },
  /** Sort items by highest absolute value of intersection. */
  HighestAbsoluteIntersection: (itemA: DivergingBarsFacetItem, itemB: DivergingBarsFacetItem) =>
    itemB.intersection - itemA.intersection
})
export type SortingMethodName = keyof typeof SortingMethods
export const SortingMethodNames = Object.keys(SortingMethods) as SortingMethodName[]
export const DefaultSortingMethod: SortingMethodName = 'HighestAbsoluteIntersection'

export const supportedSearchIndexFilters = (filter: Filter) =>
  includes(SupportedFiltersByContext.search, filter.type)

export function comparableIsEmpty(comparable: Comparable): boolean {
  switch (comparable?.type) {
    case ComparableTypes.Query:
      return comparable.query == null || comparable.query.filters == null
    case ComparableTypes.Collection:
      return comparable.id == null || comparable.id === ''
    case ComparableTypes.Intersection:
      return comparable.filters == null
    default:
      return true
  }
}

const getFilterKey = ({
  type,
  context = 'include',
  precision = 'exact',
  op = 'OR',
  q,
  uids
}: Filter): string => {
  const values = [q ?? []].flat()
  // the operator only matters between several values
  return JSON.stringify([type, context, precision, values.length > 1 ? op : null, values, uids])
}

/**
 * Filters that match the results all the sets have in common.
 *
 * Separate filters are combined with AND, so the filters of all the sets are kept
 * side by side and only identical ones are left out. Two filters of the same type
 * must not be merged into one: "de OR fr" and "de OR lb" have "de" in common,
 * not "de OR fr OR lb".
 */
export function mergeFilters(filtersSets: Filter[][]): Filter[] {
  const filters = new Map<string, Filter>()
  filtersSets.flat().forEach(filter => {
    const key = getFilterKey(filter)
    if (!filters.has(key)) filters.set(key, filter)
  })
  const isEmbedding = ({ type }: Filter) => type === 'embedding'
  const merged = [...filters.values()]
  // The API accepts only one embedding filter per query and rejects the others.
  return [
    ...merged.filter(filter => !isEmbedding(filter)),
    ...optimizeFilters(merged.filter(isEmbedding))
  ]
}

const CollectionRegex = /c:(.*)/

export function queryParameterToComparable(value: string | undefined): Comparable {
  if (typeof value != 'string') return { type: ComparableTypes.Query }
  const collectionMatch = value.match(CollectionRegex)
  if (collectionMatch != null) {
    return {
      type: ComparableTypes.Query,
      query: { filters: [{ type: 'collection', q: collectionMatch[1] }] }
    }
  }
  const filters: Filter[] = deserializeFilters(value)
  return {
    type: ComparableTypes.Query,
    query: { filters: filters.filter(supportedSearchIndexFilters) },
    ignoredFilterTypes: filters.filter(f => !supportedSearchIndexFilters(f)).map(f => f.type)
  }
}

export function serializeComparable(comparable: Comparable): string | undefined {
  if (comparable?.type === ComparableTypes.Collection) return `c:${comparable.id ?? ''}`
  if (comparable?.type === ComparableTypes.Query) {
    if (comparable.query?.filters == null) return undefined
    return serializeFilters(comparable.query.filters)
  }
  return undefined
}

/**
 * Intersection of two comparables; its `filters` are `undefined`
 * unless both comparables are non empty.
 */
export function buildIntersection(left: Comparable, right: Comparable): Comparable {
  const filtersSets = [left, right]
    .filter(comparable => !comparableIsEmpty(comparable))
    .map(comparableToQuery)
    .filter(query => query != null)
    .map(query => query?.filters ?? [])

  if (filtersSets.length !== 2) return { type: ComparableTypes.Intersection, filters: undefined }
  return { type: ComparableTypes.Intersection, filters: mergeFilters(filtersSets) }
}

/**
 * Replace the filters of a comparable with their enriched version (filters with items),
 * if available.
 */
export function enrichComparable(comparable: Comparable, filtersWithItems?: Filter[]): Comparable {
  if (comparable?.query?.filters != null && filtersWithItems != null) {
    return {
      ...comparable,
      query: { ...comparable.query, filters: filtersWithItems }
    }
  }
  return comparable
}

export function buildDivergingBarsFacets({
  comparisonResult,
  queriesResults,
  sortingMethod,
  getLabel
}: {
  comparisonResult?: ComparisonResult
  queriesResults: QueriesResults
  sortingMethod: SortingMethodName
  getLabel: BucketLabelFn
}): DivergingBarsFacetContainer[] {
  if (comparisonResult == null) return []

  const { intersectionFacets, facetsIds, facetsSets } = comparisonResult

  return facetsIds.map(id => {
    const intersectionFacet = intersectionFacets.find(({ type }) => type === id)
    const queriesFacets = facetsSets.map(facetSet => facetSet.find(({ type }) => type === id))

    // The intersection may be the only search result with a source name.
    const enrichedFacets = [QueryIndex.Left, QueryIndex.Right, QueryIndex.Intersection].map(index =>
      queriesResults[index]?.facets?.find(f => f.type === id)
    )

    const items =
      intersectionFacet?.buckets
        ?.map(bucket => {
          const bucketId = bucket.val ?? bucket.value

          const [leftBucket, rightBucket] = queriesFacets.map(facet =>
            facet?.buckets.find(({ val, value }) => bucketId === (val ?? value))
          )

          const matches = enrichedFacets.map(f =>
            f?.buckets?.find(b => 'value' in b && String(b.value) === String(bucketId))
          )
          const enrichedBucket = matches[0] ?? matches[1]
          let label: string | undefined
          if (id === 'mediaSource') {
            // A bare identifier on one side must not hide a name on the other.
            label =
              [...matches, bucket, leftBucket, rightBucket]
                .map(candidate => candidate && getLabel(candidate, id)?.trim())
                .find(name => name && name !== String(bucketId)) ?? String(bucketId)
          } else {
            label =
              enrichedBucket != null
                ? getLabel(enrichedBucket, id)
                : (getLabel(leftBucket, id) ?? getLabel(rightBucket, id))
          }

          return {
            intersection: bucket.count,
            label,
            left: leftBucket?.count,
            right: rightBucket?.count
          }
        })
        .sort(SortingMethods[sortingMethod]) ?? []

    return {
      id,
      items,
      numBuckets: intersectionFacet?.numBuckets ?? 0
    } satisfies DivergingBarsFacetContainer
  })
}

export function buildSideBySideFacets({
  facets,
  queriesResults,
  additionalBuckets,
  maxValues
}: {
  facets: [FacetContainer['id'], FacetContainer['visualisationType']][]
  queriesResults: QueriesResults
  additionalBuckets: Record<string, IBucket[]>[]
  maxValues: Record<string, Bucket[]>
}): FacetContainer[] {
  return facets.map(([facetId, visualisationType]) => {
    const comparableItems: ComparableItem[] = queriesResults.map((result, comparableIndex) => {
      const item = (result?.facets ?? []).find(({ type }) => type === facetId)
      const itemBuckets: IBucket[] = item?.buckets ?? []
      const extraBuckets = additionalBuckets[comparableIndex]?.[facetId] ?? []

      const buckets = itemBuckets.concat(extraBuckets).filter(isBucket)
      // Inspect renders the item directly, even when a source record is missing.
      const displayBuckets =
        facetId === 'mediaSource'
          ? buckets.map(b => {
              if (b.item) return b
              const id = String(b.value)
              return { ...b, item: { id, label: b.label?.trim() || id } }
            })
          : buckets
      return {
        isLoaded: result?.facets != null,
        buckets: displayBuckets,
        numBuckets: item?.numBuckets ?? item?.buckets?.length ?? 0,
        maxValues: maxValues[facetId] ?? []
      } satisfies ComparableItem
    })

    return { id: facetId, visualisationType, comparableItems } satisfies FacetContainer
  })
}
