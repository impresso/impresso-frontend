import type { ContentItem } from '@/models/generated/canonical/contentItem'

/** What a citation needs to know about a content item. */
export interface CitationData {
  id: string
  title?: string
  /** Name of the newspaper, magazine or radio programme. */
  mediaName: string
  /** Name of the institution that provides the item. */
  providerName: string
  /** ISO date, in UTC like everywhere else in the app. */
  date?: string
  pages: number[]
  url: string
  /** Sound recordings are not digitised by the provider and have no pages. */
  isAudio: boolean
  /** Day on which the item was consulted. Left out of captions, which are not updated. */
  accessedOn?: Date
}

export const PlatformName = 'Impresso – Media Monitoring of the Past'

const Months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
]

type CalendarDay = { year: number; month: number; day: number }

/**
 * The calendar day as written in the ISO date. It isn't converted to a `Date`: read in
 * local time, midnight UTC is the day before for readers west of Greenwich.
 */
const parseDay = (isoDate?: string): CalendarDay | undefined => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate ?? '')
  if (!match) return undefined
  const [year, month, day] = match.slice(1).map(Number)
  return month >= 1 && month <= 12 ? { year, month, day } : undefined
}

const toLocalDay = (date: Date): CalendarDay => ({
  year: date.getFullYear(),
  month: date.getMonth() + 1,
  day: date.getDate()
})

const formatDay = ({ year, month, day }: CalendarDay) => `${day} ${Months[month - 1]} ${year}`

const formatIsoDay = ({ year, month, day }: CalendarDay) =>
  [year, String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-')

/** Page numbers with consecutive pages joined: [1, 2, 3, 5] is "1–3, 5". */
const formatPages = (pages: number[], dash: string): string => {
  const ranges: [number, number][] = []
  const sorted = [...new Set(pages)].sort((a, b) => a - b)
  for (const page of sorted) {
    const last = ranges[ranges.length - 1]
    if (last && page === last[1] + 1) last[1] = page
    else ranges.push([page, page])
  }
  return ranges.map(([from, to]) => (from === to ? from : `${from}${dash}${to}`)).join(', ')
}

const withFullStop = (text: string) => (/[.!?…]$/.test(text) ? text : `${text}.`)

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const getProviderSentence = ({ providerName, isAudio }: CitationData) =>
  providerName ? withFullStop(`${isAudio ? 'Provided' : 'Digitised'} by ${providerName}`) : ''

export const getCitationData = (
  contentItem: ContentItem,
  names: Pick<CitationData, 'mediaName' | 'providerName' | 'url'>
): CitationData => ({
  ...names,
  id: contentItem.id,
  title: contentItem.text?.title?.trim() || undefined,
  date: contentItem.meta?.date,
  pages: (contentItem.facsimile?.pages ?? [])
    .map(page => page.number)
    .filter((number): number is number => number != null),
  isAudio: contentItem.meta?.sourceMedium === 'audio'
})

/**
 * The reference as HTML, for example:
 * “Title.” <i>L'Impartial</i>, 9 June 1920, p. 8. Digitised by Swiss National Library.
 * Accessed via Impresso – Media Monitoring of the Past, 30 December 2026. https://…
 */
export const formatCitationHtml = (data: CitationData): string => {
  const day = parseDay(data.date)
  const pages = formatPages(data.pages, '–')
  const source = [
    data.mediaName && `<i>${escapeHtml(data.mediaName)}</i>`,
    day && formatDay(day),
    pages && `${/[–,]/.test(pages) ? 'pp.' : 'p.'} ${pages}`
  ].filter(Boolean)
  const accessed = [PlatformName, data.accessedOn && formatDay(toLocalDay(data.accessedOn))]

  return [
    data.title && `“${escapeHtml(withFullStop(data.title))}”`,
    source.length > 0 && `${source.join(', ')}.`,
    escapeHtml(getProviderSentence(data)),
    `Accessed via ${accessed.filter(Boolean).join(', ')}.`,
    escapeHtml(data.url)
  ]
    .filter(Boolean)
    .join(' ')
}

const BibtexEscapes: Record<string, string> = {
  '\\': '\\textbackslash{}',
  '{': '\\textbraceleft{}',
  '}': '\\textbraceright{}',
  '~': '\\textasciitilde{}',
  '^': '\\textasciicircum{}'
}

const escapeBibtex = (text: string) =>
  text.replace(/\s+/g, ' ').replace(/[\\{}~^&%$#_]/g, char => BibtexEscapes[char] ?? `\\${char}`)

/**
 * The reference as a BibTeX entry. The content item id is the key, so that keys are unique.
 * The provider is named in the note, because it isn't the publisher of the source.
 */
export const formatCitationBibtex = (data: CitationData): string => {
  const day = parseDay(data.date)
  const note = [
    getProviderSentence(data),
    `Accessed via ${PlatformName}.`,
    `Content item ID: ${data.id}`
  ]
  const mediaName = escapeBibtex(data.mediaName)

  const fields: [string, string | number | undefined | false][] = [
    // the inner braces keep the capital letters of the title
    ['title', data.title && `{{${escapeBibtex(data.title)}}}`],
    data.isAudio
      ? ['howpublished', mediaName && `{Radio broadcast, ${mediaName}}`]
      : ['journal', mediaName && `{${mediaName}}`],
    ['year', day && `{${day.year}}`],
    // the month is one of the names defined by BibTeX, so it has no braces
    ['month', day && Months[day.month - 1].slice(0, 3).toLowerCase()],
    ['day', day && `{${day.day}}`],
    ['pages', data.pages.length > 0 && `{${formatPages(data.pages, '--')}}`],
    ['url', `{${data.url}}`],
    ['urldate', data.accessedOn && `{${formatIsoDay(toLocalDay(data.accessedOn))}}`],
    ['note', `{${escapeBibtex(note.filter(Boolean).join(' '))}}`]
  ]
  const lines = fields.filter(([, value]) => value).map(([name, value]) => `  ${name} = ${value}`)

  return `@${data.isAudio ? 'misc' : 'article'}{${data.id},\n${lines.join(',\n')}\n}`
}
