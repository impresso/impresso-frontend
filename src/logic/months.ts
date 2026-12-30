/** Languages in which month names are recognised, following the main languages of the corpus. */
const MonthNameLanguages = ['en', 'fr', 'de', 'lb', 'it'] as const
const MinNameLength = 3

/** Values of the `month` filter: "1" (January) to "12" (December). */
export const Months: readonly string[] = Array.from({ length: 12 }, (_, i) => String(i + 1))

const getMonthNames = (language: string): string[] => {
  const format = new Intl.DateTimeFormat(language, { month: 'long', timeZone: 'UTC' })
  return Months.map((_, i) => format.format(new Date(Date.UTC(2000, i, 1))))
}

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()

const normalizedNames = MonthNameLanguages.map(language => getMonthNames(language).map(normalize))
const englishNames = getMonthNames('en')

/**
 * Months matching a typed number ("3", "03") or the beginning of a month name ("mar", "März").
 */
export const findMonths = (text: string): string[] => {
  const query = normalize(text)
  if (/^\d{1,2}$/.test(query)) return Months.filter(month => month === String(Number(query)))
  if (query.length < MinNameLength) return []
  return Months.filter((_, i) => normalizedNames.some(names => names[i].startsWith(query)))
}

/** Valid months of a filter value, without repetitions and in calendar order. */
export const toMonths = (q?: string | string[] | null): string[] => {
  const values = new Set([q ?? []].flat().map(value => String(Number(value))))
  return Months.filter(month => values.has(month))
}

export const getEnglishMonthName = (month: string): string =>
  englishNames[Number(month) - 1] ?? month
