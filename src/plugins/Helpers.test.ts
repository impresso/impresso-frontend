import { describe, expect, it } from 'vitest'
import Helpers from './Helpers'

describe('timeline.addEmptyYearsWithRange', () => {
  const values = [
    { t: 1901, w: 3 },
    { t: 1903, w: 5 }
  ]

  it('adds zeros up to both ends of the range', () => {
    expect(Helpers.timeline.addEmptyYearsWithRange(values, [1900, 1905])).toEqual([
      { t: 1900, w: 0 },
      { t: 1901, w: 3 },
      { t: 1902, w: 0 },
      { t: 1903, w: 5 },
      { t: 1904, w: 0 },
      { t: 1905, w: 0 }
    ])
  })

  it('does not change the values that it gets', () => {
    Helpers.timeline.addEmptyYearsWithRange(values, [1900, 1905])
    expect(values).toHaveLength(2)
  })

  it('returns the values as they are without a valid range', () => {
    expect(Helpers.timeline.addEmptyYearsWithRange(values, undefined)).toEqual(values)
    expect(
      Helpers.timeline.addEmptyYearsWithRange(values, [undefined, undefined] as never)
    ).toEqual(values)
  })
})
