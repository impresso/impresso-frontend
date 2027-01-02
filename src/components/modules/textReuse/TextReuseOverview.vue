<template>
  <div>
    <div class="container-fluid my-3">
      <ListOfSearchFacetsStackedBars
        :facet-types="facetTypes"
        :filters="filters"
        :search-index="searchIndex"
        :items-class="''"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Filter, FacetType } from '@/models'
import { inSidebarOrder } from '@/logic/filters'
import ListOfSearchFacetsStackedBars from '@/components/ListOfSearchFacetsStackedBars.vue'

withDefaults(
  defineProps<{
    filters?: Filter[]
    loading?: boolean
    searchIndex?: string
  }>(),
  {
    filters: () => [],
    loading: false,
    searchIndex: 'tr_passages'
  }
)

const facetTypes: FacetType[] = inSidebarOrder([
  'language',
  'newspaper',
  'country',
  'person',
  'location',
  'nag',
  'organisation',
  'topic'
])
</script>
