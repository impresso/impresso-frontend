import { ref, shallowRef } from 'vue'
import type { FeathersError } from '@feathersjs/errors'
import type { Filter } from '@/models'
import type { NgramTrendsRequest, NgramTrendsResult } from '@/logic/ngramTrends'
import { ngramTrends } from '@/services'

export type NgramTrendsStatus = 'idle' | 'loading' | 'success' | 'error'

type NgramTrendsService = {
  create(query: { ngrams: string[]; filters: Filter[] }): Promise<NgramTrendsResult>
}
const ngramTrendsService = ngramTrends as NgramTrendsService

const buildEmptyResult = (): NgramTrendsResult => ({
  trends: [],
  domainValues: [],
  totals: [],
  timeInterval: 'year'
})

/**
 * Loads the frequencies of the Ngrams page. Only the latest request updates the state.
 * `loaded` keeps each result together with the request it answers, so an export never
 * describes the frequencies with the filters of another request.
 */
export function useNgramTrends() {
  const loaded = shallowRef<{ request?: NgramTrendsRequest; result: NgramTrendsResult }>({
    result: buildEmptyResult()
  })
  const status = ref<NgramTrendsStatus>('idle')
  const error = shallowRef<FeathersError | null>(null)
  let latestRequest = 0

  const fetchNgramTrends = async (request: NgramTrendsRequest) => {
    const requestId = ++latestRequest
    error.value = null

    if (request.ngrams.length === 0) {
      loaded.value = { result: buildEmptyResult() }
      status.value = 'idle'
      return
    }

    status.value = 'loading'
    try {
      const { ngrams, filters } = request
      const result = await ngramTrendsService.create({ ngrams, filters })
      if (requestId !== latestRequest) return
      loaded.value = { request, result }
      status.value = 'success'
    } catch (err) {
      if (requestId !== latestRequest) return
      error.value = err as FeathersError
      status.value = 'error'
      console.error('[useNgramTrends] Could not load the frequencies', error.value?.message)
    }
  }

  return { loaded, status, error, fetchNgramTrends }
}
