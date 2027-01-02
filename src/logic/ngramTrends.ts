import type { Filter } from '@/models'
import { optimizeFilters, SupportedFiltersByContext } from '@/logic/filters'
import { includes } from '@/util/fn'

export interface NgramTrend {
  ngram: string
  values: number[]
  total: number
}

export interface NgramTrendsResult {
  trends: NgramTrend[]
  domainValues: string[]
  totals: number[]
  timeInterval: string
}

export interface NgramTrendsRequest {
  ngrams: string[]
  /** The filters that are sent to the API. */
  filters: Filter[]
  /** The filters of the page that Ngrams does not support. They are not sent. */
  ignoredFilters: Filter[]
  /** The address of the page. */
  url: string
}

export const isSupportedByNgrams = ({ type }: Filter): boolean =>
  includes(SupportedFiltersByContext.ngrams, type)

/** The supported filters, with the implicit filter for content items that have text. */
export const getNgramFilters = (filters: Filter[]): Filter[] =>
  filters
    .filter(filter => isSupportedByNgrams(filter) && filter.type !== 'hasTextContents')
    .concat([{ type: 'hasTextContents' } as Filter])

export const buildNgramTrendsRequest = (
  ngrams: string[],
  filters: Filter[],
  url: string
): NgramTrendsRequest => ({
  ngrams,
  filters: optimizeFilters(getNgramFilters(filters)),
  ignoredFilters: optimizeFilters(filters.filter(filter => !isSupportedByNgrams(filter))),
  url
})

/** The content of the downloaded `unigrams.json`. */
export const buildNgramTrendsExport = (
  { url, filters, ignoredFilters }: NgramTrendsRequest,
  { trends, domainValues, totals }: NgramTrendsResult,
  exportDate = new Date()
) => ({
  url,
  filters,
  ...(ignoredFilters.length > 0 ? { ignoredFilters } : {}),
  exportDate,
  data: trends.map(({ ngram, values }) => ({
    label: ngram,
    items: values.map((value, index) => ({
      value,
      total: totals[index],
      ppm: (value / totals[index]) * 1000000,
      date: domainValues[index]
    }))
  }))
})
