import type { FAQContent, FAQItem } from '@/composables/useFaqContent'

export interface FaqEntry extends FAQItem {
  label: string
  related: string[]
  aliases: string[]
}

export interface FaqLink {
  /** Id of the element to jump to. */
  target: string
  label: string
  shortcut: boolean
}

export interface FaqGroup {
  title?: string
  links: FaqLink[]
  entries: FaqEntry[]
}

export interface FaqSection {
  /** Id of the section heading, distinct from the ids of the questions. */
  id: string
  title: string
  intro?: string
  groups: FaqGroup[]
}

const toEntry = (
  item: FAQItem,
  { label = item.title, related = [] as string[], aliases = [] as string[] } = {}
): FaqEntry => ({ ...item, label, related, aliases })

const toGroup = (entries: FaqEntry[], title?: string): FaqGroup => ({
  title,
  entries,
  links: entries.map(({ id, label }) => ({ target: id, label, shortcut: false }))
})

/**
 * Arranges the questions of the FAQ feed by its `navigation`, or by its `groups` when the
 * feed has none. Each question appears once. Questions the navigation does not know yet
 * are added in a last section, so that a new answer is never lost.
 */
export function buildFaqSections(content: FAQContent, moreTitle: string): FaqSection[] {
  if (!content.navigation) {
    return content.groups.map((group, index) => ({
      id: `section-${index + 1}`,
      title: group.title,
      groups: [toGroup(group.faq.map(item => toEntry(item)))]
    }))
  }

  const questions = new Map(content.groups.flatMap(g => g.faq).map(item => [item.id, item]))
  const placed = new Set<string>()
  const sections = content.navigation.sections.map(section => ({
    id: `section-${section.id}`,
    title: section.title,
    intro: section.intro,
    groups: section.groups
      .map(({ title, items }) => {
        const group: FaqGroup = { title, links: [], entries: [] }
        for (const item of items) {
          const question = questions.get(item.id)
          if (!question) continue
          const { label, shortcut = false } = item
          if (!shortcut) {
            if (placed.has(item.id)) continue
            placed.add(item.id)
            const related = item.related?.filter(id => questions.has(id))
            group.entries.push(toEntry(question, { label, related, aliases: item.aliases }))
          }
          group.links.push({ target: item.anchor ?? item.id, label, shortcut })
        }
        return group
      })
      .filter(group => group.links.length)
  }))

  const missing = [...questions.values()].filter(item => !placed.has(item.id))
  if (missing.length) {
    sections.push({
      id: 'section-more',
      title: moreTitle,
      intro: undefined,
      groups: [toGroup(missing.map(item => toEntry(item)))]
    })
  }
  return sections.filter(section => section.groups.length)
}
