import { computed, onMounted, reactive, ref, watch, type ComputedRef } from 'vue'
import Collection from '@/models/Collection'
import Bucket from '@/models/Bucket'
import {
  collections as collectionsService,
  searchQueriesComparison,
  searchFacets,
  contentItems as contentItemsService,
  filtersItems as filtersItemsService
} from '@/services'
import { joinFiltersWithItems, serializeFilters } from '@/logic/filters'
import { ComparableTypes, comparableToQuery, type Comparable } from '@/logic/queryComparison'
import {
  QueryIndex,
  buildDivergingBarsFacets,
  buildIntersection,
  buildSideBySideFacets,
  comparableIsEmpty,
  enrichComparable,
  type BucketLabelFn,
  type ComparisonResult,
  type IBucket,
  type QueriesResults,
  type QueryResult,
  type SortingMethodName
} from '@/logic/searchQueriesComparison'
import type { Bucket as BucketType, FacetType } from '@/models'
import { isBucket } from '@/models/typeGuards'
import type { FacetContainer } from '@/components/modules/searchQueriesComparison/SideBySideFacetsPanel.vue'

const CompareFacetItemsLimit = 10

/** In the same order as in the sidebar of the search page, see `TextContentItemFacets`. */
export const ComparisonFacets: [FacetContainer['id'], FacetContainer['visualisationType']][] = [
  ['year', 'timeline'],
  ['language', 'bars'],
  ['mediaSource', 'bars'],
  ['type', 'bars'],
  ['country', 'bars'],
  ['person', 'bars'],
  ['location', 'bars'],
  ['nag', 'bars'],
  ['organisation', 'bars'],
  ['topic', 'bars']
]

const deepEqual = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)

export interface UseSearchQueriesComparisonOptions {
  leftComparable: ComputedRef<Comparable>
  rightComparable: ComputedRef<Comparable>
  barSortingMethod: ComputedRef<SortingMethodName>
  getBucketLabel: BucketLabelFn
  selectCollectionLabel: () => string
}

/**
 * Loads and derives all the data displayed by the search queries comparison page.
 */
export const useSearchQueriesComparison = (options: UseSearchQueriesComparisonOptions) => {
  const { leftComparable, rightComparable, barSortingMethod } = options

  const loadingFlags = ref<boolean[]>([false, false, false])
  const compareDataIsLoading = ref(false)
  const queriesResults = ref<QueriesResults>([undefined, undefined, undefined])
  const maxValues = ref<Record<string, BucketType[]>>({ year: [] })
  const additionalBuckets = ref<Record<string, IBucket[]>[]>([{}, {}, {}])
  const comparisonResult = ref<ComparisonResult>()
  const collections = ref<Collection[]>([])
  const filtersWithItems = reactive<Record<number, Parameters<typeof enrichComparable>[1]>>({})
  const comparableRequestIds = [0, 0, 0]
  let compareRequestId = 0

  const intersection = computed(() =>
    buildIntersection(leftComparable.value, rightComparable.value)
  )

  const leftComparableEnriched = computed(() =>
    enrichComparable(leftComparable.value, filtersWithItems[QueryIndex.Left])
  )
  const rightComparableEnriched = computed(() =>
    enrichComparable(rightComparable.value, filtersWithItems[QueryIndex.Right])
  )
  const comparables = computed(() => [
    leftComparable.value,
    intersection.value,
    rightComparable.value
  ])

  const comparableForQuery = (queryIndex: number): Comparable => {
    if (queryIndex === QueryIndex.Left) return leftComparableEnriched.value
    if (queryIndex === QueryIndex.Right) return rightComparableEnriched.value
    if (queryIndex === QueryIndex.Intersection) return intersection.value
    throw new Error(`Trying to get unexpected comparable index: ${queryIndex}`)
  }

  const sideBySideFacets = computed(() =>
    buildSideBySideFacets({
      facets: ComparisonFacets,
      queriesResults: queriesResults.value,
      additionalBuckets: additionalBuckets.value,
      maxValues: maxValues.value
    })
  )
  const sideBySideTimelineFacets = computed(() =>
    sideBySideFacets.value.filter(({ visualisationType }) => visualisationType === 'timeline')
  )
  const sideBySideBarFacets = computed(() =>
    sideBySideFacets.value.filter(({ visualisationType }) => visualisationType === 'bars')
  )
  const divergingBarsFacets = computed(() =>
    buildDivergingBarsFacets({
      comparisonResult: comparisonResult.value,
      queriesResults: queriesResults.value,
      sortingMethod: barSortingMethod.value,
      getLabel: options.getBucketLabel
    })
  )

  const getMaxValues = async (facetId: FacetType, limit?: number): Promise<BucketType[]> => {
    const result = await searchFacets.get(facetId, { query: { limit } })
    return (result?.buckets ?? []).filter(isBucket)
  }

  const getQueryResult = async (comparable: Comparable): Promise<QueryResult | undefined> => {
    if (comparableIsEmpty(comparable)) return

    const baseQuery = comparableToQuery(comparable)
    const { type, id } = comparable

    const findFacets = (limit: number, facets: string[]) =>
      searchFacets.find({ query: { ...baseQuery, limit, facets } })

    const collectionTitlePromise =
      type === ComparableTypes.Collection
        ? collectionsService
            .get(id, { query: { nameOnly: true } })
            .then(({ name }: { name: string }) => name)
            .catch((e: { name?: string }) => {
              if (e.name === 'NotFound') return options.selectCollectionLabel()
              throw e
            })
        : Promise.resolve('')

    const [result, yearResult, collectionTitle, total] = await Promise.all([
      findFacets(
        25,
        ComparisonFacets.map(([facetType]) => facetType).filter(facetType => facetType !== 'year')
      ),
      // year is fetched separately because the timeline needs all values
      findFacets(999, ['year']),
      collectionTitlePromise,
      contentItemsService
        .find({ query: { ...baseQuery, limit: 0 } })
        .then((r: { pagination: { total: number } }) => r.pagination.total)
    ])

    return {
      id,
      type,
      title: type === ComparableTypes.Collection ? collectionTitle : '',
      facets: result.data.concat(yearResult.data),
      total
    } satisfies QueryResult
  }

  const updateCompareData = async (loadMoreType?: string): Promise<void> => {
    const requestId = ++compareRequestId
    if (comparableIsEmpty(leftComparable.value) || comparableIsEmpty(rightComparable.value)) {
      comparisonResult.value = undefined
      compareDataIsLoading.value = false
      return
    }

    const loadedItems = (type: string) =>
      comparisonResult.value?.intersectionFacets?.find(({ type: t }) => type === t)?.buckets
        .length ?? 0

    const query = {
      filtersSets: [leftComparable.value, rightComparable.value].map(
        comparable => comparableToQuery(comparable)?.filters ?? []
      ),
      facets: ComparisonFacets.filter(([type]) => type !== 'year').map(([type]) => ({
        type,
        limit:
          loadMoreType === type
            ? loadedItems(type) + CompareFacetItemsLimit
            : CompareFacetItemsLimit
      }))
    }

    try {
      compareDataIsLoading.value = true
      const result = await searchQueriesComparison.create(query)
      if (requestId === compareRequestId) comparisonResult.value = result
    } finally {
      if (requestId === compareRequestId) compareDataIsLoading.value = false
    }
  }

  const getAdditionalFacets = async (
    comparable: Comparable,
    comparableIndex: number,
    facetId: string
  ): Promise<IBucket[]> => {
    if (comparableIsEmpty(comparable)) return []

    const offset =
      sideBySideFacets.value.find(({ id }) => id === facetId)?.comparableItems[comparableIndex]
        ?.buckets?.length ?? 0

    try {
      loadingFlags.value[comparableIndex] = true
      const result = await searchFacets.get(facetId, {
        query: { filters: comparable?.query?.filters ?? comparable?.filters, limit: 10, offset }
      })
      const buckets = result != null ? result.buckets : []
      return buckets.map(bucket => new Bucket({ ...bucket, item: bucket.item, type: facetId }))
    } finally {
      loadingFlags.value[comparableIndex] = false
    }
  }

  const loadMoreItemsInInspect = async ({
    comparableIndex,
    facetId
  }: {
    comparableIndex: number
    facetId: string
  }): Promise<void> => {
    const buckets = await getAdditionalFacets(
      comparableForQuery(comparableIndex),
      comparableIndex,
      facetId
    )
    const forComparable = additionalBuckets.value[comparableIndex]
    forComparable[facetId] = (forComparable[facetId] ?? []).concat(buckets)
  }

  const loadMoreItemsInCompare = (facetContainer: { id: string }) =>
    updateCompareData(facetContainer.id)

  const watchComparable = (
    comparable: ComputedRef<Comparable>,
    index: number,
    onChange?: () => void
  ) =>
    watch(
      comparable,
      async (newValue, oldValue) => {
        if (deepEqual(newValue, oldValue)) return
        const requestId = ++comparableRequestIds[index]
        filtersWithItems[index] = undefined
        additionalBuckets.value[index] = {}
        onChange?.()

        try {
          loadingFlags.value[index] = true
          const result = await getQueryResult(newValue)
          if (requestId !== comparableRequestIds[index]) return
          queriesResults.value[index] = result
        } finally {
          if (requestId === comparableRequestIds[index]) loadingFlags.value[index] = false
        }

        if (index === QueryIndex.Intersection) return
        const enrichedFilters = await filtersItemsService
          .find({
            query: { filters: serializeFilters(comparableToQuery(newValue)?.filters ?? []) }
          })
          .then(joinFiltersWithItems)
        if (requestId === comparableRequestIds[index]) filtersWithItems[index] = enrichedFilters
      },
      { deep: true, immediate: true }
    )

  watchComparable(leftComparable, QueryIndex.Left)
  watchComparable(rightComparable, QueryIndex.Right)
  watchComparable(intersection, QueryIndex.Intersection, () => updateCompareData())

  onMounted(async () => {
    maxValues.value.year = await getMaxValues('year', 100000)

    // @todo: remove collections prefetch
    const { data } = await collectionsService.find().catch((err: { name?: string }) => {
      if (err.name === 'NotAuthenticated') return { data: [] }
      throw err
    })
    collections.value = data.map((d: object) => new Collection(d))
  })

  return {
    loadingFlags,
    compareDataIsLoading,
    queriesResults,
    collections,
    comparables,
    comparableForQuery,
    sideBySideTimelineFacets,
    sideBySideBarFacets,
    divergingBarsFacets,
    loadMoreItemsInInspect,
    loadMoreItemsInCompare
  }
}
