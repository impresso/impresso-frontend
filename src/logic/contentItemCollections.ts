import type { ItemWithCollections } from '@/components/modules/CollectionAddToList.vue'
import type { ContentItem } from '@/models/generated/canonical/contentItem'

export interface CollectionChange {
  items: ItemWithCollections[]
  collection: { id: string; name?: string; title?: string }
}

/**
 * Returns the content item with its collections as they are after a change made
 * in the "Save to collection" menu. The item itself is not modified.
 */
export function applyCollectionChange<T extends ContentItem>(
  contentItem: T,
  { items, collection }: CollectionChange
): T {
  const changed = items.find(({ itemId }) => itemId === contentItem.id)
  if (!changed) return contentItem

  const others = (contentItem.semanticEnrichments?.collections ?? []).filter(
    ({ id }) => id !== collection.id
  )
  const added = { id: collection.id, title: collection.title ?? collection.name ?? collection.id }

  return {
    ...contentItem,
    semanticEnrichments: {
      ...contentItem.semanticEnrichments,
      collections: changed.collectionIds?.includes(collection.id) ? [...others, added] : others
    }
  } as T
}
