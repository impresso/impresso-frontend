import { flushPromises, shallowMount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import type { Filter } from '@/models'
import HistogramSlider from '@/components/modules/vis/HistogramSlider.vue'
import FilterDecimalRange from './FilterDecimalRange.vue'
import FilterDynamicRange from './FilterDynamicRange.vue'

vi.mock('@/services', () => ({ stats: { get: vi.fn() }, getSearchFacetsService: vi.fn() }))

const german: Filter[] = [{ type: 'language', q: ['de'] }]

/** A service whose responses are sent by the test, in any order. */
function controlledService() {
  const responses: ((response: any) => void)[] = []
  const call = vi.fn(() => new Promise<any>(resolve => responses.push(resolve)))
  return { call, responses }
}

const stats = (max: number) => ({ statistics: { min: 0, max }, total: 1 })
const facet = (count: number) => ({ buckets: [{ value: 0, count }] })

describe.each([
  { name: 'FilterDynamicRange', component: FilterDynamicRange, facetType: 'contentLength' },
  { name: 'FilterDecimalRange', component: FilterDecimalRange, facetType: 'ocrQuality' }
])('$name, when the filters change while loading', ({ component, facetType }) => {
  function mountFiltered() {
    const statsService = controlledService()
    const facetService = controlledService()
    const wrapper = shallowMount(component as any, {
      props: {
        facetType,
        facetFilters: german,
        statsProvider: statsService.call,
        facetSearchProvider: () => facetService.call
      },
      global: { mocks: { $t: (key: string) => key, $n: String } }
    })
    const counts = () =>
      (wrapper.findComponent(HistogramSlider).props('buckets') as { count: number }[]).map(
        ({ count }) => count
      )
    return { wrapper, statsService, facetService, counts }
  }

  it('ignores an outdated range that arrives last', async () => {
    const { wrapper, statsService, facetService, counts } = mountFiltered()
    await wrapper.setProps({ facetFilters: [] })
    expect(statsService.call).toHaveBeenCalledTimes(2)

    statsService.responses[1](stats(1))
    await flushPromises()
    facetService.responses[0](facet(200))
    await flushPromises()
    const value = wrapper.findComponent(HistogramSlider).props('modelValue')

    statsService.responses[0](stats(0.5))
    await flushPromises()

    expect(facetService.call).toHaveBeenCalledTimes(1)
    expect(wrapper.findComponent(HistogramSlider).props('modelValue')).toEqual(value)
    expect(counts()).toEqual([200])
  })

  it('ignores outdated bars that arrive last', async () => {
    const { wrapper, statsService, facetService, counts } = mountFiltered()
    statsService.responses[0](stats(0.5))
    await flushPromises()
    await wrapper.setProps({ facetFilters: [] })
    statsService.responses[1](stats(1))
    await flushPromises()

    facetService.responses[1](facet(200))
    await flushPromises()
    facetService.responses[0](facet(10))
    await flushPromises()

    expect(counts()).toEqual([200])
  })

  it('keeps loading when only the outdated response has arrived', async () => {
    const { wrapper, statsService, facetService, counts } = mountFiltered()
    statsService.responses[0](stats(0.5))
    await flushPromises()
    await wrapper.setProps({ facetFilters: [] })

    facetService.responses[0](facet(10))
    await flushPromises()
    expect(wrapper.findComponent(HistogramSlider).exists()).toBe(false)

    statsService.responses[1](stats(1))
    await flushPromises()
    facetService.responses[1](facet(200))
    await flushPromises()
    expect(counts()).toEqual([200])
  })
})
