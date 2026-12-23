import { describe, expect, it } from 'vitest'
import { lexicalOverlapBarToRange } from './facets'

describe('lexicalOverlapBarToRange', () => {
  it.each([
    ['covers both points of a two-point bar', [98, 99], ['98', '99.999']],
    ['covers fractions in a one-point bar', [42, 42], ['42', '42.999']],
    ['selects exactly 100 for the last bar', [100, 100], ['100', '100']],
    ['caps a wider last bar at 100', [99, 100], ['99', '100']],
    ['accepts the string values of a filter', ['0', '1'], ['0', '1.999']]
  ] as [string, [number, number], [string, string]][])('%s', (_, bar, range) => {
    expect(lexicalOverlapBarToRange(bar)).toEqual(range)
  })
})
