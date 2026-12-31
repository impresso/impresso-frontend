import { afterEach, describe, expect, it, vi } from 'vitest'
import { getDataProviderLabel, withoutAbbreviation } from './dataProviders'

const names = [{ langCode: 'en', name: 'National Library of Luxembourg (BNL)' }]

describe('getDataProviderLabel', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('gives the same name whatever the item contains', () => {
    vi.stubGlobal('impressoDataProviders', [{ id: 'BNL', names }])

    for (const item of [{ id: 'BNL' }, { id: 'BNL', name: 'BNL' }, { id: 'BNL', title: 'Other' }]) {
      expect(getDataProviderLabel(item)).toBe(names[0].name)
    }
  })

  it('falls back to the title, the name and the id of an unknown provider', () => {
    expect(getDataProviderLabel({ id: 'X', title: 'Title', name: 'Name' })).toBe('Title')
    expect(getDataProviderLabel({ id: 'X', name: 'Name' })).toBe('Name')
    expect(getDataProviderLabel({ id: 'X' })).toBe('X')
  })
})

describe('withoutAbbreviation', () => {
  it.each([
    ['Swiss National Library (BNS)', 'Swiss National Library'],
    ['Royal Library of the Netherlands (KB)', 'Royal Library of the Netherlands'],
    ['Unia (syndicat)', 'Unia (syndicat)'],
    ['Le Temps', 'Le Temps']
  ])('%s', (name, expected) => {
    expect(withoutAbbreviation(name)).toBe(expected)
  })
})
