import { protobuf } from 'impresso-jscommons'
import { describe, expect, it } from 'vitest'
import homepage from './homepage.json'

const examples = homepage.recipes.flatMap(({ caption, query }) => {
  const sq = query && new URL(query, 'https://example.org').searchParams.get('sq')
  if (!sq) return []
  return [{ caption, filters: protobuf.searchQuery.deserialize(sq).filters ?? [] }]
})

describe('example searches on the home page', () => {
  it.each(examples)('"$caption" has filters and uses no outdated topic', ({ filters }) => {
    expect(filters.length).toBeGreaterThan(0)
    const topics = filters.filter(({ type }) => String(type) === 'topic').flatMap(({ q }) => q)
    // update this version, and the examples, when the topic models change
    topics.forEach(id => expect(id).toMatch(/^tm-[a-z]{2}-all-v3\.0_tp\d+_[a-z]{2}$/))
  })

  it('shows how a topic separates two meanings of a word', () => {
    const { filters } = examples.find(({ caption }) => caption.startsWith('Golf'))!
    expect(filters.map(({ type, q }) => [type, q])).toEqual([
      ['hasTextContents', undefined],
      ['string', 'golf'],
      ['topic', 'tm-fr-all-v3.0_tp14_fr'] // General sports results
    ])
  })

  it('combines zodiac signs with a topic to find horoscopes', () => {
    const { filters } = examples.find(({ caption }) => caption === 'Search for horoscopes')!
    expect(filters.map(({ type, q }) => [type, q])).toEqual([
      ['hasTextContents', undefined],
      ['string', 'sagittaire'],
      ['string', 'capricorne'],
      ['string', 'verseau'],
      ['topic', 'tm-fr-all-v3.0_tp29_fr'] // Domestic romance fiction
    ])
  })

  it('describes horoscopes for a semantic search', () => {
    const { filters } = examples.find(({ caption }) => caption.startsWith('Describe'))!
    expect(filters.map(({ type }) => type)).toEqual(['hasTextContents', 'embedding'])
    // Made with "daily horoscope with advice on love, health and work for each zodiac sign".
    // Create it again when the embedding model changes: 768 numbers of 4 bytes each.
    const [model, vector] = [filters[1].q].flat()[0]!.split(':')
    expect(model).toBe('gte-768')
    expect(atob(vector)).toHaveLength(768 * 4)
    expect(JSON.stringify(filters[1])).toContain('daily horoscope') // shown in the filter
  })

  it('starts an image search from a similar image', () => {
    const { query } = homepage.recipes.find(({ caption }) => caption.includes('look alike'))!
    const { pathname, searchParams } = new URL(query!, 'https://example.org')
    expect(pathname).toBe('/app/search/images')
    expect(searchParams.get('similarTo')).toBe('grandechonord-1897-01-25-a-i0079')
    // without it, the page adds the filters of the last search
    expect(searchParams.get('sq')).toBe('')
  })
})
