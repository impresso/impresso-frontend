import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Filter } from '@/models'
import { buildNgramTrendsRequest } from '@/logic/ngramTrends'
import { useNgramTrends } from './useNgramTrends'

const create = vi.hoisted(() => vi.fn())
vi.mock('@/services', () => ({ ngramTrends: { create } }))

const french = { type: 'language', q: 'fr' } as Filter
const keyword = { type: 'string', q: 'Titanic' } as Filter
const first = buildNgramTrendsRequest(['ship'], [], '/first')
const second = buildNgramTrendsRequest(['ship'], [french, keyword], '/second')
const resultWith = (total: number) => ({
  trends: [{ ngram: 'ship', values: [total], total }],
  domainValues: ['1900'],
  totals: [1000],
  timeInterval: 'year'
})

describe('useNgramTrends', () => {
  beforeEach(() => {
    create.mockReset()
  })

  it('sends only the words and the supported filters', async () => {
    create.mockResolvedValue(resultWith(1))
    const { loaded, status, fetchNgramTrends } = useNgramTrends()
    await fetchNgramTrends(second)
    expect(create).toHaveBeenCalledExactlyOnceWith({
      ngrams: ['ship'],
      filters: [french, { type: 'hasTextContents' }]
    })
    expect(loaded.value).toEqual({ request: second, result: resultWith(1) })
    expect(status.value).toBe('success')
  })

  it('keeps the request of the shown result while a new one is loading', async () => {
    create.mockResolvedValueOnce(resultWith(1))
    const { loaded, status, fetchNgramTrends } = useNgramTrends()
    await fetchNgramTrends(first)

    let resolveSecond!: (value: unknown) => void
    create.mockReturnValueOnce(new Promise(resolve => (resolveSecond = resolve)))
    const pending = fetchNgramTrends(second)
    expect(status.value).toBe('loading')
    expect(loaded.value).toEqual({ request: first, result: resultWith(1) })

    resolveSecond(resultWith(2))
    await pending
    expect(loaded.value).toEqual({ request: second, result: resultWith(2) })
  })

  it('ignores the response of an outdated request', async () => {
    let resolveFirst!: (value: unknown) => void
    create.mockReturnValueOnce(new Promise(resolve => (resolveFirst = resolve)))
    create.mockResolvedValueOnce(resultWith(2))
    const { loaded, fetchNgramTrends } = useNgramTrends()
    const pending = fetchNgramTrends(first)
    await fetchNgramTrends(second)
    resolveFirst(resultWith(1))
    await pending
    expect(loaded.value).toEqual({ request: second, result: resultWith(2) })
  })

  it('reports an error and keeps the previous result with its request', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    create.mockResolvedValueOnce(resultWith(1))
    create.mockRejectedValueOnce(new Error('unavailable'))
    const { loaded, status, error, fetchNgramTrends } = useNgramTrends()
    await fetchNgramTrends(first)
    await fetchNgramTrends(second)
    expect(status.value).toBe('error')
    expect(error.value?.message).toBe('unavailable')
    expect(loaded.value).toEqual({ request: first, result: resultWith(1) })
  })

  it('is empty without words', async () => {
    create.mockResolvedValueOnce(resultWith(1))
    const { loaded, status, fetchNgramTrends } = useNgramTrends()
    await fetchNgramTrends(first)
    await fetchNgramTrends(buildNgramTrendsRequest([], [], '/'))
    expect(create).toHaveBeenCalledTimes(1)
    expect(loaded.value.request).toBeUndefined()
    expect(loaded.value.result.trends).toEqual([])
    expect(status.value).toBe('idle')
  })
})
