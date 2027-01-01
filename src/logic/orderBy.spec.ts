import { describe, expect, it } from 'vitest'
import { createI18n } from 'vue-i18n'
import messages from '@/i18n/messages'
import { orderByLabel, orderByOptions } from './orderBy'

const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: messages.en } } as any)
const t = (key: string) => (i18n.global as any).t(key) as string
const texts = (...args: Parameters<typeof orderByOptions> extends [any, ...infer R] ? R : never) =>
  orderByOptions(t, ...args).map(({ text }) => text)

describe('orderByOptions', () => {
  it('says what comes first and keeps the values', () => {
    expect(orderByOptions(t, ['-date', 'date'])).toEqual([
      { value: '-date', text: 'Publication date (newest first)' },
      { value: 'date', text: 'Publication date (oldest first)' }
    ])
  })

  it('leaves out the direction when there is only one', () => {
    expect(texts(['-relevance', 'date', '-date'])).toEqual([
      'Relevance',
      'Publication date (oldest first)',
      'Publication date (newest first)'
    ])
  })

  it('uses another criterion for a value that means something else', () => {
    expect(texts(['date', '-date'], { date: 'dateLastModified' })).toEqual([
      'Last modified (oldest first)',
      'Last modified (newest first)'
    ])
  })

  it('finds the texts of names with a hyphen', () => {
    expect(orderByLabel(t, 'count-mentions', true)).toBe('Number of mentions (most first)')
  })
})

describe('texts of the order menus', () => {
  it.each(Object.entries(messages.en.sort))('%s has no technical terms or arrows', (_, sort) => {
    expect(Object.keys(sort).sort()).toEqual(['asc', 'desc', 'label'])
    expect(Object.values(sort).join(' ')).not.toMatch(/\b(asc|desc|ascending|descending)\b|[↑↓]/i)
  })
})
