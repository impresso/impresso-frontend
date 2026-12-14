import { describe, expect, it, vi } from 'vitest'
import CollectionDetailPage from './CollectionDetailPage.vue'
import { deserializeFilters } from '@/logic/filters'
import { CommonQueryParameters } from '@/router/util'

vi.mock('@/services', () => new Proxy({}, { get: () => ({}) }))

describe('CollectionDetailPage search link', () => {
  it('serializes the current route collection as a search filter', () => {
    const searchPageLink = CollectionDetailPage.computed!.searchPageLink as (this: {
      collectionId: string
    }) => { name: string; query: Record<string, string> }
    const link = searchPageLink.call({ collectionId: 'user-collection-123' })

    expect(link.name).toBe('search')
    expect(deserializeFilters(link.query[CommonQueryParameters.SearchFilters])).toMatchObject([
      { type: 'collection', q: 'user-collection-123' }
    ])
  })
})
