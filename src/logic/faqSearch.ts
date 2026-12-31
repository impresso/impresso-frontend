import type { FaqSection } from '@/logic/faqStructure'

export interface FaqSearchResult {
  id: string
  label: string
  /** Section and subsection of the question. */
  path: string
  /** Text around the first match in the answer. Every second part is a match. */
  excerpt: string[]
}

interface IndexedEntry {
  id: string
  label: string
  path: string
  text: string
  /** Words of the question and its label, to find a phrase in them. */
  heading: string
  fields: { weight: number; words: Set<string>; stems: Set<string> }[]
}

export type FaqSearchIndex = IndexedEntry[]

// Common words of questions, which say nothing about the answer.
const StopWords = new Set(
  (
    'a about an and are as at be by can could did do does for from get have how i if in into is it ' +
    'its me my of on one or our should so than that the their them there these they this to ' +
    'together two was we were what when where which who why will with would you your'
  ).split(' ')
)

const EXCERPT_LENGTH = 110

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

const toWords = (text: string) => plain(text).match(/[\p{L}\p{N}]+|%/gu) ?? []

/** Reduces English word forms to a common stem: cite, cited, citing and citation. */
export function stem(word: string): string {
  const cut = word
    .replace(/(ations?|ings?|ed|es|s|e)$/, '')
    .replace(/([b-df-hj-km-np-rtv-z])\1$/, '$1')
  return cut.length >= 3 ? cut : word
}

/** Text of an answer, with a space where a block ends. */
export function htmlToText(html: string): string {
  const spaced = html.replace(/<(\/(p|li|td|th|tr|h\d|div|dt|dd)|br\s*\/?)>/gi, '$& ')
  const text = new DOMParser().parseFromString(spaced, 'text/html').body.textContent ?? ''
  return text.replace(/\s+/g, ' ').trim()
}

export function buildFaqIndex(sections: FaqSection[]): FaqSearchIndex {
  return sections.flatMap(section =>
    section.groups.flatMap(group =>
      group.entries.map(entry => {
        const { id, label, title, summary, description, aliases } = entry
        const body = Array.isArray(description) ? description.join(' ') : description
        const text = htmlToText(`${summary}<br>${body}`)
        const field = (weight: number, content: string) => {
          const words = toWords(content)
          return { weight, words: new Set(words), stems: new Set(words.map(stem)) }
        }
        return {
          id,
          label,
          path: [section.title, group.title].filter(Boolean).join(' › '),
          text,
          heading: ` ${toWords(title).join(' ')} | ${toWords(label).join(' ')} `,
          fields: [
            field(10, `${title} ${label}`),
            field(8, aliases.join(' ')),
            field(5, group.title ?? ''),
            field(3, `${section.title} ${htmlToText(summary)}`),
            field(1, text)
          ]
        }
      })
    )
  )
}

function getExcerpt(text: string, words: string[], stems: string[]): string[] {
  const last = words[words.length - 1]
  const matches = [...text.matchAll(/[\p{L}\p{M}\p{N}]+|%/gu)].filter(([word]) => {
    const normalized = plain(word)
    return stems.includes(stem(normalized)) || (last.length > 2 && normalized.startsWith(last))
  })
  if (!matches.length) return []
  // Prefer the first place where most of the searched words are close together.
  const variety = (from: number) =>
    new Set(
      matches
        .filter(m => m.index >= from && m.index < from + EXCERPT_LENGTH / 2)
        .map(m => stem(plain(m[0])))
    ).size
  const best = matches.reduce((a, b) => (variety(b.index) > variety(a.index) ? b : a))

  let start = Math.max(0, best.index - 30)
  if (start > 0) start = text.indexOf(' ', start) + 1
  if (start > best.index) start = best.index
  let end = Math.min(text.length, start + EXCERPT_LENGTH)
  if (end < text.length) {
    end = Math.max(text.lastIndexOf(' ', end), best.index + best[0].length)
  }

  const parts: string[] = []
  let position = start
  for (const match of matches) {
    const matchEnd = match.index + match[0].length
    if (match.index < start || matchEnd > end) continue
    parts.push(text.slice(position, match.index), match[0])
    position = matchEnd
  }
  parts.push(text.slice(position, end))
  if (start > 0) parts[0] = '…' + parts[0]
  if (end < text.length) parts[parts.length - 1] += '…'
  return parts
}

/**
 * Finds the questions that contain all searched words, best match first. If there are none,
 * those with at least half of the words. A match in the question, its label or its aliases
 * counts more than one in the answer.
 */
export function searchFaq(index: FaqSearchIndex, query: string): FaqSearchResult[] {
  const phrase = ` ${toWords(query).join(' ')} `
  const all = [...new Set(toWords(query))]
  const meaningful = all.filter(word => !StopWords.has(word))
  const words = meaningful.length ? meaningful : all
  if (!words.length) return []
  const stems = words.map(stem)

  const scores = index.map(({ fields }) =>
    words.map((word, i) => {
      // The last word may still be incomplete while typing.
      const isPrefix = i === words.length - 1 && word.length > 2
      return Math.max(
        ...fields.map(field => {
          if (field.stems.has(stems[i])) return field.weight
          if (isPrefix && [...field.words].some(w => w.startsWith(word))) return field.weight * 0.5
          return 0
        })
      )
    })
  )
  // Rare words say more about the question than common ones.
  const rarity = words.map((_, i) => {
    const count = scores.filter(score => score[i] > 0).length
    return Math.log(1 + index.length / Math.max(count, 1))
  })
  const ranked = index
    .map((entry, n) => ({
      entry,
      matched: scores[n].filter(score => score > 0).length,
      score:
        scores[n].reduce((sum, score, i) => sum + score * rarity[i], 0) *
        (entry.heading.includes(phrase) ? 2 : 1)
    }))
    .sort((a, b) => b.score - a.score)

  const complete = ranked.filter(({ matched }) => matched === words.length)
  const found = complete.length
    ? complete
    : ranked.filter(({ matched }) => matched > 0 && matched >= words.length / 2)
  return found.map(({ entry: { id, label, path, text } }) => ({
    id,
    label,
    path,
    excerpt: getExcerpt(text, words, stems)
  }))
}
