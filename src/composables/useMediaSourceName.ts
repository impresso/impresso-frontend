import { ref, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue'
import { mediaSources as mediaSourcesService } from '@/services'

/** Lists show the same source many times: share one request per source. */
const requests = new Map<string, Promise<string | undefined>>()

const fetchName = (id: string): Promise<string | undefined> => {
  let request = requests.get(id)
  if (!request) {
    request = mediaSourcesService
      .get(id)
      .then(mediaSource => mediaSource?.name)
      .catch(error => {
        console.warn('[useMediaSourceName] Could not load media source', id, error)
        requests.delete(id) // allow a later retry
        return undefined
      })
    requests.set(id, request)
  }
  return request
}

/**
 * Name of a media source. Without a known name, it is loaded from the media sources
 * service; the id is returned until then, or when it cannot be loaded.
 */
export function useMediaSourceName(
  id: MaybeRefOrGetter<string | undefined>,
  knownName: MaybeRefOrGetter<string | undefined>
): Ref<string | undefined> {
  const name = ref<string>()

  watch(
    [() => toValue(id), () => toValue(knownName)],
    async ([newId, newKnownName], _, onCleanup) => {
      name.value = newKnownName || newId
      if (newKnownName || !newId) return
      let isStale = false
      onCleanup(() => (isStale = true))
      const loadedName = await fetchName(newId)
      if (!isStale && loadedName) name.value = loadedName
    },
    { immediate: true }
  )

  return name
}
