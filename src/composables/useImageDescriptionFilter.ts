import type { Filter } from '@/models'
import FilterFactory from '@/models/FilterFactory'
import { ImageDescriptionLimit } from '@/logic/imageSimilarity'
import type { ImageDescriptionModel } from '@/logic/imageSimilarity'
import { embedderTextTool } from '@/services'

export interface ImageDescriptionQuery {
  text: string
  model: ImageDescriptionModel
}

export function useImageDescriptionFilter() {
  let last: { key: string; embedding: string } | undefined

  /**
   * Returns the filter that finds the images closest to a description. The last embedding
   * is kept, because it stays the same when the page or the other filters change.
   */
  const fetchImageDescriptionFilter = async ({
    text,
    model
  }: ImageDescriptionQuery): Promise<Filter> => {
    const key = `${model}:${text}`
    if (last?.key !== key) {
      const { embedding } = await embedderTextTool.create({
        searchTarget: 'multimodal',
        model,
        text
      })
      last = { key, embedding }
    }
    return FilterFactory.create({
      type: 'embedding',
      q: `${last.embedding}:${ImageDescriptionLimit}`
    })
  }

  return { fetchImageDescriptionFilter }
}
