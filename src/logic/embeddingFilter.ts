import type { Filter } from '@/models'

/** Prefix of the label of an embedding filter that was created from a content item. */
const ContentItemLabelPrefix = 'content-item/'

/** Label that tells which content item an embedding filter is based on. */
export const toContentItemLabel = (contentItemId: string): string =>
  `${ContentItemLabelPrefix}${contentItemId}`

export interface EmbeddingFilterDescription {
  /** ID of the content item whose vector is used, if the filter was created from one. */
  contentItemId?: string
  /** The text the vector was computed from (may be shortened), if the filter was created from one. */
  text?: string
  /** The vector as sent to the API: `<model>-<dimensions>:<base64>`. */
  vector: string
  /** Name of the model, e.g. `gte`. */
  model?: string
  /** Number of dimensions of the vector, e.g. 768. */
  dimensions?: number
}

/**
 * Describes what an `embedding` filter is based on, from its label and the prefix of its vector.
 * Filters created before labels existed have neither a content item ID nor a text.
 */
export const describeEmbeddingFilter = ({
  label,
  q
}: Pick<Filter, 'label' | 'q'>): EmbeddingFilterDescription => {
  const vector = String((Array.isArray(q) ? q[0] : q) ?? '')
  const [, model, dimensions] = vector.match(/^([^:]+)-(\d+):/) ?? []
  const name = label?.trim()
  const isContentItem = name?.startsWith(ContentItemLabelPrefix)

  return {
    contentItemId: isContentItem
      ? name.slice(ContentItemLabelPrefix.length) || undefined
      : undefined,
    text: isContentItem ? undefined : name || undefined,
    vector,
    model,
    dimensions: dimensions ? Number(dimensions) : undefined
  }
}
