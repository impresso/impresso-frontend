import { describe, expect, it } from 'vitest'
import { deserializeFilters, serializeFilters } from '@/logic/filters'
import type { Filter } from '@/models'
import FilterFactory from './FilterFactory'

const { create, filtersAreEqual } = FilterFactory

describe('filtersAreEqual', () => {
  it.each(['partner', 'mediaSource', 'newspaper', 'person', 'topic', 'collection', 'country'])(
    'recognises a %s filter from the URL and from the API',
    type => {
      const created = create({ type, q: ['1'], items: [{ id: '1' }] })
      const fromUrl = { type, q: '1', context: 'include' } as Filter
      const [fromApi] = deserializeFilters(serializeFilters([created]))

      expect(filtersAreEqual(created, fromUrl)).toBe(true)
      expect(filtersAreEqual(created, fromApi)).toBe(true)
    }
  )

  it.each<Partial<Filter>>([
    { type: 'person' },
    { q: ['1'] },
    { context: 'exclude' },
    { op: 'AND' },
    { precision: 'fuzzy' }
  ])('tells filters apart that differ in %o', difference => {
    const filter = { type: 'location', q: ['1', '2'] } as Filter

    expect(filtersAreEqual(filter, { ...filter, ...difference })).toBe(false)
  })
})
