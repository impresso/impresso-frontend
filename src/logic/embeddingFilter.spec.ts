import { describe, expect, it } from 'vitest'
import { describeEmbeddingFilter, toContentItemLabel } from './embeddingFilter'

const q = ['gte-768:DHiRveAPTD1n']

describe('describeEmbeddingFilter', () => {
  it('finds the content item the filter was created from', () => {
    const label = toContentItemLabel('JDG-1947-11-25-a-i0001')
    expect(describeEmbeddingFilter({ label, q })).toEqual({
      contentItemId: 'JDG-1947-11-25-a-i0001',
      text: undefined,
      vector: q[0],
      model: 'gte',
      dimensions: 768
    })
  })

  it('returns the text the filter was created from', () => {
    const description = describeEmbeddingFilter({ label: 'railway strikes', q })
    expect(description.text).toBe('railway strikes')
    expect(description.contentItemId).toBeUndefined()
  })

  it.each([undefined, '', '  ', 'content-item/'])('has no origin for the label %j', label => {
    const description = describeEmbeddingFilter({ label, q })
    expect(description.text).toBeUndefined()
    expect(description.contentItemId).toBeUndefined()
    expect(description.vector).toBe(q[0])
  })

  it('accepts a single string and a vector without a model', () => {
    expect(describeEmbeddingFilter({ q: 'openclip-768:AAAA' }).model).toBe('openclip')
    const description = describeEmbeddingFilter({ q: 'AAAA' })
    expect(description.model).toBeUndefined()
    expect(description.dimensions).toBeUndefined()
  })
})
