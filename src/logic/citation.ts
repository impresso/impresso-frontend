import type { ContentItem } from '@/models/generated/canonical/contentItem'

export const ImpressoPlatformName = 'Impresso – Media Monitoring of the Past'

const MonthNames = [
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
const BibtexMonths = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec'
]

export interface CitationData {
  id: string
  title?: string
  /** Newspaper title or radio programme */
  mediaName: string
  /** Partner institution holding the digitised source */
  partnerName?: string
  date?: Date
  pages: number[]
  url: string
  isBroadcast: boolean
  accessDate: Date
  /** ISO 639-1 code */
  language?: string
}

export const isBroadcast = (contentItem: ContentItem): boolean =>
  contentItem.meta?.sourceType?.startsWith('radio') ?? false

export const parseCitationDate = (value?: string): Date | undefined => {
  if (!value) return undefined
  const date = new Date(value)
  return isNaN(date.getTime()) ? undefined : date
}

/** "9 June 1920". Source dates are UTC midnight, so UTC getters avoid an off-by-one day. */
export const formatCitationDate = (date: Date): string =>
  `${date.getUTCDate()} ${MonthNames[date.getUTCMonth()]} ${date.getUTCFullYear()}`

const toIsoDate = (date: Date): string => date.toISOString().slice(0, 10)

const isConsecutive = (pages: number[]) => pages.every((p, i) => i === 0 || p === pages[i - 1] + 1)

/** "p. 8", "pp. 7–8" or "pp. 3, 7" */
export const formatPages = (pages: number[], rangeSeparator = '–'): string => {
  if (pages.length === 0) return ''
  if (pages.length === 1) return `p. ${pages[0]}`
  const value =
    pages.length > 1 && isConsecutive(pages)
      ? `${pages[0]}${rangeSeparator}${pages[pages.length - 1]}`
      : pages.join(', ')
  return `pp. ${value}`
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const endsWithPunctuation = (value: string) => /[.!?…]$/.test(value)

/** "Digitised by Swiss National Library." for newspapers, the archive name for broadcasts. */
const providerStatement = ({ partnerName, isBroadcast }: CitationData): string => {
  if (!partnerName) return ''
  return isBroadcast ? `${partnerName}.` : `Digitised by ${partnerName}.`
}

/**
 * “Title.” <i>L’Impartial</i>, 9 June 1920, p. 8. Digitised by Swiss National Library.
 * Accessed via Impresso – Media Monitoring of the Past. https://…
 */
export const formatCitationHtml = (data: CitationData): string => {
  const parts: string[] = []
  if (data.title) {
    const title = data.title.trim()
    parts.push(`“${escapeHtml(title)}${endsWithPunctuation(title) ? '' : '.'}”`)
  }
  const source = [
    data.mediaName ? `<i>${escapeHtml(data.mediaName)}</i>` : '',
    data.date ? formatCitationDate(data.date) : '',
    data.isBroadcast ? '' : formatPages(data.pages)
  ]
    .filter(Boolean)
    .join(', ')
  if (source) parts.push(`${source}.`)

  const provider = providerStatement(data)
  if (provider) parts.push(escapeHtml(provider))
  parts.push(`Accessed via ${escapeHtml(ImpressoPlatformName)}.`)

  const url = escapeHtml(data.url)
  parts.push(`<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`)
  return parts.join(' ')
}

const escapeBibtex = (value: string): string =>
  value.replace(/\\/g, '\\textbackslash{}').replace(/([{}&%$#_])/g, '\\$1')

export const formatCitationBibtex = (data: CitationData): string => {
  const fields: [string, string][] = []
  if (data.title) fields.push(['title', `{${escapeBibtex(data.title.trim())}}`])
  if (data.isBroadcast) {
    const howPublished = ['Radio broadcast', data.mediaName].filter(Boolean).join(', ')
    fields.push(['howpublished', `{${escapeBibtex(howPublished)}}`])
  } else if (data.mediaName) {
    fields.push(['journal', `{${escapeBibtex(data.mediaName)}}`])
  }
  if (data.date) {
    fields.push(['year', `{${data.date.getUTCFullYear()}}`])
    fields.push(['month', BibtexMonths[data.date.getUTCMonth()]])
    fields.push(['day', `{${data.date.getUTCDate()}}`])
  }
  if (!data.isBroadcast && data.pages.length) {
    fields.push(['pages', `{${formatPages(data.pages, '--').replace(/^pp?\. /, '')}}`])
  }
  fields.push(['url', `{${data.url}}`])
  fields.push(['urldate', `{${toIsoDate(data.accessDate)}}`])
  const note = [providerStatement(data), `Accessed via ${ImpressoPlatformName}.`]
    .filter(Boolean)
    .join(' ')
  fields.push(['note', `{${escapeBibtex(note)}}`])

  const entryType = data.isBroadcast ? 'misc' : 'article'
  const body = fields.map(([key, value]) => `  ${key} = ${value}`).join(',\n')
  return `@${entryType}{${data.id},\n${body}\n}`
}

/**
 * `<meta name>` → `content` pairs read by the Zotero Connector ("Save to Zotero").
 * Zotero's Embedded Metadata translator maps `citation_*` (Highwire) tags to common fields
 * and copies every `z.<field>` tag verbatim to the Zotero item. `citation_journal_title`
 * is avoided on purpose: it would force the "Journal Article" type.
 */
export const getZoteroMetaTags = (data: CitationData): Record<string, string> => {
  const tags: Record<string, string> = {
    'z.itemType': data.isBroadcast ? 'radioBroadcast' : 'newspaperArticle',
    citation_public_url: data.url,
    'z.extra': [providerStatement(data), `Accessed via ${ImpressoPlatformName}.`]
      .filter(Boolean)
      .join(' ')
  }
  if (data.title) tags.citation_title = data.title.trim()
  if (data.mediaName) {
    tags[data.isBroadcast ? 'z.programTitle' : 'z.publicationTitle'] = data.mediaName
  }
  if (data.date) tags.citation_date = toIsoDate(data.date)
  if (data.partnerName) tags['z.archive'] = data.partnerName
  if (data.language) tags.citation_language = data.language
  if (!data.isBroadcast && data.pages.length) {
    tags['z.pages'] = formatPages(data.pages, '-').replace(/^pp?\. /, '')
  }
  return tags
}
