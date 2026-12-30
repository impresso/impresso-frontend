import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { serializeFilters } from '@/logic/filters'
import { mergeFilters } from '@/logic/searchQueriesComparison'
import { getLatestSerializedSearchQuery, setLatestSerializedSearchQuery } from '@/logic/storage'
import { getCompareRouteQuery, getLatestComparison, recordVisitedRoute } from './latestComparison'
import type { Filter } from '@/models'

const word = (q: string): Filter[] => [{ type: 'string', q, context: 'include' }]
const A = serializeFilters(word('cattenom'))
const B = serializeFilters(word('metz'))
const other = serializeFilters(word('vins'))

const search = (sq?: string) => ({ name: 'search', query: { sq } })
const compare = (query: Record<string, string>) => ({ name: 'compare', query })

const createStorage = () => {
  const items = new Map<string, string>()
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value)
  }
}

describe('latest search query and comparison', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createStorage())
    vi.stubGlobal('sessionStorage', createStorage())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('remembers a search opened from a link', () => {
    setLatestSerializedSearchQuery(other)
    recordVisitedRoute(search(A))
    expect(getLatestSerializedSearchQuery()).toBe(A)
  })

  it('keeps the latest query on a page without a query', () => {
    setLatestSerializedSearchQuery(A)
    recordVisitedRoute({ name: 'faq', query: {} })
    expect(getLatestSerializedSearchQuery()).toBe(A)
  })

  it.each([
    ['left', { left: B, right: other }, B],
    ['right', { left: A, right: B }, B],
    ['a cleared panel', { left: '', right: other }, A]
  ])('follows the changed panel: %s', (_, query, expected) => {
    setLatestSerializedSearchQuery(A)
    recordVisitedRoute(compare(query), compare({ left: A, right: other }))
    expect(getLatestSerializedSearchQuery()).toBe(expected)
  })

  it('stores a collection as a query', () => {
    recordVisitedRoute(compare({ left: A, right: 'c:abc' }), compare({ left: A }))
    expect(getLatestSerializedSearchQuery()).toBe(
      serializeFilters([{ type: 'collection', q: 'abc' }])
    )
  })

  it('does not replace the latest query when a comparison is opened from a link', () => {
    setLatestSerializedSearchQuery(other)
    recordVisitedRoute(compare({ left: A, right: B }))
    expect(getLatestSerializedSearchQuery()).toBe(other)
  })

  it('leads back to the comparison from A, B, the common results or the unchanged query', () => {
    const query = { left: A, right: B, mode: 'compare' }
    const common = serializeFilters(mergeFilters([word('cattenom'), word('metz')]))
    setLatestSerializedSearchQuery(other)
    recordVisitedRoute(compare(query))
    for (const sq of [A, B, common, other]) expect(getCompareRouteQuery(sq)).toEqual(query)
  })

  it('starts a new comparison with a new query', () => {
    recordVisitedRoute(compare({ left: A, right: B }))
    expect(getCompareRouteQuery(other)).toEqual({ left: other })
  })

  it('ignores an empty comparison and broken storage', () => {
    recordVisitedRoute(compare({}))
    expect(getCompareRouteQuery('')).toEqual({ left: '' })
    sessionStorage.setItem('impressoLatestComparison', '{')
    expect(getLatestComparison()).toBeUndefined()
    expect(getCompareRouteQuery(A)).toEqual({ left: A })
  })
})
