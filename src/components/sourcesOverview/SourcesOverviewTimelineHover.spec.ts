import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SourcesOverviewTimeline from './SourcesOverviewTimeline.vue'

const RowHeight = 50
const AxisHeight = 65
// 101 years of 10 px, drawn from 120 px to 970 px
const xOfYear = (year: number) => 120 + ((year - 1800) / 101) * 850
const yOfRow = (row: number) => AxisHeight + row * RowHeight + RowHeight / 2

const source = (id: string, from: number, to: number) => ({
  id,
  label: `Source ${id}`,
  date: new Date(from, 0, 1),
  dateRange: [new Date(from, 0, 1), new Date(to, 11, 31)] as [Date, Date],
  value: 3,
  dataValues: [
    {
      id: `${id}.1`,
      date: new Date(from, 0, 1),
      dateRange: [new Date(from, 0, 1), new Date(from, 11, 31)] as [Date, Date],
      value: 3
    }
  ]
})

const mountTimeline = (dataValues = [source('A', 1850, 1870), source('B', 1880, 1880)]) => {
  const wrapper = mount(SourcesOverviewTimeline, {
    props: {
      startDate: new Date(1800, 0, 1),
      endDate: new Date(1900, 11, 31),
      dataValues,
      minimumGap: 10,
      minimumVerticalGap: RowHeight,
      fitToContainerWidth: false
    },
    global: {
      mocks: {
        $t: (key: string) => key,
        $n: (n: number) => String(n),
        $d: (date: Date) => String(date.getFullYear())
      }
    }
  })
  const container = wrapper.find('.timeline-container')
  return {
    wrapper,
    container,
    moveTo: (x: number, y: number) => container.trigger('mousemove', { clientX: x, clientY: y }),
    clickAt: (x: number, y: number) => container.trigger('click', { clientX: x, clientY: y }),
    isTooltipActive: () => wrapper.find('.Tooltip').classes('active'),
    tooltipText: () => wrapper.find('.Tooltip').text(),
    highlighted: () => wrapper.findAll('.highlighted').length
  }
}

describe('SourcesOverviewTimeline hover', () => {
  it('shows the tooltip and highlights the bar under the mouse', async () => {
    const { moveTo, isTooltipActive, tooltipText, highlighted } = mountTimeline()
    await moveTo(xOfYear(1850.5), yOfRow(0))
    expect(isTooltipActive()).toBe(true)
    expect(tooltipText()).toContain('Source A')
    expect(highlighted()).toBe(1)
  })

  it('says that there are no content items in a gap within the period of a source', async () => {
    const { moveTo, isTooltipActive, wrapper } = mountTimeline()
    await moveTo(xOfYear(1860), yOfRow(0))
    expect(isTooltipActive()).toBe(true)
    expect(wrapper.find('.SourcesOverviewTimeline__empty').exists()).toBe(true)
  })

  it.each([
    ['on the empty part of a row', xOfYear(1890), yOfRow(0)],
    ['on the year axis', xOfYear(1860), 30],
    ['below the last row', xOfYear(1880.5), yOfRow(2)]
  ])('shows only the year %s', async (_, x, y) => {
    const { moveTo, isTooltipActive, highlighted, wrapper } = mountTimeline()
    await moveTo(x, y)
    expect(isTooltipActive()).toBe(false)
    expect(highlighted()).toBe(0)
    // the navigator still needs the position
    expect(wrapper.emitted('tooltipMove')).toHaveLength(1)
  })

  it('uses the row under the mouse up to its edge', async () => {
    const { moveTo, tooltipText, isTooltipActive } = mountTimeline([
      source('A', 1850, 1850),
      source('B', 1850, 1850)
    ])
    await moveTo(xOfYear(1850.5), AxisHeight + RowHeight - 1)
    expect(isTooltipActive()).toBe(true)
    expect(tooltipText()).toContain('Source A')
    await moveTo(xOfYear(1850.5), AxisHeight + RowHeight + 1)
    expect(tooltipText()).toContain('Source B')
  })

  it('shows the year of the bar just next to its end', async () => {
    const { moveTo, isTooltipActive, tooltipText } = mountTimeline()
    await moveTo(xOfYear(1881) + 2, yOfRow(1))
    expect(isTooltipActive()).toBe(true)
    expect(tooltipText()).toContain('1880')
    expect(tooltipText()).not.toContain('1881')
  })

  it('hides the tooltip when the mouse leaves, also if the timeline is scrolled then', async () => {
    const { moveTo, container, isTooltipActive } = mountTimeline()
    await moveTo(xOfYear(1860), yOfRow(0))
    await container.trigger('mouseleave')
    expect(isTooltipActive()).toBe(false)
    await container.trigger('scroll')
    expect(isTooltipActive()).toBe(false)
  })

  it('opens a source with a click on its bar or title, but not elsewhere', async () => {
    const { clickAt, wrapper } = mountTimeline()
    await clickAt(xOfYear(1890), yOfRow(0))
    await clickAt(xOfYear(1860), 30)
    expect(wrapper.emitted('tooltipClick')).toBeUndefined()

    await clickAt(xOfYear(1860), yOfRow(0))
    await wrapper
      .findAll('.SourcesOverviewDateValueItem .label')[1]
      .trigger('click', { clientX: 20, clientY: yOfRow(1) })
    const clicks = wrapper.emitted('tooltipClick') as [{ idx: number }][]
    expect(clicks.map(([payload]) => payload.idx)).toEqual([0, 1])
  })

  it('does not fail without data', async () => {
    const { moveTo, wrapper } = mountTimeline([])
    await moveTo(xOfYear(1860), yOfRow(0))
    // there is nothing to describe, so the tooltip is not drawn at all
    expect(wrapper.find('.Tooltip').exists()).toBe(false)
    expect(wrapper.emitted('tooltipMove')).toBeUndefined()
  })
})
