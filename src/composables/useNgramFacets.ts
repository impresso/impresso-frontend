import { computed, ref, shallowRef } from 'vue'
import type { FeathersError } from '@feathersjs/errors'
import type { Facet, Filter } from '@/models'
import FacetModel from '@/models/Facet'
import { buildEmptyFacets } from '@/logic/facets'
import { FacetsByContext, toCanonicalFilter } from '@/logic/filters'
import { searchFacets as searchFacetsService } from '@/services'

export type NgramFacetsStatus = 'idle' | 'loading' | 'success' | 'error'

const FacetTypes = FacetsByContext.search

const isYearType = (type: string) => type === 'year' || type === 'daterange'
const YearFacetTypes = FacetTypes.filter(isYearType)
const OtherFacetTypes = FacetTypes.filter(type => !isYearType(type) && type !== 'collection')

/** The API returns the largest buckets first. The chart and the count need every year. */
const YearLimit = 400
const OtherLimit = 25

const requestFacets = async (facets: string[], filters: Filter[], limit: number) => {
  const response = await searchFacetsService.find({ query: { facets, filters, limit } })
  return response.data.map(facet => FacetModel.fromSearchFacet(facet)) as Facet[]
}

/**
 * Loads the facets of the Ngrams page. Only the latest request updates the state,
 * so a slow response cannot replace the facets of newer filters.
 */
export function useNgramFacets() {
  // Deeply reactive, because the sidebar adds buckets to these facets.
  const facets = ref<Facet[]>(buildEmptyFacets([...FacetTypes]) as Facet[])
  const status = ref<NgramFacetsStatus>('idle')
  const error = shallowRef<FeathersError | null>(null)
  let latestRequest = 0

  /** Every content item has one year, so the years add up to the number of results in Search. */
  const contentItemsCount = computed<number>(() => {
    const years = facets.value.find(({ type }) => type === 'year')
    return years?.buckets.reduce((total, { count }) => total + count, 0) ?? 0
  })

  const fetchNgramFacets = async (filters: Filter[], withCollections = false) => {
    const request = ++latestRequest
    const canonicalFilters = filters.map(toCanonicalFilter)
    status.value = 'loading'
    error.value = null

    try {
      const [years, others] = await Promise.all([
        requestFacets(YearFacetTypes, canonicalFilters, YearLimit),
        requestFacets(OtherFacetTypes, canonicalFilters, OtherLimit)
      ])
      if (request !== latestRequest) return
      facets.value = [...years, ...others]

      if (withCollections) {
        const collections = await searchFacetsService.get('collection', {
          query: { filters: canonicalFilters }
        })
        if (request !== latestRequest) return
        facets.value = [...facets.value, FacetModel.fromSearchFacet(collections) as Facet]
      }
      status.value = 'success'
    } catch (err) {
      if (request !== latestRequest) return
      error.value = err as FeathersError
      status.value = 'error'
      console.error('[useNgramFacets] Could not load the facets', error.value?.message)
    }
  }

  return { facets, status, error, contentItemsCount, fetchNgramFacets }
}
