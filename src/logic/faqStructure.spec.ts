import { describe, expect, it } from 'vitest'
import type { FAQContent } from '@/composables/useFaqContent'
import { buildFaqSections } from './faqStructure'

const question = (id: string) => ({ id, title: `Question ${id}?`, summary: '', description: [] })
const groups = [
  { title: 'Old A', faq: [question('a'), question('b')] },
  { title: 'Old B', faq: [question('c')] }
]
const arrange = (navigation?: FAQContent['navigation']) =>
  buildFaqSections({ groups, navigation }, 'More questions').map(({ title, groups }) => ({
    title,
    entries: groups.flatMap(g => g.entries.map(e => e.id)),
    links: groups.flatMap(g => g.links.map(l => `${l.target}: ${l.label}`))
  }))
const section = (
  items: NonNullable<FAQContent['navigation']>['sections'][0]['groups'][0]['items']
) => ({
  sections: [{ id: 'new', title: 'New', groups: [{ title: 'Sub', items }] }]
})

describe('buildFaqSections', () => {
  it('keeps the groups of a feed without navigation', () => {
    expect(arrange()).toEqual([
      { title: 'Old A', entries: ['a', 'b'], links: ['a: Question a?', 'b: Question b?'] },
      { title: 'Old B', entries: ['c'], links: ['c: Question c?'] }
    ])
  })

  it('arranges the questions by the navigation and links shortcuts', () => {
    const items = [
      { id: 'c', label: 'C' },
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
      { id: 'a', label: 'Part of A', shortcut: true, anchor: 'part' }
    ]
    expect(arrange(section(items))).toEqual([
      { title: 'New', entries: ['c', 'a', 'b'], links: ['c: C', 'a: A', 'b: B', 'part: Part of A'] }
    ])
  })

  it('adds questions without a place at the end and skips unknown or repeated ones', () => {
    const items = [
      { id: 'a', label: 'A', related: ['b', 'gone'] },
      { id: 'a', label: 'A again' },
      { id: 'gone', label: 'Gone' }
    ]
    expect(arrange(section(items))).toEqual([
      { title: 'New', entries: ['a'], links: ['a: A'] },
      { title: 'More questions', entries: ['b', 'c'], links: ['b: Question b?', 'c: Question c?'] }
    ])
    const [first] = buildFaqSections({ groups, navigation: section(items) }, 'More questions')
    expect(first.groups[0].entries[0].related).toEqual(['b'])
  })
})
