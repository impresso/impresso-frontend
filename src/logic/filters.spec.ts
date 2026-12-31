import { protobuf } from 'impresso-jscommons'
import { describe, expect, it } from 'vitest'
import SearchQuery from '@/models/SearchQuery'
import { deserializeFilters, serializeFilters, SupportedFiltersByContext } from './filters'

// From a link of 2025: Le Phare de Nyon or Le Phare du Léman.
const olderLink = 'Cg4QAhgJKgNQRE4qA1BETA=='

describe('older links with a newspaper filter', () => {
  it('really contain the deprecated type', () => {
    expect(protobuf.searchQuery.deserialize(olderLink).filters).toMatchObject([
      { type: 'newspaper', q: ['PDN', 'PDL'] }
    ])
  })

  it.each([
    ['deserializeFilters', () => deserializeFilters(olderLink)],
    ['SearchQuery', () => SearchQuery.deserialize(olderLink).getFilters()]
  ])('are read as a media source filter by %s', (_, read) => {
    const filters = read()
    expect(filters).toMatchObject([{ type: 'mediaSource', q: ['PDN', 'PDL'] }])
    for (const context of ['search', 'images', 'textReusePassages', 'ngrams'] as const) {
      expect(SupportedFiltersByContext[context]).toContain(filters[0].type)
    }
  })

  it('keep the other properties and filters', () => {
    const sq = serializeFilters([
      { type: 'newspaper', q: ['GDL'], context: 'exclude' },
      { type: 'language', q: ['fr'] }
    ] as never)
    expect(deserializeFilters(sq)).toMatchObject([
      { type: 'mediaSource', q: 'GDL', context: 'exclude' },
      { type: 'language', q: 'fr' }
    ])
  })
})

describe('deserializeFilters', () => {
  it('returns the default filters without a link', () => {
    expect(deserializeFilters(undefined, [{ type: 'isFront' }])).toEqual([{ type: 'isFront' }])
    expect(SearchQuery.deserialize().getFilters()).toEqual([])
  })
})
