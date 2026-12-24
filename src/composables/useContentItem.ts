import { ref, computed } from 'vue'
import { ContentItem } from '@/models/generated/canonical/contentItem'
import { contentItems as contentItemsService } from '@/services'

export type ContentItemServiceResponse = {
  data: ContentItem | null
  status: 'idle' | 'loading' | 'success' | 'error' | 'notfound'
}

/**
 * Loads a content item. Only the latest request updates the state, so a slow
 * response cannot replace the content item of a newer request.
 */
export function useContentItem() {
  const serviceResponse = ref<ContentItemServiceResponse>({
    status: 'idle',
    data: null
  })

  let latestRequest = 0

  const fetchContentItem = async (id: string) => {
    const request = ++latestRequest
    console.debug(`[composables/useContentItem] Fetching content item with id: ${id}`)
    try {
      serviceResponse.value.status = 'loading'
      const response = await contentItemsService.get(id)
      if (request !== latestRequest) return
      serviceResponse.value.data = response
      serviceResponse.value.status = response == null ? 'notfound' : 'success'
    } catch (e) {
      if (request !== latestRequest) return
      serviceResponse.value.status = 'error'
      serviceResponse.value.data = null
      throw e
    } finally {
      console.debug(
        `[composables/useContentItem] Finished fetching content item with id: ${id}`,
        serviceResponse.value.data
      )
    }
  }

  return {
    // ✅ computed() keeps these reactive
    contentItem: computed(() => serviceResponse.value.data),
    isLoading: computed(() => serviceResponse.value.status === 'loading'),
    isSuccess: computed(() => serviceResponse.value.status === 'success'),
    isError: computed(() => serviceResponse.value.status === 'error'),
    isNotFound: computed(() => serviceResponse.value.status === 'notfound'),
    serviceResponse,
    fetchContentItem
  }
}
