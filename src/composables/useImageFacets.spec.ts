import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Filter } from '@/models'
import { serializeFilters } from '@/logic/filters'
import { useImageFacets } from './useImageFacets'

const find = vi.hoisted(() => vi.fn())
vi.mock('@/services', () => ({ searchFacetsImages: { find } }))

const filters = [{ type: 'title', q: 'velo' }] as Filter[]
const yearFacet = (value: number) => ({
  data: [{ type: 'year', numBuckets: 1, buckets: [{ value, count: 3, item: { y: value } }] }]
})
const isYearRequest = ({ query }) => query.facets.includes('year')

describe('useImageFacets', () => {
  beforeEach(() => {
    find.mockReset()
  })

  it('starts with empty facets', () => {
    const { facets, status } = useImageFacets()
    expect(status.value).toBe('idle')
    expect(facets.value.map(({ type }) => type)).toContain('year')
    expect(facets.value.every(({ buckets }) => buckets.length === 0)).toBe(true)
  })

  it('asks for all years, and keeps the default limit for the other facets', async () => {
    find.mockImplementation(async params =>
      isYearRequest(params)
        ? yearFacet(1850)
        : { data: [{ type: 'imageTechnique', numBuckets: 0, buckets: [] }] }
    )
    const { facets, status, fetchImageFacets } = useImageFacets()
    await fetchImageFacets(filters)

    const queries = find.mock.calls.map(([{ query }]) => query)
    expect(queries).toHaveLength(2)
    expect(queries[0]).toEqual({
      facets: ['year'],
      filters: serializeFilters(filters),
      limit: 400
    })
    expect(queries[1].facets).toContain('mediaSource')
    expect(queries[1].facets).not.toContain('year')
    expect(queries[1]).not.toHaveProperty('limit')
    expect(status.value).toBe('success')
    expect(facets.value.map(({ type }) => type)).toEqual(['year', 'imageTechnique'])
  })

  it('ignores the response of an outdated request', async () => {
    let resolveFirst!: (value: unknown) => void
    find.mockReturnValueOnce(new Promise(resolve => (resolveFirst = resolve)))
    find.mockResolvedValueOnce({ data: [] })
    find.mockResolvedValueOnce(yearFacet(1918))
    find.mockResolvedValueOnce({ data: [] })
    const { facets, fetchImageFacets } = useImageFacets()
    const first = fetchImageFacets([])
    await fetchImageFacets(filters)
    resolveFirst(yearFacet(1900))
    await first
    expect(facets.value[0].buckets.map(({ value }) => value)).toEqual(['1918'])
  })

  it('reports an error and keeps the previous facets', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    find.mockImplementation(async params =>
      isYearRequest(params) ? yearFacet(1918) : { data: [] }
    )
    const { facets, status, error, fetchImageFacets } = useImageFacets()
    await fetchImageFacets([])
    find.mockRejectedValue(new Error('unavailable'))
    await fetchImageFacets(filters)
    expect(status.value).toBe('error')
    expect(error.value?.message).toBe('unavailable')
    expect(facets.value).toHaveLength(1)
  })
})
