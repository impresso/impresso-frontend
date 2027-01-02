import { ref, shallowRef } from 'vue'
import type { FeathersError } from '@feathersjs/errors'
import Collection from '@/models/Collection'
import type { Collection as CollectionResponse } from '@/models/generated/canonical'
import { collections as collectionsService } from '@/services'

const toCollection = (item: Required<CollectionResponse>) =>
  new Collection({
    id: item.id,
    name: item.title,
    countItems: item.totalItems,
    status: item.accessLevel,
    description: item.description,
    lastModifiedDate: new Date(item.updatedAt),
    creationDate: new Date(item.createdAt)
  })

/**
 * Finds collections by name or description, or lists them without a term.
 * Only the latest request updates the state, so a slow response cannot replace
 * the result of a newer term. Each request clears the error of the previous one.
 */
export function useCollectionsSearch() {
  const collections = shallowRef<Collection[]>([])
  const isLoading = ref(false)
  const error = shallowRef<FeathersError | null>(null)
  let latestRequest = 0

  /**
   * @param term name to look for. The API rejects an empty term, so it is left out.
   * @param minDuration time in ms for which the loading state lasts at least
   */
  const fetchCollections = async (term = '', minDuration = 0) => {
    const request = ++latestRequest
    isLoading.value = true
    error.value = null

    try {
      const [response] = await Promise.all([
        collectionsService.find({
          query: {
            limit: 10,
            offset: 0,
            includePublic: true,
            orderBy: 'createdAt',
            ...(term.length ? { term } : {})
          }
        }),
        new Promise(resolve => setTimeout(resolve, minDuration))
      ])
      if (request !== latestRequest) return
      collections.value = (response.data as Required<CollectionResponse>[]).map(toCollection)
    } catch (err) {
      if (request !== latestRequest) return
      error.value = err as FeathersError
      console.error('[useCollectionsSearch] Could not load the collections', error.value?.message)
    } finally {
      if (request === latestRequest) isLoading.value = false
    }
  }

  return { collections, isLoading, error, fetchCollections }
}
