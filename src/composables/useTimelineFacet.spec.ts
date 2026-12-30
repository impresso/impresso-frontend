import { describe, expect, it, vi } from 'vitest'
import type { FacetType, Filter } from '@/models'
import { useTimelineFacet } from './useTimelineFacet'
import { facetToTimelineValues } from '@/logic/facets'

const find = vi.hoisted(() => vi.fn())
vi.mock('@/services', () => ({ getSearchFacetsService: () => ({ find }) }))

const load = async (
  searchIndex: string,
  facetType: FacetType,
  filters: Filter[],
  limit: number
) => {
  const { facet, fetchTimelineFacet } = useTimelineFacet()
  await fetchTimelineFacet({ searchIndex, facetType, filters, limit })
  return facet.value!
}

describe('useTimelineFacet', () => {
  it('keeps the current filters and converts annual date buckets into ordered counts', async () => {
    const filters = [{ type: 'string' as const, q: 'grippe' }]
    find.mockResolvedValueOnce({
      data: [
        {
          type: 'daterange',
          buckets: [
            { value: '1918-01-01T00:00:00Z', count: 1055 },
            { value: '1700-01-01T00:00:00Z', count: 0 },
            { value: '1917-01-01T00:00:00Z', count: 42 }
          ]
        }
      ]
    })
    const facet = await load('tr_passages', 'year', filters, 500)
    expect(find).toHaveBeenCalledWith({ query: { facets: ['daterange'], filters, limit: 500 } })
    expect(facetToTimelineValues(facet).map(v => [v.t, v.w])).toEqual([
      [1917, 42],
      [1918, 1055]
    ])
  })

  it('treats an all-zero range as an empty timeline', async () => {
    find.mockResolvedValueOnce({
      data: [{ type: 'daterange', buckets: [{ value: '1918-01-01T00:00:00Z', count: 0 }] }]
    })
    expect((await load('tr_passages', 'year', [], 400)).buckets).toEqual([])
  })

  it('retains the year facet and reference values for ordinary searches', async () => {
    find.mockResolvedValueOnce({
      data: [
        { type: 'year', buckets: [{ value: 1918, count: 4, item: { y: 1918, refs: { c: 8 } } }] }
      ]
    })
    const facet = await load('search', 'year', [], 400)
    expect(find).toHaveBeenLastCalledWith({ query: { facets: ['year'], filters: [], limit: 400 } })
    expect(facetToTimelineValues(facet)[0]).toMatchObject({ t: 1918, w: 4, p: 0.5 })
  })

  it('ignores the response of an outdated request', async () => {
    let resolveFirst!: (value: unknown) => void
    find.mockReturnValueOnce(new Promise(resolve => (resolveFirst = resolve)))
    find.mockResolvedValueOnce({ data: [{ type: 'year', buckets: [{ value: 1918, count: 2 }] }] })
    const { facet, status, fetchTimelineFacet } = useTimelineFacet()
    const query = { searchIndex: 'search', facetType: 'year' as const, filters: [], limit: 400 }
    const first = fetchTimelineFacet(query)
    await fetchTimelineFacet(query)
    resolveFirst({ data: [{ type: 'year', buckets: [{ value: 1900, count: 9 }] }] })
    await first
    expect(status.value).toBe('success')
    expect(facetToTimelineValues(facet.value!).map(v => v.t)).toEqual([1918])
  })

  it('reports an error and clears the previous facet', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { facet, status, error, fetchTimelineFacet } = useTimelineFacet()
    const query = { searchIndex: 'search', facetType: 'year' as const, filters: [], limit: 400 }
    find.mockResolvedValueOnce({ data: [] })
    await fetchTimelineFacet(query)
    expect(facet.value).not.toBeNull()
    find.mockRejectedValueOnce(new Error('unavailable'))
    await fetchTimelineFacet(query)
    expect(status.value).toBe('error')
    expect(error.value?.message).toBe('unavailable')
    expect(facet.value).toBeNull()
    log.mockRestore()
  })
})
