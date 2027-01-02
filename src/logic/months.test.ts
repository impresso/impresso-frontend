import { describe, expect, it } from 'vitest'
import { buildExportDescription } from './exportDescription'
import { findMonths, toMonths } from './months'

describe('findMonths', () => {
  it.each([
    ['3', ['3']],
    ['03', ['3']],
    ['12', ['12']],
    ['March', ['3']],
    [' mar ', ['3']],
    ['mars', ['3']],
    ['März', ['3']],
    ['Marz', ['3']],
    ['août', ['8']],
    ['gennaio', ['1']],
    ['jui', ['6', '7']],
    ['0', []],
    ['13', []],
    ['1910', []],
    ['ma', []],
    ['March 1910', []],
    ['Marching', []],
    ['', []]
  ])('finds the months for "%s"', (text, expected) => {
    expect(findMonths(text)).toEqual(expected)
  })
})

describe('toMonths', () => {
  it.each([
    [
      ['12', '3', '3'],
      ['3', '12']
    ],
    ['3', ['3']],
    [['13', '', 'x'], []],
    [undefined, []]
  ])('returns the valid months of %j', (q, expected) => {
    expect(toMonths(q)).toEqual(expected)
  })
})

it('names the months in export descriptions', () => {
  expect(buildExportDescription({ filters: [{ type: 'month', q: ['3', '12'] }] })).toBe(
    'Search export - month: March or December'
  )
})
