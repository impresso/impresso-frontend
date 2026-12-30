<template>
  <div id="search-facets" ref="rootRef">
    <filter-timeline
      v-if="containsTimelineFacets"
      class="border-top mx-3 py-2 mb-2"
      :filters="daterangeFilters"
      :values="timelineValues"
      :min-date="minDate"
      :max-date="maxDate"
      :start-year="startYear"
      :end-year="endYear"
      :group-by="groupBy"
      info-button-id="how-do-i-restrict-a-search-to-a-date-range"
      @reset-filters="resetFilters"
      @changed="updateDaterangeFilters"
    />
    <filter-decimal-range
      v-for="(facet, index) in decimalRangeFacets"
      class="border-top py-2 mx-3"
      :key="`dr-${index}`"
      :facetType="facet.type"
      :facet-filters="filters"
      :isFiltered="filters.some(({ type }) => type === facet.type)"
      @changed="handleDynamicRangeChanged"
      @clicked="handleFacetFilterRangeClicked"
      count-label="numbers.contentItems"
      :info-button-id="facetHelp[facet.type]"
    >
      <template #description>
        <div v-html="$t(`label.${facet.type}.description`)" />
      </template>
    </filter-decimal-range>
    <filter-dynamic-range
      v-for="(facet, index) in dynamicRangeFacets"
      class="border-top py-2 mx-3"
      :key="`rd-${index}`"
      :facetType="facet.type"
      :facet-filters="filters"
      :isFiltered="filters.some(({ type }) => type === facet.type)"
      :isPercentage="facet.type === 'ocrQuality'"
      @changed="handleDynamicRangeChanged"
      @clicked="handleFacetFilterRangeClicked"
      count-label="numbers.contentItems"
    >
      <template #description>
        <div v-html="$t(`label.${facet.type}.description`)" />
      </template>
    </filter-dynamic-range>
    <filter-range
      v-for="(facet, index) in rangeFacets"
      class="border-top py-2 mx-3"
      :key="`rs-${index}`"
      :facet="facet"
      :facetType="facet.type"
      :facet-filters="filters"
      :isFiltered="filters.some(({ type }) => type === facet.type)"
      @changed="filters => facetFiltersUpdated(facet.type, filters)"
      count-label="numbers.contentItems"
    >
    </filter-range>
    <!-- keyed by type, so that an open facet stays open when it moves -->
    <template v-for="(facet, index) in orderedFacets" :key="facet.type">
      <h3
        v-if="pinnedCount > 0 && (index === 0 || index === pinnedCount)"
        class="SearchFacets__heading border-top mx-3 mb-0 pt-2 small text-muted"
      >
        {{ $t(index === 0 ? 'pinnedFacets' : 'moreFacets') }}
      </h3>
      <FilterFacet
        class="py-2 mx-3"
        :class="{ 'border-top': pinnedCount === 0 || (index !== 0 && index !== pinnedCount) }"
        :facet="facet"
        :context-filters="filters"
        :info-button-id="facetHelp[facet.type]"
        :search-index="props.searchIndex"
        :facet-filters="getFacetFilters(facet.type)"
        :pinned="isPinned(facet)"
        @changed="filters => facetFiltersUpdated(facet.type, filters)"
        @toggle-pin="togglePin(facet.type)"
        collapsible
        pinnable
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import FilterFacet from '@/components/modules/FilterFacet.vue'
import FilterRange from '@/components/modules/FilterRange.vue'
import FilterDynamicRange from '@/components/modules/FilterDynamicRange.vue'
import FilterTimeline from '@/components/modules/FilterTimeline.vue'

import type { Entity, FacetType, Facet, Filter, FilterWithItems } from '@/models'
import FilterFactory from '@/models/FilterFactory'
import { getImpressoMetadata } from '@/models/ImpressoMetadata'
import {
  DecimalRangeDisplayFacetTypes,
  DynamicRangeDisplayFacetTypes,
  facetToTimelineValues,
  RangeFacetTypes,
  TimelineDisplayFacetTypes
} from '@/logic/facets'
import { computed, nextTick, ref, watch } from 'vue'
import FilterDecimalRange from './modules/FilterDecimalRange.vue'
import { State, useSelectionMonitorStore } from '@/stores/selectionMonitor'
import { useSettingsStore } from '@/stores/settings'
import { includes } from '@/util/fn.js'
import { NumericContentItemsFacets } from '@/logic/filters.js'
import { SearchIndex } from '@/services/types/index.js'

const selectionMonitorStore = useSelectionMonitorStore()
const settingsStore = useSettingsStore()
const rootRef = ref<HTMLElement | null>(null)

type DaterangeFilterItem = Entity & {
  start?: string | number | Date
  end?: string | number | Date
}

export interface SearchFacetsProps {
  groupBy?: 'contentItems' | 'images'
  filters?: Filter[]
  facets?: Facet[]
  startYear?: number
  endYear?: number
  searchIndex?: SearchIndex
}

const props = withDefaults(defineProps<SearchFacetsProps>(), {
  groupBy: 'contentItems',
  filters: () => [],
  facets: () => [],
  startYear: () => getImpressoMetadata()?.impressoDocumentsYearSpan?.firstYear ?? 1700,
  endYear: () =>
    getImpressoMetadata()?.impressoDocumentsYearSpan?.lastYear ?? new Date().getFullYear(),
  searchIndex: 'search'
})

watch(
  () => props.facets,
  facets => {
    const types = facets.map(f => f.type)
    if (types.includes('daterange') && !types.includes('year')) {
      throw new Error(
        '[SearchFacets] "daterange" facet requires a "year" facet to also be present in props.facets'
      )
    }
  },
  { immediate: true }
)

const emit = defineEmits<{
  (e: 'changed', filters: Filter[]): void
}>()

const standardFacets = computed(() => {
  // year is never rendered by itself but it is used to render daterange.
  return props.facets.filter(
    ({ type }) => !includes([...TimelineDisplayFacetTypes, ...NumericContentItemsFacets], type)
  )
})

const isPinned = ({ type }: Facet) => settingsStore.pinnedFacetTypes.includes(type)

const pinnedCount = computed(() => standardFacets.value.filter(isPinned).length)

/** Pinned facets first. Both groups keep the usual order. */
const orderedFacets = computed(() => [
  ...standardFacets.value.filter(isPinned),
  ...standardFacets.value.filter(facet => !isPinned(facet))
])

async function togglePin(type: FacetType) {
  settingsStore.togglePinnedFacetType(type)
  await nextTick()
  // moving a row can take the keyboard focus away from its button
  rootRef.value
    ?.querySelector<HTMLElement>(`[data-testid="facet-filter-${type}"] .filter-facet__pin`)
    ?.focus({ preventScroll: true })
}

const rangeFacets = computed(() => {
  return props.facets.filter(({ type }) => includes(RangeFacetTypes, type))
})

const decimalRangeFacets = computed(() => {
  return props.facets.filter(({ type }) => includes(DecimalRangeDisplayFacetTypes, type))
})
const dynamicRangeFacets = computed(() => {
  return props.facets.filter(({ type }) => includes(DynamicRangeDisplayFacetTypes, type))
})

const containsTimelineFacets = computed(() => {
  return props.facets.some(({ type }) => includes(TimelineDisplayFacetTypes, type))
})

const daterangeFilters = computed(() => {
  return props.filters
    .filter(({ type }) => type === 'daterange')
    .map(filter => FilterFactory.create(filter) as FilterWithItems<DaterangeFilterItem>)
})

const timelineValues = computed(() => {
  const yearFacet = props.facets.find(({ type }) => type === 'year')
  if (!yearFacet || !yearFacet.buckets.length) return []
  return facetToTimelineValues(yearFacet)
})

const minDate = computed(() => {
  if (timelineValues.value.length) {
    const y = timelineValues.value.reduce(
      (min, d) => (d.t < min ? d.t : min),
      timelineValues.value[0].t
    )
    return new Date(`${y}-01-01`)
  }
  return new Date(`${props.startYear}-01-01`)
})

const maxDate = computed(() => {
  if (timelineValues.value.length) {
    const y = timelineValues.value.reduce(
      (max, d) => (d.t > max ? d.t : max),
      timelineValues.value[0].t
    )
    return new Date(`${y}-12-31`)
  }
  return new Date(`${props.endYear}-12-31`)
})

const entityHelp = 'what-do-person-location-and-organisation-filters-match'
const sourceHelp = 'how-do-media-source-provider-media-type-and-source-medium-differ'
const availabilityHelp = 'why-is-access-to-an-item-restricted'

const facetHelp: Partial<Record<FacetType, string>> = {
  ocrQuality: 'What-does-OCR-filter-mean',
  language: 'how-is-the-language-of-a-content-item-determined',
  mediaSource: sourceHelp,
  partner: sourceHelp,
  sourceType: sourceHelp,
  sourceMedium: sourceHelp,
  type: 'metadata-category-article-type',
  person: entityHelp,
  location: entityHelp,
  organisation: entityHelp,
  nag: 'how-detect-press-agencies',
  copyright: 'what-are-the-copyrights',
  permissionExplore: availabilityHelp,
  permissionGetTranscript: availabilityHelp,
  permissionGetImage: availabilityHelp,
  collection: 'set-collection-as-filter'
}

function getFacetFilters(type: string) {
  return props.filters.filter(d => d.type === type).map(filter => FilterFactory.create(filter))
}

function resetFilters(type: string) {
  emit(
    'changed',
    props.filters.filter(d => d.type !== type)
  )
}

function updateDaterangeFilters(updatedDaterangeFilters: Filter[]) {
  emit(
    'changed',
    props.filters.filter(({ type }) => type !== 'daterange').concat(updatedDaterangeFilters)
  )
}

function facetFiltersUpdated(type: string, updatedFilters: Filter[]) {
  let updatedFiltersIndex = 0

  const mergedFilters = props.filters
    .map(filter => {
      if (filter.type === type) {
        if (updatedFiltersIndex < updatedFilters.length - 1) {
          updatedFiltersIndex += 1
          return updatedFilters[updatedFiltersIndex - 1]
        }
        return undefined
      }
      return filter
    })
    .filter(filter => filter != null)
  const remainingUpdatedFilters = updatedFilters.slice(updatedFiltersIndex)

  emit('changed', mergedFilters.concat(remainingUpdatedFilters))
}

function handleDynamicRangeChanged(changedFilters: Filter[]) {
  emit('changed', changedFilters)
}

function handleFacetFilterRangeClicked(filter: Filter) {
  console.debug('[SearchFacets] Facet filters clicked:', filter)
  const itemRangeProps: {
    itemFilterRangeMin?: State['itemFilterRangeMin']
    itemFilterRangeMax?: State['itemFilterRangeMax']
    itemFilterRangeStep?: State['itemFilterRangeStep']
  } = {}
  if (filter.type === 'ocrQuality') {
    itemRangeProps.itemFilterRangeMin = 0
    itemRangeProps.itemFilterRangeMax = 1
    itemRangeProps.itemFilterRangeStep = 0.01
  } else if (filter.type === 'contentLength') {
    itemRangeProps.itemFilterRangeMin = 0
    itemRangeProps.itemFilterRangeMax = 1000000
    itemRangeProps.itemFilterRangeStep = 10
  }
  // open selection monitor
  selectionMonitorStore.show({
    item: filter,
    searchIndex: props.searchIndex,
    type: filter.type,
    scope: 'closeUp',
    applyCurrentSearchFilters: true,
    displayCurrentSearchFilters: true,
    ...itemRangeProps
  })
}
</script>

<style scoped lang="scss">
.facet-filter {
  display: grid;
  grid-template-columns: auto min-content;
  grid-template-areas: 'left' 'right';

  .left {
    grid-area: 'left';
  }

  .right {
    opacity: 0;
    grid-area: 'right';
  }

  &:hover {
    .right {
      opacity: 1;
    }
  }
}

.filter-opts {
  position: absolute;
  width: 240px;
  left: auto;
  right: -1px;
  top: -2px;
  background: white;
  border: 1px solid;
  box-shadow: 0.3em 0.3em 0 rgba(17, 17, 17, 0.2);
}
</style>
<i18n lang="json">
{
  "en": {
    "groupBy": {
      "articles": "articles",
      "images": "images"
    },
    "pinnedFacets": "Pinned",
    "moreFacets": "More filters"
  }
}
</i18n>
