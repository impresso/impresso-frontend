<template>
  <i-layout class="SearchQueriesPage">
    <i-layout-section width="380px">
      <template #header>
        <ul class="nav nav-pills mx-2 mt-2">
          <li class="nav-item active">
            <router-link
              :to="{
                name: Routes.searchQueries.children.inspect.name
              }"
              exact-active-class="active"
              active-class=""
              class="nav-link"
            >
              {{ $t('searchQueriesPageTitle') }}
            </router-link>
          </li>
        </ul>
      </template>

      <ListOfFindResponseItems
        :service="searchQueriesService"
        :params="listParams"
        :list-is-empty-message="$t('noSearchQueries')"
        :error-loading-items-message="$t('errorLoadingSearchQueries')"
        items-class="p-0"
      >
        <template #header="{ total, isLoading }">
          <div class="my-3 mx-3">
            <SearchInput
              @submit="onSearch"
              :disabled="isLoading"
              :placeholder="$t('searchPlaceholder')"
            />
            <div class="d-flex align-items-center justify-content-between mt-2">
              <div class="small-caps">{{ $t('totalQueries', { n: $n(total) }, total) }}</div>
              <i-dropdown
                right
                v-model="orderBy"
                :options="orderings.map(({ value }) => ({ value, text: $t(`sort_${value}`) }))"
                size="sm"
                variant="outline-tertiary"
              ></i-dropdown>
            </div>
          </div>
        </template>
        <template #default="{ items }">
          <div
            v-for="item in items"
            :key="item.id"
            class="m-3 p-2 rounded-md border shadow-sm mb-4"
            :class="{ 'border-dark': item.id === route.params.query_id }"
          >
            <SearchQueryItem :item="item" showIcon showDescription showLink />
          </div>
        </template>
      </ListOfFindResponseItems>
    </i-layout-section>

    <i-layout-section main>
      <template #header>
        <div class="container ml-0 py-3">
          <ul class="nav nav-pills border-0">
            <li
              class="nav-item px-3"
              v-for="nestedRoute in AvailableNestedRoutes"
              :key="nestedRoute.name"
            >
              <router-link
                :to="{ name: nestedRoute.name }"
                exact-active-class="active"
                active-class=""
                class="nav-link"
              >
                <span>{{ $t('routes.' + nestedRoute.name) }}</span>
              </router-link>
            </li>
          </ul>
        </div>
      </template>

      <div class="container ml-0 pb-4 pr-5">
        <router-view></router-view>
      </div>
    </i-layout-section>
  </i-layout>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { Routes } from '@/router/routes'
import { searchQueries as searchQueriesService } from '@/services'
import ListOfFindResponseItems from '@/components/ListOfFindResponseItems.vue'
import SearchQueryItem from '@/components/modules/lists/SearchQueryItem.vue'
import SearchInput from '@/components/modules/SearchInput.vue'

const route = useRoute()

const AvailableNestedRoutes = [
  Routes.searchQueries.children.inspect,
  Routes.searchQueries.children.compare
] as const

const orderings = [
  { value: 'name', field: 'name', direction: 'ASC' },
  { value: '-name', field: 'name', direction: 'DESC' },
  { value: 'description', field: 'description', direction: 'ASC' },
  { value: '-description', field: 'description', direction: 'DESC' },
  { value: 'creationDate', field: 'creationDate', direction: 'ASC' },
  { value: '-creationDate', field: 'creationDate', direction: 'DESC' },
  { value: 'lastModifiedDate', field: 'lastModifiedDate', direction: 'ASC' },
  { value: '-lastModifiedDate', field: 'lastModifiedDate', direction: 'DESC' },
  { value: 'countItems', field: 'countItems', direction: 'ASC' },
  { value: '-countItems', field: 'countItems', direction: 'DESC' }
] as const

const orderBy = ref<(typeof orderings)[number]['value']>('-lastModifiedDate')

const searchTerm = ref('')

const listParams = computed(() => {
  const term = searchTerm.value.trim()
  return {
    query: {
      limit: 10,
      offset: 0,
      order_by: orderBy.value,
      ...(term ? { term } : {})
    }
  }
})

const onSearch = ({ q = '' }: { q?: string }) => {
  searchTerm.value = q
}
</script>

<i18n lang="json">
{
  "en": {
    "searchQueriesPageTitle": "Search queries",
    "noSearchQueries": "No search queries found",
    "searchPlaceholder": "Search queries by name or description",
    "errorLoadingSearchQueries": "Error loading search queries",
    "totalQueries": "no queries | {n} query | {n} queries",
    "sort_name": "Name (A-Z)",
    "sort_-name": "Name (Z-A)",
    "sort_description": "Description (A-Z)",
    "sort_-description": "Description (Z-A)",
    "sort_creationDate": "Creation date (oldest first)",
    "sort_-creationDate": "Creation date (newest first)",
    "sort_lastModifiedDate": "Last modified (oldest first)",
    "sort_-lastModifiedDate": "Last modified (newest first)",
    "sort_countItems": "Number of items (fewest first)",
    "sort_-countItems": "Number of items (most first)",
    "routes": {
      "searchQueriesInspect": "Inspect",
      "searchQueriesCompare": "Compare"
    }
  }
}
</i18n>
