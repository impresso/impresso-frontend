import { flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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
  useRoute: () => ({ query: {} }),
  useRouter: () => ({ push: vi.fn() })
}))

const slots = { template: '<div><slot name="header" /><slot /></div>' }
const statsWith = (count: number) => ({
  items: [{ domain: '1900-01-01', value: { count, items: [{ term: 'JDG', count }] } }],
  itemsDictionary: { JDG: 'Journal de Genève' },
  meta: { resolution: 'year' }
})

describe('SourcesOverviewPage requests', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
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
})
