import messages from '@/i18n/messages'

type Translate = (key: string) => string

/** What a list can be ordered by: the criteria with a text in `sort` of the shared messages. */
export type OrderByCriterion = keyof typeof messages.en.sort

export interface OrderByOption<T extends string = string> {
  value: T
  text: string
}

/**
 * Text of an entry in an order menu, for example "Publication date (newest first)".
 * It says what comes first, instead of "ascending" or an arrow.
 */
export const orderByLabel = (
  t: Translate,
  criterion: OrderByCriterion,
  descending: boolean
): string =>
  `${t(`sort.${criterion}.label`)} (${t(`sort.${criterion}.${descending ? 'desc' : 'asc'}`)})`

/**
 * Entries of an order menu for `order_by` values, where a leading "-" means descending.
 * The direction is left out for a criterion that is offered in one direction only.
 *
 * @param criteria - the criterion of a value, where the two have different names
 */
export const orderByOptions = <T extends string>(
  t: Translate,
  values: readonly T[],
  criteria: Record<string, OrderByCriterion> = {}
): OrderByOption<T>[] =>
  values.map(value => {
    const name = value.replace(/^-/, '')
    const criterion = criteria[name] ?? (name as OrderByCriterion)
    const hasBothDirections = [name, `-${name}`].every(v =>
      (values as readonly string[]).includes(v)
    )
    return {
      value,
      text: hasBothDirections
        ? orderByLabel(t, criterion, value.startsWith('-'))
        : t(`sort.${criterion}.label`)
    }
  })
