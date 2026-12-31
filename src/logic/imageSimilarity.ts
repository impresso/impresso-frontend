import type { Filter, IImage } from '@/models'
import FilterFactory from '@/models/FilterFactory'

/**
 * Embedding models that can be used to find similar images. The values are the
 * model tags used by the API as the prefix of image embeddings
 * (`<model>:<base64 vector>`).
 */
export const ImageSimilarityModels = ['dinov2-1024', 'openclip-768', 'siglip2-768'] as const
export type ImageSimilarityModel = (typeof ImageSimilarityModels)[number]

/** The model the API uses for `similar_to_image_id`. */
export const DefaultImageSimilarityModel: ImageSimilarityModel = 'dinov2-1024'

export const toImageSimilarityModel = (value: unknown): ImageSimilarityModel =>
  ImageSimilarityModels.find(model => model === value) ?? DefaultImageSimilarityModel

/**
 * Builds the filter that finds the images closest to the given image in the
 * embedding space of the given model.
 * Returns `undefined` if the image has no embedding for this model.
 */
export const buildSimilarImagesFilter = (
  image: Pick<IImage, 'embeddings'>,
  model: ImageSimilarityModel,
  limit: number
): Filter | undefined => {
  const embedding = image.embeddings?.find(value => value.startsWith(`${model}:`))
  if (embedding == null) return undefined
  // The optional suffix is the number of nearest neighbours to retrieve.
  return FilterFactory.create({ type: 'embedding', q: `${embedding}:${limit}` })
}

/** Models that compare images with a text. DINOv2 only knows images. */
export const ImageDescriptionModels = [
  'siglip2-768',
  'openclip-768'
] as const satisfies ImageSimilarityModel[]
export type ImageDescriptionModel = (typeof ImageDescriptionModels)[number]

/**
 * SigLIP 2 also understands German and French descriptions. OpenCLIP often finds images
 * that contain the words of the description instead.
 */
export const DefaultImageDescriptionModel: ImageDescriptionModel = 'siglip2-768'

export const toImageDescriptionModel = (value: unknown): ImageDescriptionModel =>
  ImageDescriptionModels.find(model => model === value) ?? DefaultImageDescriptionModel

/**
 * Number of nearest neighbours to retrieve for a description. The API applies it to each
 * of the two parts of the image index, so that 50 returns the 100 best matches.
 */
export const ImageDescriptionLimit = 50
