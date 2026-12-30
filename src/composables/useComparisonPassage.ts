import { ref, shallowRef } from 'vue'
import TextReusePassage from '@/models/TextReusePassage'
import { textReusePassages as textReusePassagesService } from '@/services'

export interface ComparisonPassageQuery {
  /** The passage to compare with another one of its cluster. */
  source: {
    id: string
    article?: { id: string }
    content: string
    textReuseCluster: { id: string }
  }
  orderBy: string
  /** Position in the cluster. With `null`, the first passage other than the source is loaded. */
  offset: number | null
}

/**
 * Loads a passage of the same cluster to compare a passage with. Only the latest
 * request updates the state, so a slow response cannot replace a newer one.
 */
export function useComparisonPassage() {
  const passage = shallowRef<TextReusePassage | null>(null)
  const passageOffset = ref(0)
  /** Number of passages in the cluster, or -1 if it is not known yet. */
  const totalPassages = ref(-1)
  const status = ref<'idle' | 'loading' | 'success' | 'error'>('idle')
  let latestRequest = 0

  const fetchComparisonPassage = async ({ source, orderBy, offset }: ComparisonPassageQuery) => {
    const request = ++latestRequest
    status.value = 'loading'
    passage.value = null
    if (offset === null) totalPassages.value = -1

    try {
      const { data, total } = await textReusePassagesService.find({
        query: {
          offset: offset ?? 0,
          // Fetch both candidates together on opening. Explicit page choices are always honoured.
          limit: offset === null ? 2 : 1,
          order_by: orderBy,
          filters: [{ type: 'textReuseCluster', q: source.textReuseCluster.id }],
          addons: { newspaper: 'text' }
        }
      })
      if (request !== latestRequest) return
      totalPassages.value = total
      const first = data[0]
      // ClusterItem uses the sample article ID in place of a passage ID.
      const isSource =
        first &&
        (String(first.id) === source.id ||
          (source.id === source.article?.id &&
            first.article?.id === source.id &&
            first.content === source.content))
      const index = offset === null && isSource ? 1 : 0
      passageOffset.value = offset ?? index
      if (data[index]) passage.value = new TextReusePassage(data[index])
      status.value = 'success'
    } catch (error) {
      if (request !== latestRequest) return
      status.value = 'error'
      console.error('[useComparisonPassage] Could not load the passage', error)
    }
  }

  return { passage, passageOffset, totalPassages, status, fetchComparisonPassage }
}
