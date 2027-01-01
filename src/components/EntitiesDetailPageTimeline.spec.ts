import { flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { shallowRef, type App } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import EntitiesDetailPage from './EntitiesDetailPage.vue'
import SearchFacetTimeline from './SearchFacetTimeline.vue'

const { getEntity, findFacets } = vi.hoisted(() => ({ getEntity: vi.fn(), findFacets: vi.fn() }))
vi.mock('@/services', () => ({
  entities: { get: getEntity },
  contentItems: { find: vi.fn() },
  mentions: { find: vi.fn() },
  searchFacets: { find: findFacets },
  getSearchFacetsService: () => ({ find: findFacets })
}))
vi.mock('@/models/ImpressoMetadata', () => ({
  getImpressoMetadata: () => ({ impressoDocumentsYearSpan: { firstYear: 1738, lastYear: 2023 } })
}))

const years = Array.from({ length: 150 }, (_, i) => 1800 + i)
const slots = { template: '<div><slot name="header" /><slot name="tabs-end" /><slot /></div>' }

const yearRequests = () =>
  findFacets.mock.calls.map(([{ query }]) => query).filter(({ facets }) => facets.includes('year'))

const mountPage = async () => {
  const route = shallowRef({ params: { entity_id: 'Q90' }, query: {} })
  // Like vue-router: `$route` is a new object after each navigation.
  const routePlugin = (app: App) => {
    Object.defineProperty(app.config.globalProperties, '$route', { get: () => route.value })
  }
  const wrapper = shallowMount(EntitiesDetailPage, {
    global: {
      plugins: [routePlugin],
      stubs: { ILayoutSection: slots, SearchFacetTimeline: false, Alert: slots },
      mocks: { $t: (key: string) => key, $n: String }
    }
  })
  await flushPromises()
  return { wrapper, route }
}

describe('EntitiesDetailPage timeline', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    getEntity.mockImplementation(async (id: string) => ({ id, name: id, type: 'location' }))
    findFacets.mockImplementation(async ({ query }) => ({
      data: query.facets.includes('year')
        ? [
            {
              type: 'year',
              // Like the API: 10 buckets if the request has no limit.
              buckets: years.slice(0, query.limit ?? 10).map(y => ({ value: `${y}`, count: 1 }))
            }
          ]
        : []
    }))
  })

  it('shows every year of the entity', async () => {
    const { wrapper } = await mountPage()
    expect(yearRequests()).toEqual([
      { facets: ['year'], limit: 400, filters: [{ type: 'entity', q: 'Q90' }] }
    ])
    const values = wrapper.findComponent({ name: 'Timeline' }).props('values')
    expect(values.map(({ t }: { t: number }) => t)).toEqual(years)
  })

  it('loads the years of the next entity', async () => {
    const { route } = await mountPage()
    route.value = { params: { entity_id: 'Q142' }, query: {} }
    await flushPromises()
    expect(yearRequests().map(({ filters }) => filters[0].q)).toEqual(['Q90', 'Q142'])
  })

  it('says so when the years cannot be loaded, and still shows the page', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    findFacets.mockImplementation(async ({ query }) => {
      if (query.facets.includes('year')) throw new Error('unavailable')
      return { data: [{ type: 'country', buckets: [] }] }
    })
    const { wrapper } = await mountPage()
    expect(wrapper.findComponent(SearchFacetTimeline).html()).toContain('timelineLoadError')
    expect(wrapper.findComponent({ name: 'StackedBarsPanel' }).exists()).toBe(true)
    log.mockRestore()
  })
})
