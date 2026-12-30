import { afterEach, describe, expect, it, vi } from 'vitest'
import { getDataProviderLabel } from './dataProviders'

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
