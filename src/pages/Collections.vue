<template>
  <i-layout>
    <i-layout-section width="350px" :stacked-label="$t('listOfCollections')">
      <template v-slot:header>
        <ul class="nav nav-pills mx-2 mt-2">
          <li class="nav-item active">
            <router-link
              :to="{
                name: Routes.collections.children.overview.name
              }"
              exact-active-class="active"
              active-class=""
              class="nav-link"
            >
              {{ $t('collections') }}
            </router-link>
          </li>
        </ul>
      </template>
      <template v-slot:default>
        <ListOfFindResponseItems
          ref="collectionsList"
          :service="collectionsService"
          :params="listParams"
          :list-is-empty-message="$t('no collections')"
          :error-loading-items-message="$t('error loading collections')"
          @items-rendered="onItemsRendered"
        >
          <template #header="{ total, isLoading }">
            <div class="my-3 mx-3">
              <SearchInput
                @submit="onSearchQuery"
                :disabled="isLoading"
                :placeholder="
                  $t(
                    isLoading ? 'searchPlaceholderLoading' : 'searchPlaceholder',
                    { isLoading: isLoading, total: total },
                    total
                  )
                "
              />
              <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-2">
                <div
                  class="text-muted"
                  v-html="$t('numbers.collections', { n: $n(total) }, total)"
                ></div>

                <div class="d-flex align-items-center gap-2">
                  <span class="small-caps text-nowrap">{{ $t('sortBy') }}</span>
                  <i-dropdown
                    right
                    v-model="orderBy"
                    :options="toOrderByOptions($t, orderByOptions, { date: 'dateLastModified' })"
                    size="sm"
                    variant="outline-tertiary"
                  ></i-dropdown>
                </div>
              </div>
            </div>
          </template>
          <template #default="{ items }">
            <div class="pb-5">
              <div
                v-for="item in items"
                :key="item.id"
                class="m-3 p-2 rounded-md border shadow-sm mb-4"
              >
                <CollectionItem :item="item" showIcon showDescription showLink showId />
              </div>
            </div>
          </template>
        </ListOfFindResponseItems>
      </template>
    </i-layout-section>
    <router-view />
  </i-layout>
</template>

<script setup lang="ts">
import { computed, provide, ref } from 'vue'
import { collections as collectionsService } from '../services'

import { Routes } from '../router/routes'
import CollectionItem from '../components/modules/lists/CollectionItem.vue'

import ListOfFindResponseItems from '../components/ListOfFindResponseItems.vue'
import type {
  GenericListPagination,
  ListOfFindResponseItemsExposed
} from '../components/ListOfFindResponseItems.vue'
import SearchInput from '@/components/modules/SearchInput.vue'
import { orderByOptions as toOrderByOptions } from '@/logic/orderBy'

const collectionsList = ref<ListOfFindResponseItemsExposed | null>(null)

// Allows child routes (e.g. CollectionDetailPage) to update a collection in
// this list in place, so visibility badges stay in sync after a PATCH.
provide('updateCollectionsListItem', (itemId: string, patch: Record<string, unknown>) => {
  collectionsList.value?.updateItem(itemId, patch)
})

const orderBy = ref('-date')
const orderByOptions = ['-date', 'date', '-creationDate', 'creationDate']
const searchTerm = ref('')

const listParams = computed(() => {
  console.debug(
    'Computed listParams with searchTerm:',
    searchTerm.value,
    'and orderBy:',
    orderBy.value
  )
  if (searchTerm.value.trim() !== '') {
    return {
      query: {
        limit: 10,
        includePublic: true,
        term: searchTerm.value.trim(),
        order_by: orderBy.value
      }
    }
  }
  return {
    query: {
      limit: 10,
      includePublic: true,
      order_by: orderBy.value
    }
  }
})

const listPagination = ref<GenericListPagination>({
  limit: 10,
  offset: 0,
  total: 0
})

const onItemsRendered = (_items: any[], pagination: GenericListPagination) => {
  listPagination.value = pagination
}
const onSearchQuery = ({ q: query }) => {
  console.log('Search query:', query)
  searchTerm.value = query
  // Implement your search logic here, e.g., update listParams with the search query
}
</script>

<style scoped lang="less"></style>

<i18n lang="json">
{
  "en": {
    "listOfCollections": "List of collections",
    "collections": "collections",
    "searchPlaceholder": "search in {total} collections ...",
    "searchPlaceholderLoading": "searching ..."
  }
}
</i18n>
