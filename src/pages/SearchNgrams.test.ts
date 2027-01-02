import { flushPromises, shallowMount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { Filter } from '@/models'
import SearchNgrams from './SearchNgrams.vue'

const create = vi.hoisted(() => vi.fn())
vi.mock('@/services', () => ({ ngramTrends: { create } }))
vi.mock('@/stores/user', () => ({ useUserStore: () => ({}) }))
vi.mock('@/composables/useNgramFacets', () => ({
  useNgramFacets: () => ({ fetchNgramFacets: vi.fn(), facets: [], contentItemsCount: 1 })
}))
vi.mock('@/components/modules/SearchSidebar.vue', () => ({ default: {} }))

it.each([true, false])(
  'exports the trend request filters (inherited keyword: %s)',
  async inherited => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: SearchNgrams }]
    })
    await router.push('/?unigrams=ship')
    const filters: Filter[] = [{ type: 'language', q: ['en'] }]
    if (inherited) filters.push({ type: 'string', q: ['Titanic'] })
    create.mockResolvedValue({
      trends: [{ ngram: 'ship', values: [2], total: 2 }],
      domainValues: ['1912'],
      totals: [100],
      timeInterval: 'year'
    })
    const wrapper = shallowMount(SearchNgrams, {
      props: { filters },
      global: {
        plugins: [router],
        mocks: { $t: (key: string) => key },
        stubs: {
          'b-form-checkbox': true,
          'b-form-group': true,
          'b-navbar-nav': true,
          'b-navbar': true,
          'b-dropdown': true,
          'i-layout': { template: '<div><slot /></div>' },
          'i-layout-section': { template: '<div><slot /></div>' }
        }
      }
    })
    await flushPromises()
    const href = wrapper.get('a[download="unigrams.json"]').attributes('href')
    const exported = JSON.parse(decodeURIComponent(href.split(',')[1]))
    const request = create.mock.lastCall![0]
    expect(request.filters).toMatchObject([
      { type: 'language', q: 'en' },
      { type: 'hasTextContents' }
    ])
    expect(exported.filters).toEqual(request.filters)
    expect(exported.data[0].label).toBe('ship')
    wrapper.unmount()
  }
)
