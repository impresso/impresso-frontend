import type { MediaSource } from '@/models/generated/canonical'

export type ArticleSegmentation = 'available' | 'notAvailable' | 'unknown'

/**
 * Whether the pages of a newspaper are split into articles and other content items, or each
 * page is one content item. The metadata call this `olr` (optical layout recognition).
 *
 * Undefined if the question does not apply (radio), or if the properties are not loaded.
 */
export const getArticleSegmentation = (
  mediaSource?: Pick<MediaSource, 'type' | 'properties'>
): ArticleSegmentation | undefined => {
  if (mediaSource?.type !== 'newspaper' || !Array.isArray(mediaSource.properties)) return undefined

  const olr = mediaSource.properties.find(({ id }) => id === 'olr')?.value
  if (olr === 'y') return 'available'
  if (olr === 'n') return 'notAvailable'
  return 'unknown'
}
