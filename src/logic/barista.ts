import { migrateDeprecatedFilter } from '@/logic/filters'
import type { Filter } from '@/models'
import type { BaristaRequest } from '@/services/types/barista'

/** Separates the message shown in the chat from extra content kept behind a disclosure */
export const ExtraContentSeparator = '---'

type BaristaFilters = NonNullable<NonNullable<BaristaRequest['searchQuery']>['filters']>

/** Barista still calls the media source filter `newspaper`. */
export const toBaristaFilters = (filters: Filter[]): BaristaFilters =>
  filters.map(filter =>
    filter.type === 'mediaSource' ? { ...filter, type: 'newspaper' } : filter
  ) as BaristaFilters

export const fromBaristaFilters = (filters: unknown[]): Filter[] =>
  (filters as Filter[]).map(migrateDeprecatedFilter)
