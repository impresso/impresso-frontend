import { describe, expect, it } from 'vitest'
import { getBucketLabel } from '@/logic/facets'
import { serializeFilters } from '@/logic/filters'
import {
  buildDivergingBarsFacets,
  buildIntersection,
  buildSideBySideFacets,
  comparableIsEmpty,
  enrichComparable,
  mergeFilters,
  queryParameterToComparable,
  serializeComparable,
  type QueriesResults
} from '@/logic/searchQueriesComparison'

const filter = { type: 'newspaper', q: 'GDL' } as any

describe('comparableIsEmpty', () => {
  it.each([
    [{ type: 'query' }, true],
    [{ type: 'query', query: { filters: [] } }, false],
    [{ type: 'collection', id: '' }, true],
    [{ type: 'collection', id: 'abc' }, false],
    [{ type: 'intersection' }, true],
    [{ type: 'intersection', filters: [] }, false],
    [{ type: 'unknown' }, true]
  ])('%j -> %s', (comparable, expected) => {
    expect(comparableIsEmpty(comparable)).toBe(expected)
  })
})

describe('query parameter <-> comparable', () => {
  it('returns an empty query comparable when parameter is missing', () => {
    expect(queryParameterToComparable(undefined)).toEqual({ type: 'query' })
  })

  it('parses legacy collection parameter into a collection filter', () => {
    expect(queryParameterToComparable('c:local-1')).toEqual({
      type: 'query',
      query: { filters: [{ type: 'collection', q: 'local-1' }] }
    })
  })

  it('keeps unsupported filter names for the header but out of queries and intersections', () => {
    const value = serializeFilters([
      { type: 'language', q: 'fr' },
      { type: 'imageTechnique', q: 'photograph' }
    ])
    const comparable = queryParameterToComparable(value)
    expect(comparable.query.filters.map(f => f.type)).toEqual(['language'])
    expect(enrichComparable(comparable, []).ignoredFilterTypes).toEqual(['imageTechnique'])
    expect(buildIntersection(comparable, comparable).filters.map(f => f.type)).toEqual(['language'])
  })

  it('can explain a comparison with only unsupported filters', () => {
    const value = serializeFilters([{ type: 'imageVisualContent', q: 'portrait' }])
    const comparable = queryParameterToComparable(value)
    expect(comparable.query.filters).toEqual([])
    expect(comparable.ignoredFilterTypes).toEqual(['imageVisualContent'])
  })

  it('serializes a collection comparable and ignores unknown types', () => {
    expect(serializeComparable({ type: 'collection', id: 'x' })).toBe('c:x')
    expect(serializeComparable({ type: 'intersection' })).toBeUndefined()
    expect(serializeComparable({ type: 'query' })).toBeUndefined()
  })
})

describe('buildIntersection', () => {
  it('has no filters unless both comparables are set', () => {
    const left = { type: 'query', query: { filters: [filter] } }
    expect(buildIntersection(left, { type: 'query' })).toEqual({
      type: 'intersection',
      filters: undefined
    })
    expect(buildIntersection(left, left).filters).toBeDefined()
  })
})

describe('mergeFilters', () => {
  const include = (type: string, q: string | string[], op = 'OR') =>
    ({ type, context: 'include', op, q }) as any

  it('keeps "or" filters of the same type apart', () => {
    const word = include('string', 'riese')
    const a = include('language', ['de', 'fr'])
    const b = include('language', ['de', 'lb'])
    expect(
      mergeFilters([
        [word, a],
        [word, b]
      ])
    ).toEqual([word, a, b])
  })

  it('keeps excluded values and date ranges apart', () => {
    const sets = [
      [{ ...include('language', 'de'), context: 'exclude' }, include('daterange', 'x TO y')],
      [{ ...include('language', 'fr'), context: 'exclude' }, include('daterange', 'v TO w')]
    ]
    expect(mergeFilters(sets)).toEqual(sets.flat())
  })

  it('leaves out identical filters', () => {
    const several = include('language', ['de', 'fr'])
    expect(
      mergeFilters([
        [filter, several],
        [{ ...filter, q: ['GDL'], op: 'AND', context: 'include' }, { ...several }]
      ])
    ).toEqual([filter, several])
    expect(mergeFilters([[several], [{ ...several, op: 'AND' }]])).toHaveLength(2)
  })

  it('sends only one embedding filter', () => {
    const merged = mergeFilters([[include('embedding', 'm:a')], [include('embedding', 'm:b')]])
    expect(merged).toHaveLength(1)
  })
})

describe('enrichComparable', () => {
  it('swaps filters only when both the query and enriched filters exist', () => {
    const comparable = { type: 'query', query: { filters: [filter] } }
    const enriched = [{ ...filter, items: [] }]
    expect(enrichComparable(comparable, enriched).query?.filters).toBe(enriched)
    expect(enrichComparable(comparable, undefined)).toBe(comparable)
  })
})

describe('buildDivergingBarsFacets', () => {
  const bucket = (val: string, count: number) => ({ val, count })
  const empty: QueriesResults = [undefined, undefined, undefined]

  it('returns nothing without a comparison result', () => {
    expect(
      buildDivergingBarsFacets({
        queriesResults: empty,
        sortingMethod: 'HighestAbsoluteIntersection',
        getLabel: () => ''
      })
    ).toEqual([])
  })

  it('merges left/right counts and sorts by intersection', () => {
    const [facet] = buildDivergingBarsFacets({
      comparisonResult: {
        facetsIds: ['newspaper'],
        intersectionFacets: [
          { type: 'newspaper', numBuckets: 2, buckets: [bucket('a', 1), bucket('b', 5)] }
        ] as any,
        facetsSets: [
          [{ type: 'newspaper', buckets: [bucket('a', 10), bucket('b', 20)] }],
          [{ type: 'newspaper', buckets: [bucket('b', 30)] }]
        ] as any
      },
      queriesResults: empty,
      sortingMethod: 'HighestAbsoluteIntersection',
      getLabel: (b, type) => `${type}:${b.val}`
    })
    expect(facet.numBuckets).toBe(2)
    expect(facet.items.map(i => i.label)).toEqual(['newspaper:b', 'newspaper:a'])
    expect(facet.items[0]).toMatchObject({ intersection: 5, left: 20, right: 30 })
    expect(facet.items[1].right).toBeUndefined()
  })
})

describe('buildSideBySideFacets', () => {
  it('appends additional buckets per comparable and flags loaded results', () => {
    const queriesResults = [
      {
        type: 'query',
        title: '',
        total: 1,
        facets: [{ type: 'year', buckets: [], numBuckets: 0 }]
      },
      undefined,
      undefined
    ] as unknown as QueriesResults
    const [year] = buildSideBySideFacets({
      facets: [['year', 'timeline']],
      queriesResults,
      additionalBuckets: [{}, {}, {}],
      maxValues: { year: [] }
    })
    expect(year.comparableItems.map(i => i.isLoaded)).toEqual([true, false, false])
  })
})

describe('media source labels in Inspect & Compare', () => {
  const result = (name?: string) => ({
    type: 'query',
    title: '',
    total: 5,
    facets: [
      {
        type: 'mediaSource',
        numBuckets: 1,
        buckets: [{ value: 'DTT', count: 5, label: name }]
      }
    ]
  })

  function compare(queriesResults: QueriesResults, item?: { id: string; name: string }) {
    const facet = (count: number) => ({
      type: 'mediaSource',
      numBuckets: 1,
      buckets: [{ val: 'DTT', count, item }]
    })
    return buildDivergingBarsFacets({
      comparisonResult: {
        facetsIds: ['mediaSource'],
        facetsSets: [[facet(5)], [facet(7)]],
        intersectionFacets: [facet(2)]
      },
      queriesResults,
      sortingMethod: 'HighestAbsoluteIntersection',
      getLabel: (bucket, type) =>
        getBucketLabel(bucket, type, { $t: key => key } as Parameters<typeof getBucketLabel>[2])
    })[0].items[0]
  }

  it('uses comparison metadata while search facets load, otherwise the raw source ID', () => {
    const loading: QueriesResults = [undefined, undefined, undefined]
    expect(compare(loading, { id: 'DTT', name: 'Die Tat' })).toEqual({
      label: 'Die Tat',
      left: 5,
      right: 7,
      intersection: 2
    })
    expect(compare(loading).label).toBe('DTT')
  })

  it.each([0, 1, 2])('uses a name available only in search result %i', index => {
    const results: QueriesResults = [result(), result(), result()]
    results[index] = result('Die Tat')
    expect(compare(results).label).toBe('Die Tat')
  })

  it('supplies Inspect with a label or identifier in all three columns', () => {
    const [facet] = buildSideBySideFacets({
      facets: [['mediaSource', 'bars']],
      queriesResults: [result('Die Tat'), result(), result('Die Tat')],
      additionalBuckets: [{}, {}, {}],
      maxValues: {}
    })
    expect(facet.comparableItems.map(column => column.buckets[0].item?.label)).toEqual([
      'Die Tat',
      'DTT',
      'Die Tat'
    ])
  })
})
