import { schemeCategory10 } from 'd3'
import { beforeEach, describe, expect, it } from 'vitest'
import TimeMultiLineChart from './TimeMultiLineChart'

const items = [
  { time: new Date('1900-01-01'), value: 1 },
  { time: new Date('1901-01-01'), value: 3 },
  { time: new Date('1902-01-01'), value: 2 }
]
const withItems = [{ label: 'europa', items }]
const empty = [{ label: 'europa', items: [] }]

describe('TimeMultiLineChart', () => {
  let element: HTMLElement
  let chart: TimeMultiLineChart
  let tooltip: ReturnType<TimeMultiLineChart['tooltipData']> | undefined

  const texts = (layer: string) =>
    [...element.querySelectorAll(`g.${layer} > text`)].map(({ textContent }) => textContent)
  const count = (selector: string) => element.querySelectorAll(selector).length
  const hover = () => {
    const svg = element.querySelector('svg')!
    svg.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, clientX: 10, clientY: 10 }))
  }

  beforeEach(() => {
    element = document.createElement('div')
    document.body.replaceChildren(element)
    tooltip = undefined
    element.addEventListener('tooltip', e => (tooltip = (e as CustomEvent).detail))
    chart = new TimeMultiLineChart({ element })
  })

  it('draws nothing for a line without items', () => {
    chart.render(empty)
    expect(count('svg > g > *')).toBe(0)
  })

  it('goes from data to empty and back', () => {
    chart.render(withItems)
    expect(texts('labels')).toEqual(['europa'])
    expect(texts('peak')).toEqual(['3'])

    chart.render(empty)
    expect(count('svg > g > *')).toBe(0)

    chart.render(withItems)
    expect(texts('labels')).toEqual(['europa'])
    expect(texts('peak')).toEqual(['3'])
    expect(count('g.lines path.metric')).toBe(1)
    expect(count('g.axes g.x')).toBe(1)
  })

  it('hides the tooltip when the data goes away, and ignores the mouse', () => {
    chart.render(withItems)
    hover()
    expect(tooltip?.isActive).toBe(true)

    chart.render(empty)
    expect(tooltip).toMatchObject({ isActive: false, item: { items: [], colors: [] } })

    hover()
    expect(tooltip?.isActive).toBe(false)
    expect(count('g.interaction > *')).toBe(0)
  })

  it('leaves out the empty line and keeps the color of the other one', () => {
    chart.render([
      { label: 'paix', items: [] },
      { label: 'europa', items }
    ])
    expect(texts('labels')).toEqual(['europa'])
    expect(element.querySelector('g.labels > text')?.getAttribute('fill')).toBe(schemeCategory10[1])

    hover()
    expect(tooltip?.item.items.map(({ label }) => label)).toEqual(['europa'])
    expect(tooltip?.item.colors).toEqual([schemeCategory10[1]])
  })
})
