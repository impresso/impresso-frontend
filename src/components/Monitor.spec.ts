import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Monitor from '@/components/Monitor.vue'
import { useMonitorStore } from '@/stores/monitor'

vi.mock('@/services', () => ({
  contentItems: { find: vi.fn().mockResolvedValue({ pagination: { total: 4 } }) },
  searchFacets: { get: vi.fn().mockResolvedValue({ buckets: [] }) },
  entities: { get: vi.fn().mockResolvedValue({ id: 'person-1', type: 'person' }) }
}))

const global = {
  stubs: {
    RouterLink: RouterLinkStub,
    Timeline: true,
    WikidataBlock: true,
    ItemLabel: true,
    SearchQuerySummary: true,
    Ellipsis: { template: '<div><slot /></div>' },
    BFormCheckbox: true,
    Icon: true
  },
  mocks: { $t: (key: string) => key, $n: (value: number) => String(value) }
}

describe('Monitor', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('keeps the subtitle with the title and supports reducing and closing', async () => {
    const monitor = useMonitorStore()
    monitor.isActive = true
    monitor.item = { id: 'person-1' }
    monitor.type = 'person'
    monitor.subtitle = '(right comparable)'
    const wrapper = mount(Monitor, { global })

    expect(wrapper.get('.monitor-header-title').text()).toContain('(right comparable)')
    expect(wrapper.find('.ModalDraggable__content').exists()).toBe(true)
    await wrapper.get('button[aria-label="reduce"]').trigger('click')
    expect(wrapper.find('.ModalDraggable__content').exists()).toBe(false)
    await wrapper.get('button[aria-label="restore"]').trigger('click')
    expect(wrapper.find('.ModalDraggable__content').exists()).toBe(true)
    await wrapper.get('button[aria-label="actions.close"]').trigger('click')
    expect(monitor.isActive).toBe(false)
  })

  it('applies the selected item to the registered comparable filters', async () => {
    const monitor = useMonitorStore()
    const callback = vi.fn()
    monitor.activate({
      item: { id: 'person-1' },
      type: 'person',
      filters: [{ type: 'language', q: 'de' }],
      filtersUpdatedCallback: callback
    })
    const wrapper = mount(Monitor, { global })
    await flushPromises()

    const addButton = wrapper.findAll('button').find(button =>
      button.text().includes('actions.addToCurrentFilters')
    )
    expect(addButton).toBeDefined()
    await addButton!.trigger('click')
    expect(callback).toHaveBeenCalledWith([
      { type: 'language', q: 'de' },
      expect.objectContaining({ type: 'person', q: 'person-1', context: 'include' })
    ])
    expect(monitor.isActive).toBe(false)
  })

  it.each(['newspaper', 'mediaSource'] as const)('links a %s to its media source page', type => {
    const monitor = useMonitorStore()
    monitor.isActive = true
    monitor.item = { id: 'NZZ' }
    monitor.type = type
    const wrapper = mount(Monitor, { global })

    expect(wrapper.getComponent(RouterLinkStub).props('to')).toEqual({
      name: 'mediaSourceMetadata',
      params: { media_source_id: 'NZZ' }
    })
  })
})
