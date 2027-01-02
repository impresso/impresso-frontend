import type { Filter, FilterType, IImage } from '@/models'

/** A filter, with the labels of its values once they are loaded. */
export type FilterWithLabels = Filter & { items?: { label?: string }[] }

/** Fields of the automatic image classification, in the order they are shown. */
const ImageTypeFields = [
  { key: 'visualContent', filterType: 'imageVisualContent' },
  { key: 'technique', filterType: 'imageTechnique' },
  { key: 'communicationGoal', filterType: 'imageCommunicationGoal' },
  { key: 'visualContentType', filterType: 'imageContentType' }
] as const satisfies { key: string; filterType: FilterType }[]

export interface ImageTypeField {
  key: (typeof ImageTypeFields)[number]['key']
  /** The filter for this field. Its name is also the name of the field. */
  filterType: (typeof ImageTypeFields)[number]['filterType']
  label: string
  /** Original category name in the data, such as `human_rep_scene`. */
  value?: string
}

export const getImageTypeFields = ({
  imageTypes,
  imageTypeValues
}: Pick<IImage, 'imageTypes' | 'imageTypeValues'>): ImageTypeField[] =>
  ImageTypeFields.flatMap(({ key, filterType }) => {
    const label = imageTypes?.[key]
    return label ? [{ key, filterType, label, value: imageTypeValues?.[key] }] : []
  })

const isSelected = ({ filterType, label, value }: ImageTypeField, filters: FilterWithLabels[]) =>
  filters.some(
    ({ type, context, q, items }) =>
      type === filterType &&
      context !== 'exclude' &&
      // Links can contain the original name or the label.
      ([q].flat().some(selected => selected === value || selected === label) ||
        items?.some(item => item.label === label))
  )

/**
 * The fields to show on a card. The other fields say little about a region that is
 * probably not an image, so they are left out, unless the user filters by them:
 * then they explain why the image was found.
 */
export const getVisibleImageTypeFields = (
  fields: ImageTypeField[],
  filters: FilterWithLabels[] = []
): ImageTypeField[] => {
  const isNonImage = fields.some(
    ({ key, value }) => key === 'visualContent' && value === 'not_image'
  )
  return fields.filter(field => {
    if (field.key === 'visualContent') return isNonImage || field.label !== 'Image'
    return !isNonImage || isSelected(field, filters)
  })
}
