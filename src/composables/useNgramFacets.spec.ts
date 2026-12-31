import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Filter } from '@/models'
import { useNgramFacets } from './useNgramFacets'

const { find, get } = vi.hoisted(() => ({ find: vi.fn(), get: vi.fn() }))
vi.mock('@/services', () => ({ searchFacets: { find, get } }))

const filters = [{ type: 'string', op: 'OR', q: ['europa'] }] as Filter[]

/** Like the API: the largest years come first, up to the limit. */
const yearFacets = (years: number, limit: number) => {
  const buckets = Array.from({ length: years }, (_, i) => ({ value: 1750 + i, count: i + 1 }))
    .reverse()
    .slice(0, limit)
  return {
    data: [
      // Some items are outside the date range, so this facet has a smaller sum.
      { type: 'daterange', numBuckets: 1, buckets: [{ value: '1900-01-01T00:00:00Z', count: 1 }] },
      { type: 'year', numBuckets: years, buckets }
    ]
  }
}
const languages = {
  data: [{ type: 'language', numBuckets: 1, buckets: [{ value: 'fr', count: 2 }] }]
}
const respondWithYears = (years: number) =>
  find.mockImplementation(async ({ query }) =>
    query.facets.includes('year') ? yearFacets(years, query.limit) : languages
  )

describe('useNgramFacets', () => {
  beforeEach(() => {
    find.mockReset()
    get.mockReset()
  })

  it('starts with empty facets and no content items', () => {
    const { facets, status, contentItemsCount } = useNgramFacets()
    expect(status.value).toBe('idle')
    expect(facets.value.map(({ type }) => type)).toContain('year')
    expect(contentItemsCount.value).toBe(0)
  })

  it('counts the content items of all years, not only of the 25 largest', async () => {
    respondWithYears(244)
    const { facets, status, contentItemsCount, fetchNgramFacets } = useNgramFacets()
    await fetchNgramFacets(filters)
    expect(status.value).toBe('success')
    expect(facets.value.find(({ type }) => type === 'year')?.buckets).toHaveLength(244)
    expect(contentItemsCount.value).toBe((244 * 245) / 2)
  })

  it('asks for the years separately and keeps the limit of the other facets', async () => {
    respondWithYears(1)
    await useNgramFacets().fetchNgramFacets(filters)
    const [years, others] = find.mock.calls.map(([{ query }]) => query)
    expect(find).toHaveBeenCalledTimes(2)
    expect(years).toMatchObject({ facets: ['daterange', 'year'], limit: 400 })
    expect(years.filters).toMatchObject(filters)
    expect(others.limit).toBe(25)
    expect(others.facets).toContain('mediaSource')
    expect(others.facets).not.toContain('year')
    expect(others.facets).not.toContain('daterange')
    expect(others.facets).not.toContain('collection')
    expect(get).not.toHaveBeenCalled()
  })

  it('adds the collections of a signed-in user', async () => {
    respondWithYears(1)
    get.mockResolvedValue({ type: 'collection', numBuckets: 0, buckets: [] })
    const { facets, fetchNgramFacets } = useNgramFacets()
    await fetchNgramFacets(filters, true)
    expect(get).toHaveBeenCalledWith('collection', expect.anything())
    expect(facets.value.map(({ type }) => type)).toEqual([
      'daterange',
      'year',
      'language',
      'collection'
    ])
  })

  it('ignores the response of an outdated request', async () => {
    let resolveFirst!: (value: unknown) => void
    find.mockReturnValueOnce(new Promise(resolve => (resolveFirst = resolve)))
    find.mockResolvedValueOnce(languages)
    const { contentItemsCount, fetchNgramFacets } = useNgramFacets()
    const first = fetchNgramFacets([])
    respondWithYears(2)
    await fetchNgramFacets(filters)
    resolveFirst(yearFacets(100, 400))
    await first
    expect(contentItemsCount.value).toBe(3)
  })

  it('reports an error and keeps the previous facets', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    respondWithYears(2)
    const { status, error, contentItemsCount, fetchNgramFacets } = useNgramFacets()
    await fetchNgramFacets(filters)
    find.mockRejectedValue(new Error('unavailable'))
    await fetchNgramFacets([])
    expect(status.value).toBe('error')
    expect(error.value?.message).toBe('unavailable')
    expect(contentItemsCount.value).toBe(3)
  })
})
