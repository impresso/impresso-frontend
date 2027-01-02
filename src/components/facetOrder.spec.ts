import { mount, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CollectionDetailPage from '@/components/CollectionDetailPage.vue'
import EntitiesDetailPage from '@/components/EntitiesDetailPage.vue'
import Explorer from '@/components/Explorer.vue'
import ItemOverview from '@/components/ItemOverview.vue'
import ListOfSearchFacetsStackedBars from '@/components/ListOfSearchFacetsStackedBars.vue'
import RefineFiltersButton from '@/components/RefineFiltersButton.vue'
import TextReuseOverview from '@/components/modules/textReuse/TextReuseOverview.vue'
import { inSidebarOrder, TextContentItemFacets } from '@/logic/filters'
import type { FacetType } from '@/models'

vi.mock('@/services', () => new Proxy({}, { get: () => ({}), has: () => true }))

const sidebar: string[] = [...TextContentItemFacets, 'collection']

const expectSidebarOrder = (types: string[]) => {
  const names = types.map(type => (type === 'newspaper' ? 'mediaSource' : type))
  expect(names.length).toBeGreaterThan(5)
  expect(names).toEqual(sidebar.filter(type => names.includes(type)))
}

describe('order of the facets', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('follows the search sidebar and puts unknown types last', () => {
    const types: FacetType[] = ['year', 'topic', 'newspaper', 'collection', 'language']
    expect(inSidebarOrder(types)).toEqual(['language', 'newspaper', 'topic', 'collection', 'year'])
    expect(types[0]).toBe('year')
  })

  it('is the same in the overview tab of media sources, providers, issues and topics', () => {
    const wrapper = shallowMount(ItemOverview, { props: { item: { id: 'GDL' } } })
    expectSidebarOrder(wrapper.getComponent(ListOfSearchFacetsStackedBars).props('facetTypes'))
  })

  it('is the same in the text reuse overview', () => {
    const wrapper = shallowMount(TextReuseOverview)
    expectSidebarOrder(wrapper.getComponent(ListOfSearchFacetsStackedBars).props('facetTypes'))
  })

  it('is the same in the window of the filter icon', () => {
    const wrapper = mount(RefineFiltersButton, {
      global: { stubs: { Explorer: true, Teleport: true }, mocks: { $t: (key: string) => key } }
    })
    expectSidebarOrder(wrapper.getComponent(Explorer).props('includedTypes')!)
  })

  it('is the same on the entity page', () => {
    const { facetTypes } = EntitiesDetailPage.props as unknown as {
      facetTypes: { default: () => string[] }
    }
    expectSidebarOrder(facetTypes.default())
  })

  it('is the same on the collection page', () => {
    const data = CollectionDetailPage.data as unknown as () => { facetTypes: string[] }
    expectSidebarOrder(data().facetTypes)
  })
})
