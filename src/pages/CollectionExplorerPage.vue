<template>
  <i-layout-section main>
    <template #header>
      <div class="px-3 pt-3">
        <span class="label small-caps">{{ $t('collections') }}</span>
        <h3>{{ $t(isList ? 'listTitle' : 'overviewTitle') }}</h3>
        <ul class="nav nav-pills mb-2">
          <li class="nav-item">
            <RouterLink class="nav-link" :class="{ active: !isList }" :to="tabLink(false)">{{
              $t('tabs.overview')
            }}</RouterLink>
          </li>
          <li class="nav-item">
            <RouterLink class="nav-link" :class="{ active: isList }" :to="tabLink(true)">{{
              $t('contentItems')
            }}</RouterLink>
          </li>
        </ul>
      </div>
    </template>
    <div v-if="!uid" class="p-3">{{ $t('missingUser') }}</div>
    <template v-else>
      <SearchFacetTimeline
        v-if="!isList"
        facet-type="year"
        search-index="search"
        :filters="filters"
        :limit="100000"
        :domain="yearDomain"
        :title="$t('timeline')"
      />
      <RouterView v-slot="{ Component }">
        <component
          v-if="!isList"
          :is="Component"
          :item="{ id: uid }"
          :list-filters="filters"
          :facet-types="TextContentItemFacets"
        />
        <component
          v-else
          :is="Component"
          :list-filters="filters"
          :list-is-empty-message="$t('empty')"
          each-item-class="col-12"
        >
          <template #default="{ items }">
            <div class="container-fluid">
              <ContentItem
                v-for="item in items"
                :key="item.id"
                :content-item="item"
                class="py-3 border-bottom"
                show-iiif-thumbnail
                show-meta
                show-snippet
                show-semantic-enrichments
                show-matches
                show-link
                show-collections
                show-content-item-access
                enable-add-to-collection
              />
            </div>
          </template>
        </component>
      </RouterView>
    </template>
  </i-layout-section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { TextContentItemFacets } from '@/logic/filters'
import type { Filter } from '@/models'
import { Routes } from '@/router/routes'
import SearchFacetTimeline from '@/components/SearchFacetTimeline.vue'
import ContentItem from '@/components/modules/lists/ContentItem.vue'

const route = useRoute()
const userStore = useUserStore()
const uid = computed(() =>
  userStore.userData && typeof userStore.userData !== 'boolean' ? userStore.userData.uid : undefined
)
const filters = computed<Filter[]>(() =>
  uid.value ? [{ type: 'collection', q: `${uid.value}*` }] : []
)
const isList = computed(
  () => route.name === Routes.collections.children.overview.children.contentItems.name
)
const yearDomain = computed(() => {
  const span = (
    window as Window & { impressoDocumentsYearSpan?: { firstYear: number; lastYear: number } }
  ).impressoDocumentsYearSpan
  return span ? [span.firstYear, span.lastYear] : undefined
})
const tabLink = (list: boolean) => ({
  name: list
    ? Routes.collections.children.overview.children.contentItems.name
    : Routes.collections.children.overview.name,
  query: route.query,
  hash: route.hash
})
</script>

<i18n lang="json">
{
  "en": {
    "collections": "collections",
    "overviewTitle": "Overview of my collected items",
    "listTitle": "List of my collected items",
    "contentItems": "Content Items",
    "missingUser": "Your user information is not available.",
    "timeline": "Content items over time",
    "empty": "No items in your collections yet."
  }
}
</i18n>
