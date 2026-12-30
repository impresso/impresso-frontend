import { ClientService } from '@feathersjs/feathers'
import { BaseFind } from '../../models/generated/deprecated/internalApi'
import { DataProvider } from '../../models/generated/canonical'
import { ServiceFindParams } from '.'

interface FindResponse<T> extends Omit<BaseFind, 'data'> {
  data: T[]
}

export type DataProvidersService = Pick<
  ClientService<DataProvider, unknown, unknown, FindResponse<DataProvider>, ServiceFindParams>,
  'find' | 'get'
>
