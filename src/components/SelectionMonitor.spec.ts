import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import SelectionMonitor from '@/components/SelectionMonitor.vue'
import type { Filter } from '@/models'
import FilterFactory from '@/models/FilterFactory'
import { useSelectionMonitorStore } from '@/stores/selectionMonitor'

const { findFacets } = vi.hoisted(() => ({ findFacets: vi.fn() }))
vi.mock('@/services', () => ({
  getSearchFacetsService: () => ({ find: findFacets }),
  filtersItems: { find: vi.fn().mockResolvedValue({ data: [] }) },
  contentItems: { find: vi.fn() },
  textReusePassages: { find: vi.fn() }
}))

const global = {
  stubs: {
    ModalDraggable: { template: '<div><slot name="header-actions" /><slot /></div>' },
    ItemLabel: true,
    RouterLink: RouterLinkStub,
    EntityPreview: true,
    MediaSourcePreview: true,
    TopicPreview: true,
    SearchFacetTimeline: true,
    SearchQuerySummary: true,
    Ellipsis: { template: '<div><slot /></div>' },
    BFormCheckbox: true,
    Icon: true,
    InfoButton: true,
    SelectionMonitorFilterRange: true
  },
  mocks: { $t: (key: string) => key, $n: (value: number) => String(value) }
}

const current = FilterFactory.create({ type: 'language', q: ['de'] })
const context = FilterFactory.create({ type: 'country', q: ['CH'] })

describe('SelectionMonitor search actions', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it.each([false, true])(
    'adds the item and initial context to the entire current search with toggle %s',
    async applyCurrentSearchFilters => {
      useSelectionMonitorStore().show({
        type: 'person',
        item: { id: 'person-1' },
        displayCurrentSearchFilters: true,
        applyCurrentSearchFilters,
        initialSearchFilters: [context, current]
      })
      const wrapper = mount(SelectionMonitor, { props: { filters: [current] }, global })

      await wrapper.findAll('button').find(button => button.text() === 'actions.addToCurrentFilters')!.trigger('click')

      expect(wrapper.emitted('change')?.[0]?.[0]).toEqual([
        current,
        context,
        expect.objectContaining({ type: 'person', q: ['person-1'] })
      ])
    }
  )

  it.each(['partner', 'mediaSource'])(
    'does not repeat a %s that is already in the search',
    async type => {
      const inSearch = { type, q: 'x', context: 'include' } as Filter
      useSelectionMonitorStore().show({
        type,
        item: { id: 'x' },
        displayCurrentSearchFilters: true,
        applyCurrentSearchFilters: true
      })
      const wrapper = mount(SelectionMonitor, { props: { filters: [inSearch] }, global })

      const summary = wrapper.getComponent({ name: 'SearchQuerySummary' })
      expect(summary.props('searchQuery').filters).toEqual([inSearch])

      await wrapper
        .findAll('button')
        .find(button => button.text() === 'actions.addToCurrentFilters')!
        .trigger('click')
      expect(wrapper.emitted('change')?.[0]?.[0]).toEqual([inSearch])
    }
  )

  it('counts only the items of a newspaper and adds it to the search as a media source', async () => {
    useSelectionMonitorStore().show({ type: 'newspaper', item: { id: 'IMP' } })
    const wrapper = mount(SelectionMonitor, { props: { filters: [current] }, global })
    const mediaSource = expect.objectContaining({ type: 'mediaSource', q: ['IMP'] })

    const timeline = wrapper.getComponent({ name: 'SearchFacetTimeline' })
    expect(timeline.props('filters')).toEqual([mediaSource])

    await wrapper
      .findAll('button')
      .find(button => button.text() === 'actions.addToCurrentFilters')!
      .trigger('click')
    expect(wrapper.emitted('change')?.[0]?.[0]).toEqual([current, mediaSource])
  })

  it('links a provider to its page and closes when the link is followed', async () => {
    const store = useSelectionMonitorStore()
    store.show({ type: 'partner', item: { id: 'BNL' } })
    const wrapper = mount(SelectionMonitor, { global })

    const link = wrapper.getComponent(RouterLinkStub)
    expect(link.props('to')).toEqual({
      name: 'dataProviderOverview',
      params: { provider_id: 'BNL' }
    })
    await link.trigger('click')
    expect(store.isActive).toBe(false)
  })

  it('replaces the whole search with only the selected item, even if it is already present', async () => {
    const person = FilterFactory.create({ type: 'person', q: ['person-1'] })
    useSelectionMonitorStore().show({
      type: 'person',
      item: { id: 'person-1' },
      applyCurrentSearchFilters: true,
      displayCurrentSearchFilters: true,
      initialSearchFilters: [context]
    })
    const wrapper = mount(SelectionMonitor, { props: { filters: [current, person] }, global })

    await wrapper.findAll('button').find(button => button.text() === 'replaceInSearch')!.trigger('click')

    expect(wrapper.emitted('change')?.[0]?.[0]).toEqual([
      expect.objectContaining({ type: 'person', q: ['person-1'] })
    ])
  })

  it('adds an edited range and resets it when a different item of the same type is opened', async () => {
    const monitor = useSelectionMonitorStore()
    monitor.show({ type: 'ocrQuality', item: { q: ['0.1', '0.2'] } })
    const wrapper = mount(SelectionMonitor, { props: { filters: [current] }, global })
    const edited = FilterFactory.create({ type: 'ocrQuality', q: ['0.3', '0.4'] })

    wrapper.getComponent({ name: 'SelectionMonitorFilterRange' }).vm.$emit('changeFilter', edited)
    await wrapper.findAll('button').find(button => button.text() === 'actions.addToCurrentFilters')!.trigger('click')
    expect(wrapper.emitted('change')?.[0]?.[0]).toEqual([current, edited])

    monitor.show({ type: 'ocrQuality', item: { q: ['0.5', '0.6'] } })
    await wrapper.vm.$nextTick()
    await wrapper.findAll('button').find(button => button.text() === 'replaceInSearch')!.trigger('click')
    expect(wrapper.emitted('change')?.[1]?.[0]).toEqual([
      expect.objectContaining({ type: 'ocrQuality', q: ['0.5', '0.6'] })
    ])
  })
})

describe('SelectionMonitor total', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('keeps the total when the same item is opened again', async () => {
    findFacets.mockResolvedValue({
      data: [
        {
          type: 'year',
          numBuckets: 2,
          buckets: [
            { value: '1910', count: 40, item: { y: 1910 } },
            { value: '1911', count: 2, item: { y: 1911 } }
          ]
        }
      ]
    })
    const monitor = useSelectionMonitorStore()
    const wrapper = mount(SelectionMonitor, {
      global: {
        ...global,
        stubs: { ...global.stubs, SearchFacetTimeline: false, Timeline: true, LoadingBlock: true },
        mocks: { ...global.mocks, $t: (key: string, args?: { count?: string }) => `${key} ${args?.count ?? ''}` }
      }
    })
    const open = async (id: string) => {
      monitor.show({ type: 'country', item: { id }, displayCurrentSearchFilters: true })
      await flushPromises()
    }

    await open('CH')
    expect(wrapper.html()).toContain('itemStats 42')
    await open('CH')
    expect(wrapper.html()).toContain('itemStats 42')
    expect(findFacets).toHaveBeenCalledTimes(1)
  })
})

describe('SelectionMonitor preview links', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it.each([
    ['mediaSource', 'MediaSourcePreview'],
    ['newspaper', 'MediaSourcePreview'],
    ['topic', 'TopicPreview'],
    ['person', 'EntityPreview']
  ])('closes the %s preview when its page is opened', async (type, name) => {
    const monitor = useSelectionMonitorStore()
    monitor.show({ type, item: { id: 'item-1' } })
    const wrapper = mount(SelectionMonitor, { global })

    wrapper.getComponent({ name }).vm.$emit('more')
    await wrapper.vm.$nextTick()

    expect(monitor.isActive).toBe(false)
    expect(wrapper.findComponent({ name }).exists()).toBe(false)
  })
})
