import type { Filter } from '@/models'
import { buildSimilarImagesFilter } from '@/logic/imageSimilarity'
import type { ImageSimilarityModel } from '@/logic/imageSimilarity'
import { images as imagesService } from '@/services'

export interface SimilarImagesQuery {
  imageId: string
  model: ImageSimilarityModel
  /** Number of nearest neighbours to retrieve. */
  limit: number
}

export function useSimilarImagesFilter() {
  /**
   * Loads the embedding of an image and returns the filter that finds similar images,
   * or `undefined` if the image has no embedding for the model.
   */
  const fetchSimilarImagesFilter = async ({
    imageId,
    model,
    limit
  }: SimilarImagesQuery): Promise<Filter | undefined> => {
    const image = await imagesService.get(imageId, { query: { include_embeddings: true } })
    return buildSimilarImagesFilter(image, model, limit)
  }

  return { fetchSimilarImagesFilter }
}
