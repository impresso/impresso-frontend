import { ClientService } from '@feathersjs/feathers'
import { Filter, FindResponse, IImage as Image } from '../../models'

type OrderByParam = 'date' | '-date'
const OrderByParams = ['date', '-date'] satisfies OrderByParam[]
export const OrderByChoices: OrderByParam[] = Object.keys(OrderByParams) as OrderByParam[]

export interface FindQuery {
  similar_to_image_id?: string
  term?: string
  limit?: number
  offset?: number
  filters?: Filter[]
  order_by?: OrderByParam
  include_embeddings?: boolean
}

export type ImageService = Pick<
  ClientService<Image, unknown, unknown, FindResponse<Image>, { query: FindQuery }>,
  'find' | 'get'
>
