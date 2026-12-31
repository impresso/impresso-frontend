import { describe, expect, it } from 'vitest'
import Job from '@/models/Job'
import { getAdditionNotification } from './collectionAdditions'

const getMessage = (status: string, extra: Record<string, unknown>) =>
  getAdditionNotification(new Job({ type: 'BCQ', status, extra } as any)).message

describe('getAdditionNotification', () => {
  it.each([
    [{ added: 1, total: 1 }, '1 item added to your collection.'],
    [{ added: 1247, total: 1247 }, '1,247 items added to your collection.'],
    [{ added: 2, total: 3 }, '2 items added to your collection. 1 item was already in it.'],
    [{ added: 0, total: 3 }, 'All items were already in your collection.'],
    [{ added: 0, total: 0 }, 'No items were added. Your search has no results.'],
    [{ total: 3 }, 'The items were added to your collection.']
  ])('describes a finished addition with %o', (extra, message) => {
    expect(getMessage('DON', extra)).toBe(message)
  })

  it('gives the reason of the server for a failure', () => {
    expect(getMessage('ERR', { message: 'Too many.' })).toBe('Too many.')
    expect(getMessage('ERR', {})).toBe('The items could not be added. Please try again.')
  })
})
