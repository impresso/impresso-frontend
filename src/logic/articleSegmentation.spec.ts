import { describe, expect, it } from 'vitest'
import { getArticleSegmentation } from './articleSegmentation'

const olr = (value: string) => [{ id: 'olr', label: 'olr', value }]

describe('getArticleSegmentation', () => {
  it.each([
    ['available', olr('y')],
    ['notAvailable', olr('n')],
    ['unknown', olr('')],
    ['unknown', []]
  ])('is %s for the properties %j', (expected, properties) => {
    expect(getArticleSegmentation({ type: 'newspaper', properties })).toBe(expected)
  })

  it('is undefined for radio, and as long as the properties are not loaded', () => {
    expect(getArticleSegmentation({ type: 'radio_broadcast', properties: olr('n') })).toBe(
      undefined
    )
    expect(getArticleSegmentation({ type: 'newspaper', properties: undefined })).toBe(undefined)
    expect(getArticleSegmentation(undefined)).toBe(undefined)
  })
})
