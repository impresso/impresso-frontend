import { enableAutoUnmount, flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import SourcesOverviewTimeline from '@/components/sourcesOverview/SourcesOverviewTimeline.vue'
import type { Filter } from '@/models'
import SourcesOverviewPage from './SourcesOverviewPage.vue'

const { findStats } = vi.hoisted(() => ({ findStats: vi.fn() }))
vi.mock('@/services', () => ({
  searchFacets: { find: vi.fn().mockResolvedValue({ data: [] }) },
  stats: { get: vi.fn(), find: findStats },
  filtersItems: { find: vi.fn().mockResolvedValue({ filtersWithItems: [] }) }
}))
vi.mock('@/components/modules/SearchSidebar.vue', () => ({ default: { template: '<div />' } }))
vi.mock('vue-router', () => ({
  useRoute: () => route,
  useRouter: () => ({ push: vi.fn() })
}))

const slots = { template: '<div><slot name="header" /><slot /></div>' }
const statsWith = (count: number) => ({
  items: [{ domain: '1900-01-01', value: { count, items: [{ term: 'JDG', count }] } }],
  itemsDictionary: { JDG: 'Journal de Genève' },
  meta: { resolution: 'year' }
})

enableAutoUnmount(afterEach)

const route = reactive<{ query: Record<string, string> }>({ query: {} })

describe('SourcesOverviewPage requests', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    route.query = {}
    findStats.mockReset()
  })

  it('ignores the response of a filter that was removed in the meantime', async () => {
    const resolvers: ((value: unknown) => void)[] = []
    findStats.mockImplementation(() => new Promise(resolve => resolvers.push(resolve)))
    const filters = [{ type: 'location', q: ['Q807'] }] as Filter[]
    const wrapper = shallowMount(SourcesOverviewPage, {
      props: { filters, filtersWithItems: filters },
      global: {
        mocks: { $t: (key: string) => key, $n: String, $d: String },
        stubs: { 'i-layout': slots, 'i-layout-section': slots }
      }
    })
    const values = () =>
      wrapper
        .findComponent(SourcesOverviewTimeline)
        .props('dataValues')
        ?.map(({ value }) => value)

    await flushPromises()
    await wrapper.setProps({ filters: [], filtersWithItems: [] })
    await flushPromises()
    expect(resolvers).toHaveLength(2)

    resolvers[1](statsWith(100))
    await flushPromises()
    expect(values()).toEqual([100])

    resolvers[0](statsWith(5))
    await flushPromises()
    expect(values()).toEqual([100])
  })

  it('sorts the sources without loading them again', async () => {
    findStats.mockResolvedValue({
      items: [
        { domain: '1900-01-01', value: { count: 1, items: [{ term: 'B', count: 1 }] } },
        { domain: '1950-01-01', value: { count: 2, items: [{ term: 'A', count: 2 }] } }
      ],
      itemsDictionary: { A: 'Aargauer Tagblatt', B: 'Bund' },
      meta: { resolution: 'year' }
    })
    const scrollToFirstRows = vi.fn()
    const filters = () => [{ type: 'language', q: ['de'] }] as Filter[]
    const wrapper = shallowMount(SourcesOverviewPage, {
      props: { filters: filters(), filtersWithItems: [] },
      global: {
        mocks: { $t: (key: string) => key, $n: String, $d: String },
        stubs: {
          'i-layout': slots,
          'i-layout-section': slots,
          SourcesOverviewTimeline: {
            name: 'SourcesOverviewTimeline',
            props: ['dataValues', 'selectedIdx'],
            emits: ['tooltip-click'],
            methods: { scrollToFirstRows },
            template: '<div />'
          }
        }
      }
    })
    const timeline = () => wrapper.getComponent({ name: 'SourcesOverviewTimeline' })
    const ids = () =>
      timeline()
        .props('dataValues')
        .map(({ id }: { id: string }) => id)
    await flushPromises()
    expect(ids()).toEqual(['B', 'A'])
    timeline().vm.$emit('tooltip-click', { idx: 0 })
    await flushPromises()
    expect(timeline().props('selectedIdx')).toBe(0)

    expect(scrollToFirstRows).not.toHaveBeenCalled()

    route.query = { vis_sort: 'title' }
    // the app passes new filter objects whenever the address changes
    await wrapper.setProps({ filters: filters() })
    await flushPromises()
    expect(ids()).toEqual(['A', 'B'])
    expect(timeline().props('selectedIdx')).toBe(1)
    expect(findStats).toHaveBeenCalledTimes(1)
    expect(scrollToFirstRows).toHaveBeenCalledTimes(1)
  })
})
