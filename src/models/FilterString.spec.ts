import { describe, expect, it } from 'vitest'
import FilterFactory from './FilterFactory'

describe('FilterString', () => {
  it.each(['string', 'title', 'mention'])('does not split a %s filter at commas', type => {
    const filter = FilterFactory.create({ type, q: 'Bern, Schweiz' })
    expect(filter.q).toEqual(['Bern, Schweiz'])
    expect((filter as unknown as { items: { id: string }[] }).items.map(({ id }) => id)).toEqual([
      'Bern, Schweiz'
    ])
  })

  it('keeps several values and ignores an empty one', () => {
    expect(FilterFactory.create({ type: 'string', q: ['a', 'b'] }).q).toEqual(['a', 'b'])
    expect(FilterFactory.create({ type: 'string', q: '' })).toMatchObject({ items: [] })
  })
})
