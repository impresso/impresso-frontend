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

export interface ComparisonResult {
  intersectionFacets: SearchFacet[]
  facetsIds: FacetContainer['id'][]
  facetsSets: SearchFacet[][]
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

/**
 * Merge filters with a rule that all single item (`q`) filters operator
 * is set to `AND`. Then the standard merge is applied.
 */
export function mergeFilters(filtersSets: Filter[][]): Filter[] {
  return optimizeFilters(
    filtersSets.flat().map(filter => {
      const op =
        (Array.isArray(filter.q) && filter.q.length === 1) || !Array.isArray(filter.q)
          ? 'AND'
          : filter.op
      return { ...filter, op }
    })
  )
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

    // facetsSets buckets lack item objects; queriesResults buckets are enriched by search-facets
    const enrichedFacets = [
      queriesResults[QueryIndex.Left]?.facets?.find(({ type }) => type === id),
      queriesResults[QueryIndex.Right]?.facets?.find(({ type }) => type === id)
    ]

    const items =
      intersectionFacet?.buckets
        ?.map((bucket: any) => {
          // comparison endpoint returns raw Solr buckets using `val`, not `value`
          const bucketId = bucket.val ?? bucket.value

          const [leftBucket, rightBucket] = queriesFacets.map(facet =>
            facet?.buckets.find(({ val, value }: any) => bucketId === (val ?? value))
          )

          const enrichedBucket = enrichedFacets
            .map(f => f?.buckets?.find(({ value }: any) => String(value) === String(bucketId)))
            .find(b => b != null)

          const label =
            enrichedBucket != null
              ? getLabel(enrichedBucket, id)
              : (getLabel(leftBucket, id) ?? getLabel(rightBucket, id))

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

      return {
        isLoaded: result?.facets != null,
        buckets: itemBuckets.concat(extraBuckets).filter(isBucket),
        numBuckets: item?.numBuckets ?? item?.buckets?.length ?? 0,
        maxValues: maxValues[facetId] ?? []
      } satisfies ComparableItem
    })

    return { id: facetId, visualisationType, comparableItems } satisfies FacetContainer
  })
}
