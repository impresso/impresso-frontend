<template>
  <i-layout-section :collapsible="collapsible" :width="width">
    <template #header>
      <ul class="nav nav-pills mx-2 mt-1">
        <li class="nav-item active">
          <span class="nav-link">{{ title }}</span>
        </li>
      </ul>
    </template>

    <ListOfFindResponseItems
      ref="listRef"
      :service="service"
      :params="listParams"
      :listIsEmptyMessage="listIsEmptyMessage"
      :errorLoadingItemsMessage="errorLoadingItemsMessage"
    >
      <template #header="{ total, isLoading }">
        <div class="p-3">
          <BSearchInputForm
            :modelValue="searchTerm"
            :placeholder="searchPlaceholder"
            :searchButtonLabel="searchButtonLabel"
            :required="false"
            @submit="handleSubmitSearchTerm"
          />
        </div>
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 pb-3">
          <h5 class="m-0 font-size-inherit">
            <slot name="count" :total="total || 0" :isLoading="isLoading">
              <span v-html="$t('numbers.itemsGeneric', { n: $n(total || 0) }, total || 0)"></span>
            </slot>
          </h5>
          <div v-if="orderByOptions.length" class="d-flex align-items-center gap-2">
            <span class="small-caps">{{ $t('sortBy') }}</span>
            <BDropdown size="sm" variant="outline-primary" right>
              <template #button-content>
                {{ currentOrderByLabel }}
              </template>
              <BDropdownItem
                v-for="option in orderByOptions"
                :key="option.value"
                @click="orderBy = option.value"
              >
                {{ option.text }}
              </BDropdownItem>
            </BDropdown>
          </div>
        </div>
      </template>

      <template #default="{ items = [], isSuccess }">
        <slot :items="items" :isSuccess="isSuccess"></slot>
      </template>
    </ListOfFindResponseItems>
  </i-layout-section>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import ListOfFindResponseItems from './ListOfFindResponseItems.vue'
import type {
  ListOfFindResponseItemsExposed,
  ListOfFindResponseItemsProps
} from './ListOfFindResponseItems.vue'
import BSearchInputForm from './legacy/bootstrap/BSearchInputForm.vue'
import type { OrderByOption } from '@/logic/orderBy'

export interface ListOfFindResponseItemsSidebarProps {
  /** The service to list, any Feathers service whose `find` accepts a `term`. */
  service: ListOfFindResponseItemsProps<any>['service']
  /** Label of the nav pill in the header of the section. */
  title: string
  searchPlaceholder?: string
  /** Accessible name of the search button, which only shows an icon. */
  searchButtonLabel?: string
  listIsEmptyMessage?: string
  errorLoadingItemsMessage?: string
  /**
   * Sort options of the dropdown, as `order_by` values. Without them there is no
   * dropdown, for a service that sorts its results itself.
   */
  orderByOptions?: OrderByOption[]
  /** Additional query parameters of the service. Keep the object constant: a new one reloads the list. */
  query?: Record<string, unknown>
  /** Items per page. */
  limit?: number
  collapsible?: boolean
  width?: string
}

const props = withDefaults(defineProps<ListOfFindResponseItemsSidebarProps>(), {
  searchPlaceholder: '',
  searchButtonLabel: 'Search',
  listIsEmptyMessage: '',
  errorLoadingItemsMessage: '',
  orderByOptions: () => [],
  query: () => ({}),
  limit: 50,
  collapsible: true,
  width: '380px'
})

const orderBy = defineModel<string>('orderBy', { default: '' })

const searchTerm = ref('')

const handleSubmitSearchTerm = (term: string) => {
  searchTerm.value = term
}

// Without an explicit order the first option is the one in use, so that the
// dropdown never shows a sort order the list is not actually sorted by.
const currentOrderBy = computed(() => orderBy.value || props.orderByOptions[0]?.value)

const currentOrderByLabel = computed(
  () => props.orderByOptions.find(({ value }) => value === currentOrderBy.value)?.text
)

const listParams = computed(() => ({
  query: {
    ...props.query,
    limit: props.limit,
    offset: 0,
    order_by: currentOrderBy.value,
    term: searchTerm.value || undefined
  }
}))

const listRef = useTemplateRef<ListOfFindResponseItemsExposed>('listRef')

defineExpose({
  refresh: () => listRef.value?.refresh(),
  refreshFromFirstPage: () => listRef.value?.refreshFromFirstPage()
})
</script>
