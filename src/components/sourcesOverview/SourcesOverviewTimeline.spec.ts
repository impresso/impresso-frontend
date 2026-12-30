import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SourcesOverviewTimeline from './SourcesOverviewTimeline.vue'

const row = (id: string) => ({
  id,
  label: id,
  date: new Date(1900, 0, 1),
  dateRange: [new Date(1900, 0, 1), new Date(1901, 0, 1)] as [Date, Date],
  value: 1
})

const mountTimeline = () =>
  mount(SourcesOverviewTimeline, {
    props: {
      startDate: new Date(1900, 0, 1),
      endDate: new Date(1910, 0, 1),
      dataValues: [row('a')]
    },
    global: {
      stubs: { SourcesOverviewDateValueItem: true, Tooltip: true },
      mocks: { $t: (key: string) => key, $d: String, $n: String }
    }
  })

describe('SourcesOverviewTimeline viewportChange', () => {
  it('is sent as soon as the timeline is shown, without moving the mouse', () => {
    const wrapper = mountTimeline()
    expect(wrapper.emitted('viewportChange')?.length).toBeGreaterThan(0)
    expect(wrapper.emitted('tooltipMove')).toBeUndefined()
  })

  it('is sent again when rows are added', async () => {
    const wrapper = mountTimeline()
    const before = wrapper.emitted('viewportChange')!.length
    await wrapper.setProps({ dataValues: ['a', 'b', 'c', 'd', 'e'].map(row) })
    expect(wrapper.emitted('viewportChange')!.length).toBe(before + 1)
  })

  it('is sent with the new position when the timeline is scrolled', async () => {
    const wrapper = mountTimeline()
    const container = wrapper.find('.timeline-container')
    container.element.scrollTop = 40
    await container.trigger('scroll')
    expect(wrapper.emitted('viewportChange')!.at(-1)).toEqual([
      expect.objectContaining({ scrollTop: 40 })
    ])
  })
})
