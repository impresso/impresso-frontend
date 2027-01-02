import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import SideBySideFacetsPanel from '@/components/modules/searchQueriesComparison/SideBySideFacetsPanel.vue'
import FacetOverviewPanel from '@/components/modules/searchQueriesComparison/FacetOverviewPanel.vue'
import { useMonitorStore } from '@/stores/monitor'
import type { Filter } from '@/models'

vi.mock('@/services', () => ({
  contentItems: { find: vi.fn().mockResolvedValue({ pagination: { total: 4 } }) },
  searchFacets: { get: vi.fn().mockResolvedValue({ buckets: [] }) },
  entities: { get: vi.fn().mockResolvedValue({ id: 'person-1', type: 'person' }) }
}))

vi.mock('@/components/modules/searchQueriesComparison/FacetOverviewPanel.vue', async () => {
  const { defineComponent } = await import('vue')
  return {
    default: defineComponent({
      name: 'FacetOverviewPanel',
      emits: ['facetItemClick'],
      template: '<div />'
    })
  }
})

describe('comparison facet monitor actions', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it.each([0, 2])('updates only comparable %i when the monitor applies a filter', index => {
    const filters: Filter[] = [{ type: 'string', q: 'original' }]
    const comparables = [
      { type: 'query', query: { filters } },
      { type: 'intersection', filters },
      { type: 'query', query: { filters } }
    ]
    const wrapper = shallowMount(SideBySideFacetsPanel, {
      props: {
        comparables,
        facets: [{
          id: 'person',
          visualisationType: 'bars',
          comparableItems: Array.from({ length: 3 }, () => ({
            isLoaded: true,
            buckets: [],
            numBuckets: 0
          }))
        }]
      },
      global: { mocks: { $t: (key: string) => key } }
    })

    wrapper.findAllComponents(FacetOverviewPanel)[index].vm.$emit('facetItemClick', {
      params: { item: { id: 'person-1' }, type: 'person' }
    })
    const nextFilters: Filter[] = [...filters, { type: 'person', q: 'person-1' }]
    useMonitorStore().updateFilters(nextFilters)

    expect(wrapper.emitted('comparable-updated')).toEqual([[
      { comparableIndex: index, comparable: { ...comparables[index], query: { filters: nextFilters } } }
    ]])
  })
})
