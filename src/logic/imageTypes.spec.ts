import { describe, expect, it } from 'vitest'
import { getImageTypeFields, getVisibleImageTypeFields, type FilterWithLabels } from './imageTypes'

const illustration = {
  imageTypes: {
    visualContentType: 'Other',
    communicationGoal: 'Decorative',
    technique: 'Non-photographic',
    visualContent: 'Image'
  },
  imageTypeValues: {
    visualContentType: 'other',
    communicationGoal: 'decorative',
    technique: 'not_photograph',
    visualContent: 'image'
  }
}
const lettering = {
  imageTypes: {
    visualContent: 'Possible non-image region',
    technique: 'Photographic',
    visualContentType: 'Scene with people'
  },
  imageTypeValues: {
    visualContent: 'not_image',
    technique: 'photograph',
    visualContentType: 'human_rep_scene'
  }
}
const visibleLabels = (
  image: Parameters<typeof getImageTypeFields>[0],
  filters?: FilterWithLabels[]
) => getVisibleImageTypeFields(getImageTypeFields(image), filters).map(({ label }) => label)

describe('image types', () => {
  it('lists the fields in a fixed order, with the original names', () => {
    expect(getImageTypeFields(illustration).map(({ key, value }) => [key, value])).toEqual([
      ['visualContent', 'image'],
      ['technique', 'not_photograph'],
      ['communicationGoal', 'decorative'],
      ['visualContentType', 'other']
    ])
  })

  it('leaves out the redundant "Image"', () => {
    expect(visibleLabels(illustration)).toEqual(['Non-photographic', 'Decorative', 'Other'])
  })

  it('leaves out missing fields', () => {
    expect(
      visibleLabels({ imageTypes: { visualContent: 'Image', technique: 'Photographic' } })
    ).toEqual(['Photographic'])
    expect(visibleLabels({})).toEqual([])
  })

  it('shows only the detection for a possible non-image region', () => {
    expect(visibleLabels(lettering)).toEqual(['Possible non-image region'])
  })

  it.each([
    ['the original name', { q: ['human_rep_scene'] }],
    ['a single value', { q: 'human_rep_scene' }],
    ['the label', { q: ['Scene with people'] }],
    [
      'a former label',
      { q: ['Human Representation - Scene'], items: [{ label: 'Scene with people' }] }
    ]
  ])('also shows a category that is filtered by %s', (_, filter) => {
    const filters = [{ type: 'imageContentType', ...filter }] as FilterWithLabels[]
    expect(visibleLabels(lettering, filters)).toEqual([
      'Possible non-image region',
      'Scene with people'
    ])
  })

  it('ignores excluded categories and filters of other fields', () => {
    const filters = [
      { type: 'imageContentType', q: ['human_rep_scene'], context: 'exclude' },
      { type: 'imageCommunicationGoal', q: ['photograph'] }
    ] as FilterWithLabels[]
    expect(visibleLabels(lettering, filters)).toEqual(['Possible non-image region'])
  })
})
