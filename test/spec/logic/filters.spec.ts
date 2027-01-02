import { describe, test as it } from 'vitest'
import assert from 'assert'
import { appendFilters, optimizeFilters } from '../../../src/logic/filters'

type FilterLike = {
  type: string
  q: string | string[]
}

describe('optimizeFilters', () => {
  it('does not merge filters of different types', () => {
    const filters: FilterLike[] = [
      { type: 'string', q: 'foo' },
      { type: 'language', q: ['de'] },
      { type: 'newspaper', q: ['DTT', 'BOO'] }
    ]
    const optimizedFilters: FilterLike[] = [
      { type: 'string', q: 'foo' },
      { type: 'language', q: 'de' },
      { type: 'newspaper', q: ['DTT', 'BOO'] }
    ]

    assert.deepEqual(optimizeFilters(filters), optimizedFilters)
  })

  it('optimizes filters with single elements and default operators', () => {
    const filters: FilterLike[] = [
      { type: 'string', q: ['foo'] },
      { type: 'string', q: ['de'] }
    ]
    const optimizedFilters: FilterLike[] = [
      {
        q: 'foo',
        type: 'string'
      },
      {
        q: 'de',
        type: 'string'
      }
    ]

    assert.deepEqual(optimizeFilters(filters), optimizedFilters)
  })

  it('does not optimize filters with single elements and different operators', () => {
    const filters = [
      { type: 'string', q: ['foo'] },
      { type: 'string', q: ['de'], op: 'AND' }
    ]
    const optimizedFilters = [
      { type: 'string', q: 'foo' },
      { type: 'string', q: 'de', op: 'AND' }
    ]

    assert.deepEqual(optimizeFilters(filters), optimizedFilters)
  })
})

describe('appendFilters', () => {
  const cattenom = { type: 'string', q: 'cattenom', context: 'include' } as const

  it('does not add an identical filter', () => {
    assert.deepEqual(appendFilters([cattenom], { ...cattenom, q: ['cattenom'], op: 'AND' }), [
      cattenom
    ])
    assert.deepEqual(appendFilters([], [cattenom, cattenom]), [cattenom])
  })

  it('adds filters that differ in value, context, precision or operator', () => {
    const several = { type: 'string', q: ['a', 'b'], op: 'OR' } as const
    const filters = [cattenom, { ...several, q: ['a', 'b'] }] as any
    const added = [
      { ...cattenom, q: 'metz' },
      { ...cattenom, context: 'exclude' },
      { ...cattenom, precision: 'fuzzy' },
      { ...several, op: 'AND' }
    ] as any
    assert.deepEqual(appendFilters(filters, added), [...filters, ...added])
  })
})
