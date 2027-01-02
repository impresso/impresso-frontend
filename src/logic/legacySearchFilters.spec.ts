import { afterEach, describe, expect, it, vi } from 'vitest'
import { deserializeFilters, serializeFilters } from './filters'
import { migrateLegacySearchFilters } from './legacySearchFilters'

const titanic = JSON.stringify([{ type: 'string', q: ['titanic'] }])

afterEach(() => vi.restoreAllMocks())

describe('migrateLegacySearchFilters', () => {
  it('converts f to sq and keeps the other parameters', () => {
    const query = migrateLegacySearchFilters({ f: titanic, p: '2', orderBy: 'date' })
    expect(query).toEqual({
      sq: serializeFilters([{ type: 'string', q: ['titanic'] }]),
      p: '2',
      orderBy: 'date'
    })
    expect(deserializeFilters(query!.sq as string)).toMatchObject([
      { type: 'string', q: 'titanic' }
    ])
  })

  it('keeps all filters with their properties', () => {
    const f = JSON.stringify([
      { type: 'newspaper', q: ['GDL', 'JDG'], context: 'exclude' },
      { type: 'language', q: ['fr'] }
    ])
    expect(deserializeFilters(migrateLegacySearchFilters({ f })!.sq as string)).toMatchObject([
      { type: 'mediaSource', q: ['GDL', 'JDG'], context: 'exclude' },
      { type: 'language', q: 'fr' }
    ])
  })

  it('prefers f to sq and uses the first of several f', () => {
    const sq = serializeFilters([{ type: 'string', q: ['titanic'] }])
    expect(migrateLegacySearchFilters({ f: [titanic, '[]'], sq: 'other' })).toEqual({ sq })
  })

  it('converts an empty list to an empty search', () => {
    expect(migrateLegacySearchFilters({ f: '[]' })).toEqual({ sq: '' })
  })

  it.each([{}, { sq: 'abc' }, { f: null }, { f: [] }])('has nothing to do for %j', query => {
    expect(migrateLegacySearchFilters(query)).toBeUndefined()
  })

  it.each(['', '[{', '{}', 'null', '1', '[null]', '[{"type":"unknown"}]'])(
    'ignores the invalid value %j with a warning',
    f => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      expect(migrateLegacySearchFilters({ f })).toBeUndefined()
      expect(warn).toHaveBeenCalledOnce()
    }
  )
})
