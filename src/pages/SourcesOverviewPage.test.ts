import { flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import SourcesOverviewModal from '@/components/sourcesOverview/SourcesOverviewModal.vue'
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

describe('SourcesOverviewPage guide', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    findFacets.mockResolvedValue({ data: [] })
  })

  it('opens by itself until the user closes it', async () => {
    const guideOf = (page: ReturnType<typeof mountPage>) => page.findComponent(SourcesOverviewModal)

    const firstVisit = mountPage([])
    await flushPromises()
    expect(guideOf(firstVisit).props('isVisible')).toBe(true)
    guideOf(firstVisit).vm.$emit('dismiss')
    await flushPromises()
    expect(guideOf(firstVisit).props('isVisible')).toBe(false)
    firstVisit.unmount()

    const secondVisit = mountPage([])
    await flushPromises()
    expect(guideOf(secondVisit).props('isVisible')).toBe(false)
  })

  it('names only the filters that the page applies', async () => {
    const page = mountPage([
      { type: 'language', q: ['fr'] },
      { type: 'unknown', q: ['x'] }
    ])
    await flushPromises()
    expect(page.findComponent(SourcesOverviewModal).props('filters')).toEqual([
      { type: 'language', q: ['fr'] }
    ])
  })
})
