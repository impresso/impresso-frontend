const TypesWithUntitledMessage = [
  'ad',
  'ar',
  'ob',
  'death_notice',
  'weather',
  'w',
  'section',
  'page',
  'picture',
  'ch',
  'chapter',
  'rb',
  'rbe',
  'dsc',
  'ent'
]

/**
 * Message key of the heading for a content item without a title, for example
 * "Untitled advertisement". Types that don't name a single item, such as "tables"
 * or "unclassified items", get the general "Untitled content item".
 */
export const getUntitledMessageKey = (itemType?: string): string =>
  `untitledContentItem.${
    itemType && TypesWithUntitledMessage.includes(itemType) ? itemType : 'default'
  }`
