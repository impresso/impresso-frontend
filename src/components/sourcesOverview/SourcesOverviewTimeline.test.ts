import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SourcesOverviewTimeline from './SourcesOverviewTimeline.vue'

const global = {
  mocks: { $t: (key: string) => key, $n: String, $d: String },
  stubs: { Tooltip: true, SourcesOverviewDateValueItem: true }
}

const pointer = '.SourcesOverviewTimeline__pointer'
const axis = '.SourcesOverviewTimeline__xAxis'

const dateRange: [Date, Date] = [new Date(1900, 0, 1), new Date(1950, 11, 31)]
const dataValue = { id: 'EXP', label: "L'Express", value: 10, date: dateRange[0], dateRange }

describe('SourcesOverviewTimeline', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows no axis or pointer and ignores the mouse without data', async () => {
    const wrapper = mount(SourcesOverviewTimeline, {
      // the placeholder dates of the Corpus overview when there is no data
      props: { startDate: new Date('2030-12-31'), endDate: new Date('1700-01-01'), dataValues: [] },
      global
    })
    const container = wrapper.get('.timeline-container')
    await container.trigger('mousemove', { clientX: 300, clientY: 200 })
    await container.trigger('click', { clientX: 300, clientY: 200 })

    expect(wrapper.find(axis).exists()).toBe(false)
    expect(wrapper.find(pointer).exists()).toBe(false)
    expect(wrapper.html()).not.toContain('NaN')
    expect(wrapper.emitted('tooltipMove')).toBeUndefined()
    expect(wrapper.emitted('tooltipClick')).toBeUndefined()
  })

  it('shows the axis and the year at the pointer once the data has arrived', async () => {
    const wrapper = mount(SourcesOverviewTimeline, {
      props: { startDate: new Date('2030-12-31'), endDate: new Date('1700-01-01'), dataValues: [] },
      global
    })
    await wrapper.setProps({
      startDate: dateRange[0],
      endDate: dateRange[1],
      dataValues: [dataValue]
    })
    await wrapper.get('.timeline-container').trigger('mousemove', { clientX: 300, clientY: 100 })

    expect(wrapper.find(axis).exists()).toBe(true)
    expect(Number(wrapper.get(pointer).text())).toBeGreaterThanOrEqual(1900)
    expect(Number(wrapper.get(pointer).text())).toBeLessThanOrEqual(1950)
  })

  it('scrolls to where most titles of the first rows are visible', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600)
    const row = (id: string, year: number) => {
      const range: [Date, Date] = [new Date(year, 0, 1), new Date(year + 5, 11, 31)]
      return { id, label: id, value: 1, date: range[0], dateRange: range }
    }
    const wrapper = mount(SourcesOverviewTimeline, {
      props: {
        startDate: new Date(1700, 0, 1),
        endDate: new Date(2000, 11, 31),
        minimumGap: 10,
        minimumVerticalGap: 200,
        fitToContainerWidth: false,
        dataValues: [row('A', 1900), row('B', 1710), row('C', 1910), row('not visible', 1711)]
      },
      global
    })
    const container = wrapper.get('.timeline-container').element
    container.scrollTop = 50
    ;(wrapper.vm as unknown as { scrollToFirstRows(): void }).scrollToFirstRows()

    expect(container.scrollTop).toBe(0)
    // about 10 px per year: 1900 is around 2,000 px, minus the room for its title
    expect(container.scrollLeft).toBeGreaterThan(1500)
    expect(container.scrollLeft).toBeLessThan(2100)
  })
})
