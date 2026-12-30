/** Orders of the media sources in the Corpus overview. */
export const SourcesOrders = [
  'firstDate',
  '-firstDate',
  'lastDate',
  '-lastDate',
  'title',
  '-title',
  '-contentItems'
] as const

export type SourcesOrder = (typeof SourcesOrders)[number]

export const DefaultSourcesOrder: SourcesOrder = 'firstDate'

export const toSourcesOrder = (value: unknown): SourcesOrder =>
  SourcesOrders.find(order => order === value) ?? DefaultSourcesOrder

interface Source {
  dateRange: [Date, Date]
  value: number
  label?: string
}

const compareTitles = (a: Source, b: Source) =>
  (a.label ?? '').localeCompare(b.label ?? '', undefined, { numeric: true })
const compareFirstDates = (a: Source, b: Source) => +a.dateRange[0] - +b.dateRange[0]
const compareLastDates = (a: Source, b: Source) => +a.dateRange[1] - +b.dateRange[1]

const comparators: Record<SourcesOrder, (a: Source, b: Source) => number> = {
  firstDate: compareFirstDates,
  '-firstDate': (a, b) => compareFirstDates(b, a),
  lastDate: compareLastDates,
  '-lastDate': (a, b) => compareLastDates(b, a),
  title: compareTitles,
  '-title': (a, b) => compareTitles(b, a),
  '-contentItems': (a, b) => b.value - a.value
}

/** Returns a sorted copy. Sources with the same value are listed by title. */
export const sortSources = <T extends Source>(sources: T[], order: SourcesOrder): T[] =>
  [...sources].sort((a, b) => comparators[order](a, b) || compareTitles(a, b))
