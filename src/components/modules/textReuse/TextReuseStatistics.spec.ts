import { flushPromises, shallowMount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PowerVisBase from '@/components/modules/vis/PowerVisBase.vue'
import TextReuseStatistics from './TextReuseStatistics.vue'

const { find } = vi.hoisted(() => ({ find: vi.fn() }))
vi.mock('@/services', () => ({ stats: { find } }))
vi.mock('@/stores/selectionMonitor', () => ({ useSelectionMonitorStore: () => ({}) }))

const item = (label: string) => ({ domain: { label, value: label }, value: { count: 1 } })

const drawnFromTop = async (query: Record<string, string>) => {
  const wrapper = shallowMount(TextReuseStatistics, {
    global: { mocks: { $t: (key: string) => key, $route: { query } }, stubs: ['b-navbar-nav'] }
  })
  await flushPromises()
  const { items } = wrapper.getComponent(PowerVisBase).props('data') as any
  // the chart draws the first item at the bottom
  return items.map((d: any) => d.domain.label).reverse()
}

describe('TextReuseStatistics', () => {
  beforeEach(() => {
    find.mockReset()
    find.mockResolvedValue({ meta: {}, items: [item('first'), item('second')] })
  })

  it('asks for the newspapers with the most passages by default', async () => {
    expect(await drawnFromTop({ vis: 'trcsize_vs_newspaper' })).toEqual(['first', 'second'])
    expect(find.mock.calls[0][0].query.sort).toBe('count desc')
  })

  it.each(['count asc', 'mean desc'])(
    'shows the first newspaper of "%s" at the top',
    async sort => {
      const query = { vis: 'troverlap_vs_newspapers', vis_sort: sort }
      expect(await drawnFromTop(query)).toEqual(['first', 'second'])
      expect(find.mock.calls[0][0].query.sort).toBe(sort)
    }
  )

  it('does not change the order of charts without an order menu', async () => {
    expect(await drawnFromTop({ vis: 'trcsize_vs_time' })).toEqual(['second', 'first'])
  })
})
