import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import SearchFacets from './SearchFacets.vue'
import FacetModel from '@/models/Facet'
import type { FacetType } from '@/models'
import { useSettingsStore } from '@/stores/settings'

vi.mock('@/services', () => ({ getSearchFacetsService: () => ({ get: vi.fn() }) }))
// not shown in these tests, and they need more services
vi.mock('@/components/modules/FilterDynamicRange.vue', () => ({ default: {} }))
vi.mock('@/components/modules/FilterDecimalRange.vue', () => ({ default: {} }))

const mountFacets = (types: FacetType[] = ['language', 'mediaSource', 'person', 'topic']) =>
  mount(SearchFacets, {
    attachTo: document.body,
    props: { facets: types.map(type => new FacetModel({ type })) },
    global: {
      stubs: {
        InfoButton: true,
        FilterMonitor: true,
        FilterFacetBucket: true,
        BButton: { template: '<button><slot /></button>' }
      },
      mocks: { $t: (key: string) => key, $te: () => false, $n: String }
    }
  })

type Wrapper = ReturnType<typeof mountFacets>
const row = (wrapper: Wrapper, type: string) => wrapper.find(`[data-testid="facet-filter-${type}"]`)
const pin = (wrapper: Wrapper, type: string) => row(wrapper, type).find('.filter-facet__pin')
const order = (wrapper: Wrapper) =>
  wrapper
    .findAll('.filter-facet')
    .map(facet => facet.attributes('data-testid')?.replace('facet-filter-', ''))
const headings = (wrapper: Wrapper) =>
  wrapper.findAll('.SearchFacets__heading').map(heading => heading.text())

describe('SearchFacets pins', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    setActivePinia(createPinia())
  })

  it('keeps the usual order without headings when nothing is pinned', () => {
    const wrapper = mountFacets()
    expect(order(wrapper)).toEqual(['language', 'mediaSource', 'person', 'topic'])
    expect(headings(wrapper)).toEqual([])
  })

  it('moves pinned facets to the top in their usual order, and back', async () => {
    const wrapper = mountFacets()
    await pin(wrapper, 'topic').trigger('click')
    await pin(wrapper, 'person').trigger('click')
    expect(order(wrapper)).toEqual(['person', 'topic', 'language', 'mediaSource'])
    expect(headings(wrapper)).toEqual(['pinnedFacets', 'moreFacets'])
    expect(pin(wrapper, 'topic').attributes('aria-pressed')).toBe('true')

    await pin(wrapper, 'person').trigger('click')
    await pin(wrapper, 'topic').trigger('click')
    expect(order(wrapper)).toEqual(['language', 'mediaSource', 'person', 'topic'])
    expect(headings(wrapper)).toEqual([])
  })

  it('keeps an opened facet open, and only that one, when the order changes', async () => {
    const wrapper = mountFacets()
    await row(wrapper, 'topic').find('[data-testid="expand-collapse-button"]').trigger('click')
    await pin(wrapper, 'topic').trigger('click')
    const open = wrapper
      .findAll('.filter-facet')
      .filter(facet => facet.find('[data-testid="facet-buckets"]').exists())
    expect(open.map(facet => facet.attributes('data-testid'))).toEqual(['facet-filter-topic'])
  })

  it('keeps the keyboard focus on the pin', async () => {
    const wrapper = mountFacets()
    await pin(wrapper, 'topic').trigger('click')
    await wrapper.vm.$nextTick()
    expect(document.activeElement).toBe(pin(wrapper, 'topic').element)
  })

  it('skips pinned facets that the page does not have', () => {
    useSettingsStore().pinnedFacetTypes = ['collection', 'person']
    const wrapper = mountFacets()
    expect(order(wrapper)).toEqual(['person', 'language', 'mediaSource', 'topic'])
    useSettingsStore().pinnedFacetTypes = ['collection']
    expect(headings(mountFacets())).toEqual([])
  })
})
