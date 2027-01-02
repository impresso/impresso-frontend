import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCollectionsSearch } from './useCollectionsSearch'

const find = vi.hoisted(() => vi.fn())
vi.mock('@/services', () => ({ collections: { find } }))

const response = (...titles: string[]) => ({
  data: titles.map(title => ({
    id: `id-${title}`,
    title,
    description: '',
    accessLevel: 'private',
    totalItems: 1,
    createdAt: '2026-12-30T00:00:00Z',
    updatedAt: '2026-12-31T00:00:00Z'
  }))
})

describe('useCollectionsSearch', () => {
  beforeEach(() => {
    find.mockReset()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('sends the term', async () => {
    find.mockResolvedValueOnce(response('test'))
    const { collections, fetchCollections } = useCollectionsSearch()
    await fetchCollections('te')
    expect(find.mock.calls[0][0].query).toMatchObject({ term: 'te', limit: 10 })
    expect(collections.value.map(c => c.name)).toEqual(['test'])
  })

  it('leaves out an empty term, which the API rejects', async () => {
    find.mockResolvedValueOnce(response('test'))
    await useCollectionsSearch().fetchCollections('')
    expect(find.mock.calls[0][0].query).not.toHaveProperty('term')
  })

  it('clears the error with the next request', async () => {
    find.mockRejectedValueOnce(new Error('Unavailable'))
    find.mockResolvedValueOnce(response('test'))
    const { collections, error, isLoading, fetchCollections } = useCollectionsSearch()
    await fetchCollections('te')
    expect(error.value?.message).toBe('Unavailable')
    expect(isLoading.value).toBe(false)
    await fetchCollections()
    expect(error.value).toBeNull()
    expect(collections.value).toHaveLength(1)
  })

  it('ignores the response of an outdated request', async () => {
    let resolveFirst!: (value: unknown) => void
    find.mockReturnValueOnce(new Promise(resolve => (resolveFirst = resolve)))
    find.mockResolvedValueOnce(response('newer'))
    const { collections, fetchCollections } = useCollectionsSearch()
    const first = fetchCollections('old')
    await fetchCollections('newer')
    resolveFirst(response('older'))
    await first
    expect(collections.value.map(c => c.name)).toEqual(['newer'])
  })
})
