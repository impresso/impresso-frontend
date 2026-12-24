import { describe, expect, it } from 'vitest'
import type { ContentItem } from '@/models/generated/canonical/contentItem'
import { applyCollectionChange } from './contentItemCollections'

const item = {
  id: 'item-1',
  semanticEnrichments: { collections: [{ id: 'a', title: 'A' }], topics: [{ id: 'topic' }] }
} as unknown as ContentItem

const change = (itemId: string, collectionIds: string[], id: string) => ({
  items: [{ itemId, collectionIds }],
  collection: { id, name: id.toUpperCase() }
})

describe('applyCollectionChange', () => {
  it('adds a collection and keeps the other enrichments', () => {
    const { semanticEnrichments } = applyCollectionChange(item, change('item-1', ['b', 'a'], 'b'))
    expect(semanticEnrichments?.collections).toEqual([
      { id: 'a', title: 'A' },
      { id: 'b', title: 'B' }
    ])
    expect(semanticEnrichments?.topics).toEqual([{ id: 'topic' }])
  })

  it('removes a collection without changing the original item', () => {
    const changed = applyCollectionChange(item, change('item-1', [], 'a'))
    expect(changed.semanticEnrichments?.collections).toEqual([])
    expect(item.semanticEnrichments?.collections).toHaveLength(1)
  })

  it('adds the first collection to an item without enrichments', () => {
    const changed = applyCollectionChange(
      { id: 'item-1' } as ContentItem,
      change('item-1', ['b'], 'b')
    )
    expect(changed.semanticEnrichments?.collections).toEqual([{ id: 'b', title: 'B' }])
  })

  it('ignores changes to other items', () => {
    expect(applyCollectionChange(item, change('item-2', ['b'], 'b'))).toBe(item)
  })
})
