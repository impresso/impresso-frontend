<template>
  <i-layout-section :width="width">
    <!--  header -->
    <template v-slot:header>
      <div class="border-bottom bg-light">
        <slot name="tabs">
          <SearchTabs />
        </slot>
        <div
          class="mx-3"
          :class="{
            focus: hasFocus,
            ['my-2']: areSectionsLabelled,
            ['my-3']: !areSectionsLabelled
          }"
        >
          <div v-if="areSectionsLabelled" class="very-small text-muted ml-2 mb-1">
            {{ $t('addToSearch') }}
          </div>
          <slot name="header" :focusHandler="focusHandler">
            <!-- extra header -->
          </slot>
          <div v-if="areSectionsLabelled" class="very-small text-muted ml-2 mb-1">
            {{ $t('currentSearch') }}
          </div>
          <SearchPills :filters="filters" @changed="handleFiltersChanged" />
          <InfoIgnoredFilters
            :ignored-filter-types="ignoredFilterTypes"
            :info-button-name="infoButtonName"
          >
            <template
              v-if="contextTag === 'search-ngrams' && ignoredFilterTypes.includes('string')"
              #default
            >
              {{ $t('ignoredNgramKeywords') }}
            </template>
          </InfoIgnoredFilters>
        </div>
      </div>
    </template>
    <!-- body (aka) facets -->
    <div class="pt-3 pb-5">
      <slot>
        <!-- slot here for extra facets -->
      </slot>
      <SearchFacets
        :searchIndex="props.searchIndex"
        :facets="includedFacets"
        :filters="filters"
        :start-year="startYear"
        :end-year="endYear"
        @changed="handleFiltersChanged"
      />
      <slot name="after-facets">
        <!-- slot for extras at the end -->
      </slot>
    </div>
  </i-layout-section>
</template>

<script setup lang="ts">
/**
 * SearchSidebar provides the filtering panel used in search pages: it renders active filter pills,
 * facet controls, and optional contextual help while honoring ignored facet/filter types and
 * relaying filter updates to parent views through the changed event.
 */
import { computed, ref } from 'vue'
import SearchPills from '@/components/SearchPills.vue'
import SearchTabs from '@/components/modules/SearchTabs.vue'
import InfoIgnoredFilters from '@/components/base/InfoIgnoredFilters.vue'
import SearchFacets from '@/components/SearchFacets.vue'
import type { Facet, Filter, FacetType, FilterType } from '@/models'
import { getImpressoMetadata } from '@/models/ImpressoMetadata'
import { SearchIndex } from '@/services/types'

export interface SearchSidebarProps {
  /** Used for helper button */
  contextTag?: string
  /** The search index to use */
  searchIndex?: SearchIndex
  width?: string
  filters?: Filter[]
  /** facets to visualize */
  facets?: Facet[]
  /** filter types to ignore */
  ignoredFilterTypes?: FilterType[]
  /** facet types to ignore (this could be a subset of Facets)*/
  ignoredFacetTypes?: FacetType[]
  /** Once there are filters, tell the search field (next input) from the filters (current search) */
  withSectionLabels?: boolean
}

const props = withDefaults(defineProps<SearchSidebarProps>(), {
  width: '400px',
  filters: () => [],
  facets: () => [],
  ignoredFilterTypes: () => [],
  ignoredFacetTypes: () => [],
  searchIndex: 'search',
  contextTag: 'search',
  withSectionLabels: false
})

const emit = defineEmits<{
  changed: [filters: Filter[]]
}>()

const hasFocus = ref(false)
// `hasTextContents` is added to every text search and has no pill.
const areSectionsLabelled = computed(
  () => props.withSectionLabels && props.filters.some(({ type }) => type !== 'hasTextContents')
)
/**
 * Included facets are the ones that will be rendered in the sidebar. They are the ones that are not ignored (by filter type) and not explicitly excluded by facet type.
 */
const includedFacets = computed<Facet[]>(() => {
  // combine ignored filterType and explicitely mentioned ignoredFacetTypes
  const excludedTypes = new Set([...props.ignoredFilterTypes, ...props.ignoredFacetTypes])
  if (!excludedTypes.size) return props.facets

  return props.facets.filter(({ type }) => !excludedTypes.has(type as FacetType))
})

const handleFiltersChanged = (filters: Filter[]) => {
  emit('changed', filters)
}

const focusHandler = (value: boolean) => {
  hasFocus.value = !!value
}

const infoButtonName = computed(() => {
  if (props.contextTag === 'images' || props.contextTag === 'search-images') {
    return 'why-does-the-image-search-have-limited-filters'
  }
  if (props.contextTag === 'search-ngrams') return 'how-search-ngrams-work-with-search-filters'
  return undefined
})

const startYear = computed(() => {
  return getImpressoMetadata()?.impressoDocumentsYearSpan?.firstYear
})

const endYear = computed(() => {
  return getImpressoMetadata()?.impressoDocumentsYearSpan?.lastYear
})
</script>

<style>
.search-box {
  border: 1px solid #777;
}
.search-box.focus {
  box-shadow: 0 0 0 0.2rem rgba(17, 17, 17, 0.5);
  border-color: black;
  border-radius: 2px;
}
.bg-dark .search-box.focus {
  box-shadow: 0 0 0 0.2rem rgba(17, 17, 17, 0.5);
  border-color: white;
}
</style>

<i18n lang="json">
{
  "en": {
    "addToSearch": "Add to your search",
    "currentSearch": "Your current search",
    "ignoredNgramKeywords": "Ngrams ignores keyword and phrase filters from Search Text. Your other filters still apply. Enter the words you want to analyse in the Ngrams search field, one at a time."
  }
}
</i18n>
