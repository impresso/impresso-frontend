import { ref, shallowRef } from 'vue'
import type { FeathersError } from '@feathersjs/errors'
import type { Filter } from '@/models'
import Facet from '@/models/Facet'
import { buildEmptyFacets } from '@/logic/facets'
import { FacetsByContext, serializeFilters } from '@/logic/filters'
import { searchFacetsImages as searchFacetsImagesService } from '@/services'

export type ImageFacetsStatus = 'idle' | 'loading' | 'success' | 'error'

const FacetTypes = FacetsByContext.images

/**
 * Without a limit, the API returns the 10 largest buckets of each facet. The timeline
 * needs every year. This is the limit of the year facet in the middle layer.
 */
const YearLimit = 400

const requestFacets = async (facets: string[], filters: string, limit?: number) => {
  const query = { filters, facets, ...(limit != null ? { limit } : {}) }
  const response = await searchFacetsImagesService.find({ query })
  return (response.data as unknown[]).map(facet => new Facet(facet as never))
}

/**
 * Loads the facets of the image search. Only the latest request updates the state,
 * so a slow response cannot replace the facets of newer filters.
 */
export function useImageFacets() {
  // Deeply reactive, because the sidebar adds buckets to these facets.
  const facets = ref<Facet[]>(buildEmptyFacets([...FacetTypes]) as Facet[])
  const status = ref<ImageFacetsStatus>('idle')
  const error = shallowRef<FeathersError | null>(null)
  let latestRequest = 0

  const fetchImageFacets = async (filters: Filter[]) => {
    const request = ++latestRequest
    const serializedFilters = serializeFilters(filters)
    status.value = 'loading'
    error.value = null

    try {
      const [years, others] = await Promise.all([
        requestFacets(['year'], serializedFilters, YearLimit),
        requestFacets(
          FacetTypes.filter(type => type !== 'year'),
          serializedFilters
        )
      ])
      if (request !== latestRequest) return
      facets.value = [...years, ...others]
      status.value = 'success'
    } catch (err) {
      if (request !== latestRequest) return
      error.value = err as FeathersError
      status.value = 'error'
      console.error('[useImageFacets] Could not load the facets', error.value?.message)
    }
  }

  return { facets, status, error, fetchImageFacets }
}
