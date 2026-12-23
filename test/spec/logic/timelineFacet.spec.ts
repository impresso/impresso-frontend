import { describe, expect, it, vi } from 'vitest'
import { loadTimelineFacet } from '@/logic/timelineFacet'
import { facetToTimelineValues } from '@/logic/facets'

const find = vi.hoisted(() => vi.fn())
vi.mock('@/services', () => ({ getSearchFacetsService: () => ({ find }) }))

describe('passage publication years', () => {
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
    const facet = await loadTimelineFacet('tr_passages', 'year', filters, 500)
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
    expect((await loadTimelineFacet('tr_passages', 'year', [], 400)).buckets).toEqual([])
  })

  it('retains the year facet and reference values for ordinary searches', async () => {
    find.mockResolvedValueOnce({
      data: [
        { type: 'year', buckets: [{ value: 1918, count: 4, item: { y: 1918, refs: { c: 8 } } }] }
      ]
    })
    const facet = await loadTimelineFacet('search', 'year', [], 400)
    expect(find).toHaveBeenLastCalledWith({ query: { facets: ['year'], filters: [], limit: 400 } })
    expect(facetToTimelineValues(facet)[0]).toMatchObject({ t: 1918, w: 4, p: 0.5 })
  })
})
