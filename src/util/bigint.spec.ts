import { describe, expect, it } from 'vitest'
import { base64BytesToBigInt, bitmapToBitPositions } from '@/util/bigint'

describe('bitmapToBitPositions', () => {
  it('returns no positions for an empty bitmap', () => {
    expect(bitmapToBitPositions(0n)).toEqual([])
  })

  it('returns set positions from least to most significant, including high bits', () => {
    expect(bitmapToBitPositions((1n << 80n) | (1n << 63n) | 0b1010n)).toEqual([1, 3, 63, 80])
  })

  it('accepts a decoded base64 bitmap', () => {
    expect(bitmapToBitPositions(base64BytesToBigInt('Cg=='))).toEqual([1, 3])
  })

  it('rejects negative values', () => {
    expect(() => bitmapToBitPositions(-1n)).toThrow(RangeError)
  })
})
