<template>
  <i-layout id="SearchQueriesComparisonPage">
    <i-layout-section main stacked-scroll class="border-top">
      <template v-slot:header>
        <div class="header row pm-fixer bg-light">
          <div class="one-third" v-for="(queryResult, queryIdx) in queriesResults" :key="queryIdx">
            <QueryHeaderPanel
              :left="queryIdx === 0"
              :comparison-options="['intersection']"
              :mode-options="['inspect', 'compare']"
              :mode="mode"
              :comparable="comparableForQuery(queryIdx)"
              :total="queryResult?.total"
              :title="queryResult?.title"
              :collections="collections"
              @mode-changed="setMode"
              @comparable-changed="comparable => onComparableUpdated(queryIdx, comparable)"
            />
          </div>
        </div>
      </template>

      <div class="aspects-container container-fluid">
        <SideBySideFacetsPanel
          :facets="sideBySideTimelineFacets"
          :comparable-loading-flags="loadingFlags"
          @insert-recent-search-query="handleInsertRecentSearchQuery"
        />

        <template v-if="mode === Mode.Compare">
          <ComparisonToolbar
            :scale="scale"
            :sorting-method="barSortingMethod"
            @scale-change="setScale"
            @sorting-method-change="setBarSortingMethod"
          />
          <DivergingBarsChartPanel
            v-if="!compareDataIsLoading"
            class="pl-4 pr-4"
            :facets="divergingBarsFacets"
            :round-value-fn="roundValueForDisplay"
            :scale="scale"
            @load-more-items="loadMoreItemsInCompare"
          />
          <Spinner v-else class="pl-4 pr-4 d-flex justify-content-center" />
        </template>

        <SideBySideFacetsPanel
          v-if="mode === Mode.Inspect"
          :facets="sideBySideBarFacets"
          :comparable-loading-flags="loadingFlags"
          :disable-handling-loading-and-empty="true"
          :comparables="comparables"
          @load-more-items="loadMoreItemsInInspect"
          @comparable-updated="onInspectComparableUpdated"
        />
      </div>
    </i-layout-section>
  </i-layout>
</template>

<script setup lang="ts">
import { getCurrentInstance } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import QueryHeaderPanel from '@/components/modules/searchQueriesComparison/QueryHeaderPanel.vue'
import DivergingBarsChartPanel from '@/components/modules/searchQueriesComparison/DivergingBarsChartPanel.vue'
import SideBySideFacetsPanel from '@/components/modules/searchQueriesComparison/SideBySideFacetsPanel.vue'
import ComparisonToolbar from '@/components/modules/searchQueriesComparison/ComparisonToolbar.vue'
import Spinner from '@/components/layout/Spinner.vue'
import { useSearchQueriesComparisonParams } from '@/composables/useSearchQueriesComparisonParams'
import { useSearchQueriesComparison } from '@/composables/useSearchQueriesComparison'
import { serializeFilters } from '@/logic/filters'
import { getBucketLabel } from '@/logic/facets'
import { getLatestFilters } from '@/logic/storage'
import type { Comparable } from '@/logic/queryComparison'
import { Mode, QueryIndex } from '@/logic/searchQueriesComparison'

// i18n helpers are only reachable through the instance outside of templates
const vm = getCurrentInstance()!.proxy!
const route = useRoute()
const router = useRouter()

const {
  leftComparable,
  rightComparable,
  mode,
  barSortingMethod,
  scale,
  setComparable,
  setMode,
  setScale,
  setBarSortingMethod
} = useSearchQueriesComparisonParams()

const {
  loadingFlags,
  compareDataIsLoading,
  queriesResults,
  collections,
  comparables,
  comparableForQuery,
  sideBySideTimelineFacets,
  sideBySideBarFacets,
  divergingBarsFacets,
  loadMoreItemsInInspect,
  loadMoreItemsInCompare
} = useSearchQueriesComparison({
  leftComparable,
  rightComparable,
  barSortingMethod,
  getBucketLabel: (bucket, facetType) => getBucketLabel(bucket, facetType, vm),
  selectCollectionLabel: () => vm.$t('cta.select-collection')
})

const onComparableUpdated = (queryIdx: number, comparable: Comparable) => {
  if (queryIdx === QueryIndex.Left) setComparable('left', comparable)
  else if (queryIdx === QueryIndex.Right) setComparable('right', comparable)
  else throw new Error(`Trying to update unexpected comparable index: ${queryIdx}`)
}

const onInspectComparableUpdated = ({
  comparableIndex,
  comparable
}: {
  comparableIndex: number
  comparable: Comparable
}) => {
  if (comparableIndex === QueryIndex.Left) setComparable('left', comparable)
  if (comparableIndex === QueryIndex.Right) setComparable('right', comparable)
}

const handleInsertRecentSearchQuery = (queryIdx: number) => {
  // Keep the original URL filters so each header can explain what was ignored.
  // queryParameterToComparable removes unsupported filters from the actual query.
  const recentQuery = serializeFilters(getLatestFilters())
  const query = { ...route.query } as { left?: string; right?: string; mode?: string }

  if (queryIdx === 0) {
    query.left = recentQuery
    query.right ??= serializeFilters([])
  }
  if (queryIdx === 2) {
    query.left ??= serializeFilters([])
    query.right = recentQuery
  }
  if (JSON.stringify(route.query) !== JSON.stringify(query)) {
    router.push({ name: 'compare', query })
  }
}

const roundValueForDisplay = (value: number): string => {
  try {
    return vm.$n(value ?? 0, { notation: 'short' })
  } catch (e) {
    if (e instanceof RangeError) return vm.$n(value ?? 0)
    throw e
  }
}
</script>

<style lang="scss" scoped>
.pm-fixer {
  margin: 0;
  &:last-child {
    height: 100%;
  }
  flex-wrap: nowrap !important;
  width: 100%;
}
.aspects-container {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  overflow-x: hidden;
  max-width: 100%;
  height: 100%;
  margin-top: 1px;
  padding-left: 0;
  padding-right: 0;
}
.one-third {
  flex: 1 1 auto !important;
  max-width: 33.33%;
  max-width: calc(100% / 3);
}

// Narrow screens: A, the comparison and B below each other.
@media (max-width: 767.98px) {
  .pm-fixer {
    flex-wrap: wrap !important;
  }

  .one-third {
    flex: 0 0 100% !important;
    max-width: 100%;
  }
}
</style>

<i18n lang="json">
{
  "en": {
    "cta": {
      "select-collection": "Please select a collection"
    }
  }
}
</i18n>
