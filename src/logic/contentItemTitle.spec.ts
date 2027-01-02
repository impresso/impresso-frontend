import { describe, expect, it } from 'vitest'
import messages from '@/i18n/messages'
import { getUntitledMessageKey } from './contentItemTitle'

const messageOf = (itemType?: string) => {
  const [group, key] = getUntitledMessageKey(itemType).split('.')
  return (messages.en as any)[group][key]
}

describe('getUntitledMessageKey', () => {
  it('names the type of the content item', () => {
    expect(messageOf('ad')).toBe('Untitled advertisement')
    expect(messageOf('dsc')).toBe('Untitled radio documentary')
  })

  it.each([undefined, 'uc', 'tb', 'no-type', 'something-new'])(
    'uses the general text for the type %s',
    itemType => {
      expect(messageOf(itemType)).toBe('Untitled content item')
    }
  )

  it('has a message for every known type', () => {
    Object.keys(messages.en.buckets.type).forEach(itemType => {
      expect(messageOf(itemType)).toMatch(/^Untitled /)
    })
  })
})
