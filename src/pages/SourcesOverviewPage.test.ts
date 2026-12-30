import { flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import SourcesOverviewPage from './SourcesOverviewPage.vue'

const { findFacets } = vi.hoisted(() => ({ findFacets: vi.fn() }))
vi.mock('@/services', () => ({
  searchFacets: { find: findFacets },
  stats: {
    get: vi.fn(),
    find: vi
      .fn()
      .mockResolvedValue({ items: [], itemsDictionary: {}, meta: { resolution: 'year' } })
  },
  filtersItems: { find: vi.fn().mockResolvedValue({ filtersWithItems: [] }) }
}))
vi.mock('@/components/modules/SearchSidebar.vue', () => ({ default: { template: '<div />' } }))
vi.mock('vue-router', () => ({
  useRoute: () => ({ query: {} }),
  useRouter: () => ({ push: vi.fn() })
}))

const slots = { template: '<div><slot name="header" /><slot /></div>' }

const mountPage = (filters: { type: string; q: string[] }[]) =>
  shallowMount(SourcesOverviewPage, {
    props: { filters, filtersWithItems: filters },
    global: {
      mocks: { $t: (key: string) => key, $n: String, $d: String },
      stubs: {
        'i-layout': slots,
        'i-layout-section': slots,
        PageNavbarHeading: { props: ['label', 'title'], template: '<h1>{{ title }}</h1>' }
      }
    }
  })

describe('SourcesOverviewPage title', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    findFacets.mockResolvedValue({ data: [] })
  })

  it.each([
    ['names the page without filters', [], 'pageTitle'],
    ['says that filters are active', [{ type: 'language', q: ['fr'] }], 'pageTitle-filtered'],
    ['ignores filters the page does not support', [{ type: 'unknown', q: ['x'] }], 'pageTitle']
  ])('%s', async (_, filters, title) => {
    const wrapper = mountPage(filters)
    expect(wrapper.get('h1').text()).toBe('pageTitle-loading')
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe(title)
  })
})
