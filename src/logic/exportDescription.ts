/**
 * Helpers to compose a human-readable description for a background job
 * (typically a CSV export) from the search filters that produced it.
 *
 * The goal is to avoid the misleading default ("All of Impresso") when we
 * actually have filters applied, and to produce a text description
 * synchronously at export time - so the description is guaranteed to be
 * accurate even if the on-screen `SearchQuerySummary` hasn't updated yet.
 */
import messages from '@/i18n/messages'
import { describeEmbeddingFilter } from '@/logic/embeddingFilter'
import { NumericRangeFacets } from '@/logic/facets'
import { getEnglishMonthName } from '@/logic/months'
import type { Filter } from '@/models'
import { getDataProviderLabel } from '@/services/local/dataProviders'
import { includes } from '@/util/fn.js'

interface FilterItemLike {
  id?: string | number
  uid?: string
  name?: string
  title?: string
  label?: string
  excerpt?: { w: string }[]
}

type FilterLike = Pick<Filter, 'type' | 'q' | 'op' | 'precision' | 'context' | 'label'> & {
  /** What the values of the filter stand for, if already loaded. */
  items?: unknown[]
}

const MAX_DESCRIPTION_LENGTH = 1000
const MAX_VALUES_PER_FILTER = 3
const MAX_TEXT_LENGTH = 100

/** Filters that the app adds itself: they mean nothing to the user. */
const ImplicitFilterTypes = ['hasTextContents']

const FilterTypeLabels: Record<string, string> = {
  string: 'query',
  title: 'title',
  mention: 'mention',
  type: 'content type',
  isFront: 'front page',
  contentLength: 'content length',
  ocrQuality: 'OCR quality',
  source: 'source',
  sourceType: 'source type',
  sourceMedium: 'source medium',
  newspaper: 'newspaper',
  mediaSource: 'media source',
  partner: 'partner',
  daterange: 'date range',
  year: 'year',
  month: 'month',
  collection: 'collection',
  person: 'person',
  location: 'location',
  language: 'language',
  country: 'country',
  copyright: 'copyright',
  nag: 'named entity',
  organisation: 'organisation',
  page: 'page',
  textReuseCluster: 'text reuse cluster',
  textReuseClusterSize: 'text reuse cluster size',
  textReuseClusterLexicalOverlap: 'text reuse lexical overlap',
  textReuseClusterDayDelta: 'text reuse day delta',
  topic: 'topic',
  issue: 'issue',
  embedding: 'similar to',
  permissionExplore: 'web app access',
  permissionGetTranscript: 'transcript access',
  permissionGetImage: 'facsimile access',
  uid: 'item'
}

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })

function toArray(value: unknown): string[] {
  return [value ?? []]
    .flat()
    .map(String)
    .filter(v => v !== '')
}

function formatValues(values: string[], op?: string): string {
  const separator = op === 'AND' ? ' and ' : ' or '
  const hidden = values.length - MAX_VALUES_PER_FILTER
  if (hidden <= 0) return values.join(separator)
  return `${values.slice(0, MAX_VALUES_PER_FILTER).join(separator)} +${hidden} more`
}

function formatDate(value: string): string {
  const date = new Date(value)
  return isNaN(date.getTime()) ? value : dateFormat.format(date)
}

function formatDateRange(range: string): string {
  const [from, to] = range.split(' TO ').map(s => s.replace(/[[\]"']/g, '').trim())
  return to ? `${formatDate(from)} to ${formatDate(to)}` : range
}

function getItemName({ name, title, label, excerpt }: FilterItemLike): string | undefined {
  return name || title || label || excerpt?.map(({ w }) => w).join(' · ')
}

/** The name of a filter value, or the value itself as long as its name is not known. */
function getValueName({ type, items = [] }: FilterLike, value: string): string {
  if (type === 'month') return getEnglishMonthName(value)
  if (type === 'daterange') return formatDateRange(value)
  if (type === 'partner') return getDataProviderLabel({ id: value })

  const buckets: Record<string, Record<string, string>> = messages.en.buckets
  const bucketName = buckets[type]?.[value]
  if (bucketName) return bucketName

  const item = items.find(
    (i): i is FilterItemLike =>
      i != null &&
      typeof i === 'object' &&
      [(i as FilterItemLike).id, (i as FilterItemLike).uid].some(id => String(id) === value)
  )
  return (item && getItemName(item)) || value
}

function shorten(text: string): string {
  return text.length > MAX_TEXT_LENGTH ? `${text.slice(0, MAX_TEXT_LENGTH)}…` : text
}

/** The value of an embedding filter is a long vector, so only its origin is given. */
function describeEmbedding(filter: FilterLike): string {
  const { contentItemId, text } = describeEmbeddingFilter(filter)
  return shorten(contentItemId ?? text ?? 'an unnamed text or image')
}

function describeFilter(filter: FilterLike): string {
  const label = FilterTypeLabels[filter.type] ?? filter.type
  const prefix = filter.context === 'exclude' ? `not ${label}` : label
  if (filter.type === 'embedding') return `${prefix}: ${describeEmbedding(filter)}`

  const values = toArray(filter.q)
  if (values.length === 0) return prefix
  if (includes(NumericRangeFacets, filter.type) && values.length === 2) {
    return `${prefix}: ${values.join(' to ')}`
  }
  const names = values.map(value => getValueName(filter, value))
  return `${prefix}: ${formatValues(names, filter.op)}`
}

const countContentItems = (n: number, kind = ''): string =>
  `${n.toLocaleString('en-US')} ${kind}content ${n === 1 ? 'item' : 'items'}`

export interface BuildExportDescriptionInput {
  filters?: FilterLike[]
  totalRows?: number
  selectedCount?: number
  prefix?: string
}

/**
 * Compose a plain-text description for an export job.
 *
 * Examples:
 * - "Export of 12 selected content items"
 * - "Search export - all published content (no filters)"
 * - "Search export - date range: Jan 1, 1926 to Dec 31, 1927; language: French or German (25 content items)"
 */
export function buildExportDescription({
  filters = [],
  totalRows,
  selectedCount,
  prefix = 'Search export'
}: BuildExportDescriptionInput): string {
  const parts: string[] = []
  const userFilters = filters.filter(
    f => typeof f?.type === 'string' && !ImplicitFilterTypes.includes(f.type)
  )

  if (selectedCount && selectedCount > 0) {
    parts.push(`Export of ${countContentItems(selectedCount, 'selected ')}`)
  } else if (!userFilters.length) {
    parts.push(`${prefix} - all published content (no filters applied)`)
  } else {
    const descriptions = userFilters.map(describeFilter)
    parts.push(`${prefix} - ${descriptions.join('; ')}`)
  }

  if (typeof totalRows === 'number' && totalRows >= 0 && !selectedCount) {
    parts.push(`(${countContentItems(totalRows)})`)
  }

  return parts.join(' ').slice(0, MAX_DESCRIPTION_LENGTH)
}
