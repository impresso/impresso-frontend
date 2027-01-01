import { describe, expect, it } from 'vitest'
import messages from './messages'

const languages: Record<string, string> = messages.en.buckets.language

// All codes in the language facet of the search index (December 2026)
const indexedCodes =
  'fr en de no_lg lb it es la pt cy nl hu br pl eo tl hr sv fi el tr bs da cs ro vi id sk sw et ms nb'

describe('language names', () => {
  it.each([
    ['sv', 'Swedish'],
    ['sw', 'Swahili'],
    ['eo', 'Esperanto'],
    ['bs', 'Bosnian'],
    ['vi', 'Vietnamese'],
    ['id', 'Indonesian'],
    ['sk', 'Slovak'],
    ['ms', 'Malay'],
    ['nb', 'Norwegian Bokmål']
  ])('names %s %s', (code, name) => {
    expect(languages[code]).toBe(name)
  })

  it('has a name for every language in the search index', () => {
    expect(indexedCodes.split(' ').filter(code => !languages[code])).toEqual([])
  })

  it('uses each name for one language code only', () => {
    const names = Object.values(languages).filter(name => name !== 'Undefined language')
    expect(new Set(names).size).toBe(names.length)
  })
})

describe('image filter names', () => {
  // The cards, the filters and the search summary use the same names (#2262)
  it.each([
    ['imageVisualContent', 'Image detection', 'image detections'],
    ['imageTechnique', 'Technique', 'techniques'],
    ['imageCommunicationGoal', 'Purpose', 'purposes'],
    ['imageContentType', 'Visual category', 'visual categories']
  ] as const)('names %s %s', (type, name, plural) => {
    const label = messages.en.label[type]
    expect(label.title.split(' | ')[0]).toBe(name)
    expect(label.filterTitle).toBe(name.toLowerCase())
    expect(label.selected).toContain(plural)
    expect(label.description).toContain(plural)
  })
})
