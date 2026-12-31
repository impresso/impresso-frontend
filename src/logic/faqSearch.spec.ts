import { describe, expect, it } from 'vitest'
import { faqContent } from '../../.storybook/mockData/faq'
import { buildFaqIndex, htmlToText, searchFaq, stem } from './faqSearch'
import { buildFaqSections } from './faqStructure'

const index = buildFaqIndex(buildFaqSections(faqContent, 'More questions'))
const find = (query: string) => searchFaq(index, query).map(({ label }) => label)

describe('searchFaq', () => {
  it.each([
    ['cite', 'Quoting and citing sources'],
    ['cite a newspaper article', 'Quoting and citing sources'],
    ['How do I cite a newspaper article?', 'Quoting and citing sources'],
    ['why are two passages grouped together', 'Detecting text reuse'],
    ['grouped passages', 'Detecting text reuse'],
    ['text reuse detection', 'Detecting text reuse'],
    ['clusters', 'Exploring clusters'],
    ['ERROR id', 'Error IDs']
  ])('finds the answer for "%s" first', (query, label) => {
    expect(find(query)[0]).toBe(label)
  })

  it('finds a word that is still being typed', () => {
    expect(find('embedd')).toContain('Word embeddings and similar words')
  })

  it('finds a name from its first two letters', () => {
    const dhIndex = buildFaqIndex([
      {
        id: 'section-tools',
        title: 'Tools',
        groups: [
          {
            links: [],
            entries: [
              {
                id: 'dhlab',
                title: 'What is DHLab?',
                label: 'DHLab',
                summary: 'A workspace for digital humanities.',
                description: '',
                related: [],
                aliases: []
              }
            ]
          }
        ]
      }
    ])
    expect(searchFaq(dhIndex, 'DH').map(({ label }) => label)).toEqual(['DHLab'])
  })

  it('finds nothing for unknown words or an empty query', () => {
    expect(find('xylophone')).toEqual([])
    expect(find(' ?! ')).toEqual([])
  })

  it('marks the matches in the excerpt', () => {
    const { excerpt } = searchFaq(index, 'Marie Curie')[0]
    expect(excerpt.filter((_, i) => i % 2)).toEqual(expect.arrayContaining(['Marie', 'Curie']))
  })
})

describe('stem', () => {
  it('reduces the forms of a word to the same stem', () => {
    expect(new Set(['cite', 'cites', 'cited', 'citing', 'citation'].map(stem)).size).toBe(1)
    expect(stem('map')).toBe(stem('mapping'))
  })
})

describe('htmlToText', () => {
  it('separates blocks and does not run markup', () => {
    expect(htmlToText('<p>One</p><ul><li>two &amp; three</li><li>four</li></ul>')).toBe(
      'One two & three four'
    )
  })
})
