import { describe, expect, it } from 'vitest'
import type { Filter } from '@/models'
import { buildNgramTrendsExport, buildNgramTrendsRequest } from './ngramTrends'

const url = 'https://example.org/app/search/ngrams?unigrams=ship'
const period = '1900-01-01T00:00:00Z TO 1950-12-31T23:59:59Z'
const result = {
  trends: [{ ngram: 'ship', values: [5, 0], total: 5 }],
  domainValues: ['1900', '1901'],
  totals: [1000, 2000],
  timeInterval: 'year'
}

// As the page gets them from the URL, with fields that only the interface needs.
const keyword = {
  type: 'string',
  context: 'include',
  op: 'OR',
  precision: 'exact',
  q: ['Titanic'],
  touched: false,
  distance: 0,
  items: [{ id: 'Titanic', checked: true }]
} as unknown as Filter
const daterange = {
  type: 'daterange',
  context: 'include',
  op: 'OR',
  q: [period],
  touched: false,
  items: [{ id: period, checked: true }]
} as unknown as Filter

describe('ngramTrends', () => {
  it('exports the filters of the request, and lists ignored filters separately', () => {
    const request = buildNgramTrendsRequest(['ship'], [keyword, daterange], url)
    const exported = buildNgramTrendsExport(request, result)

    expect(exported.filters).toEqual(request.filters)
    expect(exported.filters).toEqual([
      { type: 'daterange', context: 'include', op: 'OR', q: period },
      { type: 'hasTextContents' }
    ])
    expect(exported.ignoredFilters).toEqual([
      { type: 'string', context: 'include', op: 'OR', precision: 'exact', q: 'Titanic' }
    ])
    expect(exported.url).toBe(url)
  })

  it('has no ignored filters in an ordinary search', () => {
    const request = buildNgramTrendsRequest(['ship'], [daterange], url)
    const exported = buildNgramTrendsExport(request, result)

    expect(exported.filters.map(({ type }) => type)).toEqual(['daterange', 'hasTextContents'])
    expect(exported).not.toHaveProperty('ignoredFilters')
  })

  it('adds the filter for items with text only once', () => {
    const { filters } = buildNgramTrendsRequest(
      ['ship'],
      [{ type: 'hasTextContents' } as Filter],
      url
    )
    expect(filters).toEqual([{ type: 'hasTextContents' }])
  })

  it('exports the frequencies per year', () => {
    const exportDate = new Date('2027-01-02')
    const request = buildNgramTrendsRequest(['ship'], [], url)
    expect(buildNgramTrendsExport(request, result, exportDate)).toMatchObject({
      exportDate,
      data: [
        {
          label: 'ship',
          items: [
            { value: 5, total: 1000, ppm: 5000, date: '1900' },
            { value: 0, total: 2000, ppm: 0, date: '1901' }
          ]
        }
      ]
    })
  })
})
