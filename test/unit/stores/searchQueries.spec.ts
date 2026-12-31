import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { serializeFilters } from '@/logic/filters'
import { mergeFilters } from '@/logic/searchQueriesComparison'
import { getLatestSerializedSearchQuery, setLatestSerializedSearchQuery } from '@/logic/storage'
import type { Filter } from '@/models'
import { SearchQueryHistoryLimit, useSearchQueriesStore } from '@/stores/searchQueries'

describe('useSearchQueriesStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useRealTimers()
  })

  it('starts empty', () => {
    const store = useSearchQueriesStore()
    expect(store.entries).toEqual([])
    expect(store.all).toEqual([])
  })

  it('records a hash with timestamp and optional summary', () => {
    const store = useSearchQueriesStore()

    store.recordHash('abc', 'first query')

    expect(store.entries).toHaveLength(1)
    expect(store.entries[0].hash).toBe('abc')
    expect(store.entries[0].summary).toBe('first query')
    expect(typeof store.entries[0].timestamp).toBe('number')
  })

  it('ignores empty or whitespace hashes', () => {
    const store = useSearchQueriesStore()

    store.recordHash('   ')
    store.recordHash('')

    expect(store.entries).toHaveLength(0)
  })

  it('deduplicates by hash, updates timestamp, and moves item to top', () => {
    const store = useSearchQueriesStore()

    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'))
    store.recordHash('h1', 'one')

    vi.setSystemTime(new Date('2026-01-01T00:00:01.000Z'))
    store.recordHash('h2', 'two')

    vi.setSystemTime(new Date('2026-01-01T00:00:02.000Z'))
    store.recordHash('h1', 'one-updated')

    expect(store.entries).toHaveLength(2)
    expect(store.entries[0].hash).toBe('h1')
    expect(store.entries[0].summary).toBe('one-updated')
    expect(store.entries[0].timestamp).toBe(new Date('2026-01-01T00:00:02.000Z').getTime())
  })

  it('enforces SearchQueryHistoryLimit', () => {
    const store = useSearchQueriesStore()

    for (let i = 0; i < SearchQueryHistoryLimit + 3; i++) {
      store.recordHash(`h-${i}`)
    }

    expect(store.entries).toHaveLength(SearchQueryHistoryLimit)
    // newest stays first, oldest trimmed
    expect(store.entries[0].hash).toBe(`h-${SearchQueryHistoryLimit + 2}`)
  })

  it('finds entries by hash via getter', () => {
    const store = useSearchQueriesStore()
    store.recordHash('find-me', 'summary')

    expect(store.byHash('find-me')?.summary).toBe('summary')
    expect(store.byHash('missing')).toBeUndefined()
  })

  it('removes a hash', () => {
    const store = useSearchQueriesStore()
    store.recordHash('a')
    store.recordHash('b')

    store.removeHash('a')

    expect(store.entries.map(e => e.hash)).toEqual(['b'])
  })

  it('clears all entries', () => {
    const store = useSearchQueriesStore()
    store.recordHash('a')
    store.recordHash('b')

    store.clear()

    expect(store.entries).toEqual([])
  })
})

describe('useSearchQueriesStore: visited routes and latest comparison', () => {
  const word = (q: string): Filter[] => [{ type: 'string', q, context: 'include' }]
  const A = serializeFilters(word('cattenom'))
  const B = serializeFilters(word('metz'))
  const other = serializeFilters(word('vins'))

  const search = (sq?: string) => ({ name: 'search', query: { sq } })
  const compare = (query: Record<string, string>) => ({ name: 'compare', query })

  beforeEach(() => {
    setActivePinia(createPinia())
    const items = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value)
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('remembers a search opened from a link', () => {
    const store = useSearchQueriesStore()
    setLatestSerializedSearchQuery(other)
    store.recordVisitedRoute(search(A))
    expect(getLatestSerializedSearchQuery()).toBe(A)
  })

  it('keeps the latest query on a page without a query', () => {
    const store = useSearchQueriesStore()
    setLatestSerializedSearchQuery(A)
    store.recordVisitedRoute({ name: 'faq', query: {} })
    expect(getLatestSerializedSearchQuery()).toBe(A)
  })

  it.each([
    ['left', { left: B, right: other }],
    ['right', { left: A, right: B }]
  ])('follows the changed panel, without a new entry in the list: %s', (_, query) => {
    const store = useSearchQueriesStore()
    store.recordHash(A, 'first query')
    store.recordVisitedRoute(compare(query), compare({ left: A, right: other }))
    expect(getLatestSerializedSearchQuery()).toBe(B)
    expect(store.entries.map(entry => entry.hash)).toEqual([A])
  })

  it('keeps the latest query when a panel is cleared', () => {
    const store = useSearchQueriesStore()
    setLatestSerializedSearchQuery(A)
    store.recordVisitedRoute(
      compare({ left: '', right: other }),
      compare({ left: A, right: other })
    )
    expect(getLatestSerializedSearchQuery()).toBe(A)
    expect(store.entries).toEqual([])
  })

  it('stores a collection as a query', () => {
    const store = useSearchQueriesStore()
    const collection = serializeFilters([{ type: 'collection', q: 'abc' }])
    store.recordVisitedRoute(compare({ left: A, right: 'c:abc' }), compare({ left: A }))
    expect(getLatestSerializedSearchQuery()).toBe(collection)
  })

  it('does not replace the latest query when a comparison is opened from a link', () => {
    const store = useSearchQueriesStore()
    setLatestSerializedSearchQuery(other)
    store.recordVisitedRoute(compare({ left: A, right: B }))
    expect(getLatestSerializedSearchQuery()).toBe(other)
    expect(store.entries).toEqual([])
  })

  it('leads back to the comparison from A, B, the common results or the unchanged query', () => {
    const store = useSearchQueriesStore()
    const query = { left: A, right: B, mode: 'compare' }
    const common = serializeFilters(mergeFilters([word('cattenom'), word('metz')]))
    setLatestSerializedSearchQuery(other)
    store.recordVisitedRoute(compare(query))
    for (const sq of [A, B, common, other]) expect(store.compareRouteQuery(sq)).toEqual(query)
  })

  it('starts a new comparison with a new query', () => {
    const store = useSearchQueriesStore()
    store.recordVisitedRoute(compare({ left: A, right: B }))
    expect(store.compareRouteQuery(other)).toEqual({ left: other })
  })

  it('ignores an empty comparison', () => {
    const store = useSearchQueriesStore()
    store.recordVisitedRoute(compare({}))
    expect(store.compareRouteQuery('')).toEqual({ left: '' })
  })
})
