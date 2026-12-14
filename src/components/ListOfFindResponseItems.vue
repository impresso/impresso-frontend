<template>
  <List
    :items="serviceResponse.data"
    class="ListOfFindResponseItems"
    :paginationList="paginationForList"
    @change-page="paginationChangePageHandler"
    :hidePagination="paginationForList.totalRows < paginationForList.perPage"
  >
    <template #header>
      <slot name="beforeHeader"></slot>
      <slot name="header" :total="paginationForList.totalRows" :isLoading="isLoading">
        <div class="p-3 d-flex gap-2 justify-content-between align-items-center">
          <h5 class="m-0 font-size-inherit" v-html="props.title"></h5>
        </div>
      </slot>
      <slot name="afterHeader"></slot>
    </template>

    <template #default>
      <div :class="$props.itemsClass" style="min-height: 120px">
        <slot name="loading" :isLoading="isLoading">
          <LoadingBlock v-if="isLoading" :height="100" />
        </slot>
        <div
          v-if="serviceResponse.status === 'success' && serviceResponse.data.length === 0"
          class="p-3"
        >
          <Alert
            type="info"
            class="border border-info"
            :closable="false"
            v-html="listIsEmptyMessage"
          />
        </div>
        <div v-if="serviceResponse.status === 'error'" class="p-3">
          <Alert type="warning" :closable="false">
            <span v-html="props.errorLoadingItemsMessage"></span>
          </Alert>
        </div>
        <slot :items="serviceResponse.data" :isSuccess="serviceResponse.status === 'success'">
          <p
            v-if="serviceResponse.status === 'success'"
            v-html="
              $t(
                'numbers.itemsGeneric',
                { n: $n(serviceResponse.data.length) },
                serviceResponse.data.length
              )
            "
          />
        </slot>
      </div>
    </template>
  </List>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, toRaw, watch } from 'vue'
import type { FeathersError } from '@feathersjs/errors'
import List from './modules/lists/List.vue'
import LoadingBlock from './LoadingBlock.vue'
import Alert from 'impresso-ui-components/components/Alert.vue'
import { FeathersService } from '@feathersjs/feathers'
import { ServiceFindParams } from '@/services/types'

interface FindServiceWithPath<T> extends Pick<FeathersService<T>, 'find'> {
  name?: string
  path?: string
}

export interface GenericListPagination {
  total: number
  offset: number
  limit: number
}
/**
 * Emits 'items-rendered' after the DOM has been updated with the new items,
 * rather than the moment the fetch resolves. This makes it safe for consumers
 * to query the DOM immediately in the handler.
 */
const emit = defineEmits<{
  'page-changed': [newPage: number]
  'items-rendered': [items: any[], pagination: GenericListPagination]
}>()

export interface ListOfFindResponseItemsExposed {
  refresh: () => Promise<void>
  refreshFromFirstPage: () => Promise<void>
  /**
   * Update a single item of the current page in place, without refetching.
   * Handy to reflect changes made elsewhere (e.g. via PATCH) instantly.
   */
  updateItem?: (itemId: string | number, patch: Record<string, any>) => void
}

export interface ListOfFindResponseItemsProps<T> {
  fetchItemsWhenVisible?: boolean
  title?: string
  params?: ServiceFindParams
  orderBy?: string
  orderByOptions?: { label: string; value: string }[]
  errorLoadingItemsMessage?: string
  listIsEmptyMessage?: string
  service: FindServiceWithPath<T>
  itemsClass?: string
  currentPage?: number
  dataAccessor?: (data: T[]) => any[]
  paginationAccessor?: (
    data: T[],
    pagination: any,
    response?: any
  ) => { total: number; offset: number; limit: number }
}

const props = withDefaults(defineProps<ListOfFindResponseItemsProps<any>>(), {
  fetchItemsWhenVisible: true,
  title: '',
  errorLoadingItemsMessage: 'errorLoadingItems',
  listIsEmptyMessage: 'listIsEmpty',
  params: () => ({ query: { limit: 5, offset: 0 } }),
  itemsClass: 'p2',
  dataAccessor: (data: any[]) => data,
  paginationAccessor: (_data: any[], pagination: any) =>
    pagination ?? { total: 0, offset: 0, limit: 5 }
})

const error = ref<FeathersError | null>(null)

const serviceResponse = ref<{
  data: any[]
  pagination: { total: number; offset: number; limit: number }
  status: 'idle' | 'loading' | 'success' | 'error'
}>({
  status: 'idle',
  pagination: {
    total: 0,
    offset:
      props.currentPage != null
        ? (Math.max(1, props.currentPage) - 1) * (props.params?.query?.limit ?? 5)
        : (props.params?.query?.offset ?? 0),
    limit: props.params?.query?.limit ?? 5
  },
  data: []
})

const isLoading = computed(
  () => serviceResponse.value.status === 'loading' || serviceResponse.value.status === 'idle'
)

const paginationForList = computed(() => {
  if (!serviceResponse.value.pagination) {
    return {
      perPage: props.params?.query?.limit ?? 5,
      currentPage: 0,
      totalRows: serviceResponse.value?.data.length ?? 0
    }
  }
  return {
    perPage: serviceResponse.value.pagination.limit,
    currentPage:
      Math.floor(serviceResponse.value.pagination.offset / serviceResponse.value.pagination.limit) +
      1,
    totalRows: serviceResponse.value.pagination.total
  }
})

const paginationChangePageHandler = (newPage: number) => {
  console.debug('[ListOfFindResponseItems] paginationChangePageHandler', newPage)
  const newOffset = (newPage - 1) * serviceResponse.value.pagination.limit
  serviceResponse.value.pagination = {
    ...serviceResponse.value.pagination,
    offset: newOffset
  }
  emit('page-changed', newPage)
  fetchFindMethod()
}

let requestId = 0
onBeforeUnmount(() => {
  requestId += 1
})

const fetchFindMethod = async () => {
  if (!props.fetchItemsWhenVisible) return
  const currentRequest = ++requestId
  console.debug('[ListOfFindResponseItems] fetchFindMethod', props.service.path)

  serviceResponse.value = {
    data: [],
    status: 'loading',
    pagination: serviceResponse.value.pagination
  }

  const service = toRaw(props.service)

  try {
    const { data, pagination } = await service
      .find({
        ...props.params,
        query: {
          ...props.params?.query,
          offset: serviceResponse.value.pagination.offset,
          limit: serviceResponse.value.pagination.limit
        }
      })
      .then((response: any) => {
        const data = props.dataAccessor(response.data)
        const pagination = props.paginationAccessor(data, response.pagination, response)
        return { data, pagination }
      })

    if (currentRequest !== requestId) return
    console.info('[ListOfFindResponseItems] @success', props.service.path)
    serviceResponse.value = {
      data,
      status: 'success',
      pagination: pagination ?? serviceResponse.value.pagination
    }

    // Wait for Vue to flush DOM updates before notifying the parent.
    // This ensures consumers can safely query the DOM in the handler.
    await nextTick()
    emit('items-rendered', data, serviceResponse.value.pagination)
  } catch (err) {
    if (currentRequest !== requestId) return
    const feathersError = err as FeathersError
    console.error(
      '[ListOfFindResponseItems] Error',
      feathersError.message,
      feathersError.data,
      feathersError.code
    )
    error.value = feathersError
    serviceResponse.value = {
      data: [],
      status: 'error',
      pagination: serviceResponse.value.pagination
    }
  }
}

const refresh = async () => {
  await fetchFindMethod()
}

const refreshFromFirstPage = async () => {
  serviceResponse.value.pagination = {
    ...serviceResponse.value.pagination,
    offset: 0
  }
  await fetchFindMethod()
}

const updateItem = (itemId: string | number, patch: Record<string, any>) => {
  const index = serviceResponse.value.data.findIndex(item => String(item?.id) === String(itemId))
  if (index !== -1) {
    serviceResponse.value.data[index] = { ...serviceResponse.value.data[index], ...patch }
  }
}

defineExpose<ListOfFindResponseItemsExposed>({
  refresh,
  refreshFromFirstPage,
  updateItem
})

watch(
  () => props.fetchItemsWhenVisible,
  v => {
    if (v && serviceResponse.value.status === 'idle') {
      error.value = null
      serviceResponse.value = {
        data: [],
        status: 'loading',
        pagination: serviceResponse.value.pagination
      }
      console.debug(
        '[ListOfFindResponseItems] @fetchItemsWhenVisible is true, fetching:',
        props.service.path
      )
      fetchFindMethod()
    }
  },
  { immediate: true }
)

watch(
  () => props.service.path || props.service.name,
  () => {
    console.debug(
      '[ListOfFindResponseItems] Service changed, refetching:',
      props.service.path || props.service.name
    )
    fetchFindMethod()
  }
)

const paramsSignature = computed(() => JSON.stringify(props.params))
watch(
  () => props.currentPage,
  page => {
    if (page == null) return
    const offset = (Math.max(1, page) - 1) * serviceResponse.value.pagination.limit
    if (offset === serviceResponse.value.pagination.offset) return
    serviceResponse.value.pagination = { ...serviceResponse.value.pagination, offset }
    fetchFindMethod()
  }
)
watch(
  () => paramsSignature.value,
  () => {
    console.debug('[ListOfFindResponseItems] Params changed, refetching:', props.params)
    // A new result set has no page 3. Return to the first page, otherwise the
    // offset carried over from the previous filters can point past the end of
    // the new results and show an empty page.
    const previousOffset = serviceResponse.value.pagination.offset
    serviceResponse.value.pagination = {
      ...serviceResponse.value.pagination,
      offset: 0
    }
    if (previousOffset !== 0 && props.currentPage != null) emit('page-changed', 1)
    fetchFindMethod()
  }
)
</script>
