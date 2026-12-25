import { protobuf } from 'impresso-jscommons'
import { describe, expect, it } from 'vitest'
import homepage from './homepage.json'

const examples = homepage.recipes.flatMap(({ caption, query }) => {
  if (!query) return []
  const sq = new URL(query, 'https://example.org').searchParams.get('sq') ?? ''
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
})
