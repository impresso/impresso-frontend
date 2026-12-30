import { mount, RouterLinkStub } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import { getImpressoMetadata } from '@/models/ImpressoMetadata'
import DataProviderPage from './DataProviderPage.vue'

const { route } = vi.hoisted(() => ({
  route: { name: '', params: {} as Record<string, string> }
}))
const currentRoute = reactive(route)
vi.mock('vue-router', () => ({ useRoute: () => currentRoute }))
vi.mock('@/services', () => ({
  dataProviders: { path: 'data-providers', find: vi.fn() }
}))

const RouterView = {
  name: 'RouterView',
  props: ['item', 'listFilters', 'listIsEmptyMessage'],
  template: '<div />'
}
const stub = (name: string, props: string[]) => ({ name, props, template: '<div />' })

const mountPage = (provider_id: string, name = 'dataProviderOverview') => {
  Object.assign(currentRoute, { name, params: { provider_id } })
  return mount(DataProviderPage, {
    global: {
      mocks: { $t: (key: string) => key, $n: String, $d: String },
      stubs: {
        'i-layout': { template: '<div><slot /></div>' },
        'i-layout-section': { template: '<div><slot name="header" /><slot /></div>' },
        ListOfFindResponseItemsSidebar: stub('ListOfFindResponseItemsSidebar', ['service', 'title']),
        PageNavbarHeading: {
          name: 'PageNavbarHeading',
          props: ['label', 'title'],
          template: '<div><slot name="actions" /></div>'
        },
        OpenInSearchButton: stub('OpenInSearchButton', ['filters']),
        SearchFacetTimeline: stub('SearchFacetTimeline', ['filters']),
        RouterLink: RouterLinkStub,
        RouterView
      }
    }
  })
}

const rtsFilters = [{ type: 'partner', q: 'RTS' }]

describe('DataProviderPage', () => {
  beforeEach(() => {
    getImpressoMetadata().impressoDataProviders = [
      { id: 'RTS', names: [{ langCode: 'en', name: 'Swiss Radio Television' }], bitmapIndex: 1 },
      { id: 'BNL', names: [{ langCode: 'en', name: 'National Library' }], bitmapIndex: 2 }
    ]
  })
  afterEach(() => {
    delete getImpressoMetadata().impressoDataProviders
  })

  it('shows the name and limits everything to the provider', () => {
    const wrapper = mountPage('RTS')
    expect(wrapper.getComponent({ name: 'PageNavbarHeading' }).props('title')).toBe(
      'Swiss Radio Television'
    )
    for (const name of ['OpenInSearchButton', 'SearchFacetTimeline']) {
      expect(wrapper.getComponent({ name }).props('filters')).toEqual(rtsFilters)
    }
    expect(wrapper.getComponent(RouterView).props()).toMatchObject({
      item: { id: 'RTS' },
      listFilters: rtsFilters
    })
  })

  it('follows the route to another provider', async () => {
    const wrapper = mountPage('RTS')
    currentRoute.params = { provider_id: 'BNL' }
    await wrapper.vm.$nextTick()
    expect(wrapper.getComponent({ name: 'PageNavbarHeading' }).props('title')).toBe(
      'National Library'
    )
    expect(wrapper.getComponent(RouterView).props('listFilters')).toEqual([
      { type: 'partner', q: 'BNL' }
    ])
  })

  it('has no timeline on the content items tab', () => {
    const wrapper = mountPage('RTS', 'dataProviderContentItems')
    expect(wrapper.findComponent({ name: 'SearchFacetTimeline' }).exists()).toBe(false)
    expect(wrapper.findComponent(RouterView).exists()).toBe(true)
  })

  it('says only once that a provider has no content items', async () => {
    const wrapper = mountPage('RTS')
    const timeline = wrapper.getComponent({ name: 'SearchFacetTimeline' })
    await timeline.vm.$emit('update:state', { status: 'success', total: 0 })
    expect(wrapper.findComponent(RouterView).exists()).toBe(false)
    await timeline.vm.$emit('update:state', { status: 'success', total: 5 })
    expect(wrapper.findComponent(RouterView).exists()).toBe(true)
  })

  it('reports an unknown provider instead of an empty overview', () => {
    const wrapper = mountPage('nope')
    expect(wrapper.get('[role="alert"]').text()).toBe('unknownProvider')
    expect(wrapper.findComponent(RouterView).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'OpenInSearchButton' }).exists()).toBe(false)
  })

  it('still works with the id when the list of providers could not be loaded', () => {
    delete getImpressoMetadata().impressoDataProviders
    const wrapper = mountPage('RTS')
    expect(wrapper.getComponent({ name: 'PageNavbarHeading' }).props('title')).toBe('RTS')
    expect(wrapper.findComponent(RouterView).exists()).toBe(true)
  })
})
