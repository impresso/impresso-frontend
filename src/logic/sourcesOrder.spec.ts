import { describe, expect, it } from 'vitest'
import { SourcesOrders, sortSources, toSourcesOrder } from './sourcesOrder'

const source = (label: string, first: number, last: number, value: number) => ({
  label,
  value,
  dateRange: [new Date(first, 0, 1), new Date(last, 11, 31)] as [Date, Date]
})
const sources = [
  source('Zeitung', 1850, 1900, 5),
  source('Échos', 1850, 1990, 20),
  source('Feuille', 1800, 1950, 10)
]

describe('sortSources', () => {
  it.each([
    ['firstDate', ['Feuille', 'Échos', 'Zeitung']],
    ['-firstDate', ['Échos', 'Zeitung', 'Feuille']],
    ['lastDate', ['Zeitung', 'Feuille', 'Échos']],
    ['-lastDate', ['Échos', 'Feuille', 'Zeitung']],
    ['title', ['Échos', 'Feuille', 'Zeitung']],
    ['-title', ['Zeitung', 'Feuille', 'Échos']],
    ['-contentItems', ['Échos', 'Feuille', 'Zeitung']]
  ] as const)('sorts by %s', (order, labels) => {
    expect(sortSources(sources, order).map(({ label }) => label)).toEqual(labels)
  })

  it('does not change the original list', () => {
    const original = [...sources]
    sortSources(sources, 'title')
    expect(sources).toEqual(original)
  })
})

describe('toSourcesOrder', () => {
  it('accepts every order', () => {
    expect(SourcesOrders.map(toSourcesOrder)).toEqual([...SourcesOrders])
  })

  it.each([undefined, 'unknown', ['title']])('falls back to the first date for %s', value => {
    expect(toSourcesOrder(value)).toBe('firstDate')
  })
})
