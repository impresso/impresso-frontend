import { defineComponent, computed, ref, nextTick } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import {
  ComparisonFacets,
  useSearchQueriesComparison
} from '@/composables/useSearchQueriesComparison'
import messages from '@/i18n/messages'
import { serializeFilters, TextContentItemFacets } from '@/logic/filters'
import type { Filter } from '@/models'
import type { Comparable } from '@/logic/queryComparison'

const services = vi.hoisted(() => ({
  findFilters: vi.fn(),
  findFacets: vi.fn().mockResolvedValue({ data: [] }),
  findItems: vi.fn().mockResolvedValue({ pagination: { total: 0 } }),
  compare: vi.fn().mockResolvedValue({ intersectionFacets: [], facetsIds: [], facetsSets: [] })
}))
vi.mock('@/services', () => ({
  collections: { find: vi.fn().mockResolvedValue({ data: [] }) },
  searchQueriesComparison: { create: services.compare },
  searchFacets: {
    find: services.findFacets,
    get: vi.fn().mockResolvedValue({ buckets: [] })
  },
  contentItems: { find: services.findItems },
  filtersItems: { find: services.findFilters }
}))

describe('comparison facets', () => {
  const types = ComparisonFacets.map(([type]) => type).filter(type => type !== 'year')

  it('are in the same order as in the sidebar of the search page', () => {
    expect(types).toEqual([
      'language',
      'mediaSource',
      'type',
      'country',
      'person',
      'location',
      'nag',
      'organisation',
      'topic'
    ])
    expect(types).toEqual(TextContentItemFacets.filter(type => types.includes(type)))
  })

  it('have the same singular name as in the sidebar', () => {
    const labels: Record<string, unknown> = messages.en.label
    types.forEach(type => {
      const { title, filterTitle } = labels[type] as { title: string; filterTitle: string }
      expect(title.split(' | ')[1]).toBe(filterTitle[0].toUpperCase() + filterTitle.slice(1))
    })
  })
})

describe('comparison filter enrichment', () => {
  it('immediately shows updated filters and ignores a late response for the old query', async () => {
    const oldFilter: Filter = { type: 'string', q: 'old' }
    const newFilter: Filter = { type: 'string', q: 'new' }
    let resolveOld!: (value: object) => void
    const oldResponse = new Promise(resolve => (resolveOld = resolve))
    services.findFilters.mockImplementation(({ query }) => {
      if (query.filters === serializeFilters([oldFilter])) return oldResponse
      if (query.filters === serializeFilters([newFilter])) {
        return Promise.resolve({ filtersWithItems: [{ filter: newFilter, items: [] }] })
      }
      return Promise.resolve({ filtersWithItems: [] })
    })

    const left = ref<Comparable>({ type: 'query', query: { filters: [oldFilter] } })
    const right = ref<Comparable>({ type: 'query' })
    let comparison!: ReturnType<typeof useSearchQueriesComparison>
    const wrapper = mount(
      defineComponent({
        setup() {
          comparison = useSearchQueriesComparison({
            leftComparable: computed(() => left.value),
            rightComparable: computed(() => right.value),
            barSortingMethod: computed(() => 'HighestAbsoluteIntersection'),
            getBucketLabel: () => undefined,
            selectCollectionLabel: () => ''
          })
          return () => null
        }
      })
    )
    await flushPromises()

    left.value = { type: 'query', query: { filters: [newFilter] } }
    await nextTick()
    expect(comparison.comparableForQuery(0).query?.filters).toEqual([newFilter])
    await flushPromises()

    resolveOld({ filtersWithItems: [{ filter: oldFilter, items: [] }] })
    await flushPromises()
    expect(comparison.comparableForQuery(0).query?.filters).toEqual([{ ...newFilter, items: [] }])
    wrapper.unmount()
  })

  it('sends the updated side and the untouched side to the comparison services', async () => {
    services.findFacets.mockClear()
    services.findItems.mockClear()
    services.compare.mockClear()
    services.findFilters.mockResolvedValue({ filtersWithItems: [] })
    const leftFilters: Filter[] = [{ type: 'string', q: 'left' }]
    const rightFilters: Filter[] = [{ type: 'language', q: 'de' }]
    const addedFilter: Filter = { type: 'person', q: 'person-1', context: 'include' }
    const left = ref<Comparable>({ type: 'query', query: { filters: leftFilters } })
    const right = ref<Comparable>({ type: 'query', query: { filters: rightFilters } })
    const wrapper = mount(
      defineComponent({
        setup() {
          useSearchQueriesComparison({
            leftComparable: computed(() => left.value),
            rightComparable: computed(() => right.value),
            barSortingMethod: computed(() => 'HighestAbsoluteIntersection'),
            getBucketLabel: () => undefined,
            selectCollectionLabel: () => ''
          })
          return () => null
        }
      })
    )
    await flushPromises()
    services.findFacets.mockClear()
    services.findItems.mockClear()
    services.compare.mockClear()

    right.value = { type: 'query', query: { filters: [...rightFilters, addedFilter] } }
    await flushPromises()

    expect(services.findFacets).toHaveBeenCalledWith({
      query: expect.objectContaining({ filters: [...rightFilters, addedFilter] })
    })
    expect(services.findItems).toHaveBeenCalledWith({
      query: { filters: [...rightFilters, addedFilter], limit: 0 }
    })
    expect(services.compare).toHaveBeenCalledWith(
      expect.objectContaining({
        filtersSets: [leftFilters, [...rightFilters, addedFilter]]
      })
    )
    wrapper.unmount()
  })
})
