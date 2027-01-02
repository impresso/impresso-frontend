<template>
  <div
    v-if="monitor.isActive"
    class="pointer-events-none"
    style="position: fixed; top: 0; left: 0; right: 0; bottom: 0; overflow: hidden"
  >
    <ModalDraggable
      center-on-mount
      respect-boundaries
      class="monitor bg-light border border-dark rounded shadow pointer-events-auto"
      @click.stop
    >
      <template #header="{ isReduced, toggleReduced }">
        <div class="d-flex align-items-center gap-2 w-100 px-3 py-1">
          <div class="monitor-header-title flex-grow-1">
            <div class="small-caps">{{ $t('tabs.selectedItem') }}</div>
            <div v-if="monitor.subtitle" class="small text-muted" v-html="monitor.subtitle" />
          </div>
          <div class="d-flex align-items-center gap-1 flex-shrink-0">
            <button
              type="button"
              class="ModalDraggable__toggle btn btn-sm btn-outline-secondary"
              :aria-label="$t(isReduced ? 'restore' : 'reduce')"
              :title="$t(isReduced ? 'restore' : 'reduce')"
              @click.stop="toggleReduced"
            >
              {{ isReduced ? '+' : '-' }}
            </button>
            <button
              class="btn btn-transparent text-dark"
              type="button"
              :aria-label="$t('actions.close')"
              @click.stop="monitor.hide()"
            >
              <Icon name="cross" color />
            </button>
          </div>
        </div>
      </template>

      <div v-if="monitor.item" class="pt-2">
        <div class="mx-2">
          <!--  title -->
          <h2 class="mx-2">
            <ItemLabel :item="monitor.item" :type="labelFacetType" />
            <span class="small-caps pl-2">{{ monitor.type }}</span>
          </h2>
          <!--  timeline vis -->
          <div style="min-height: 80px">
            <div v-if="itemTimelineDomain.length && !monitor.isPendingTimeline" style="position: relative">
              <Timeline class="bg-light pb-2" :values="monitor.timeline" :domain="itemTimelineDomain">
                <template v-slot="tooltipScope">
                  <div v-if="tooltipScope.tooltip.item">
                    {{ $d(tooltipScope?.tooltip?.item?.t ?? 0, 'year') }} &middot;
                    <b>{{ tooltipScope.tooltip.item.w }}</b> {{ monitor.groupBy }}
                  </div>
                </template>
              </Timeline>
            </div>
          </div>

          <div class="mx-3">
            <div class="m-0">
              <BFormCheckbox v-model="applyCurrentSearchFilters">
                <span
                  v-html="$t('labels.applyCurrentSearchFilters', { count: countActiveFilters })"
                />
              </BFormCheckbox>
            </div>
            <p class="ml-1">
              <Ellipsis :initial-height="70">
                <span
                  v-html="
                    $t(statsLabelKey, {
                      count: $n(monitor.itemCountRelated),
                      from: itemTimelineDomain[0],
                      to: itemTimelineDomain[1]
                    })
                  "
                />
                <SearchQuerySummary
                  v-if="applyCurrentSearchFilters"
                  class="pl-2 border-left border-tertiary"
                  :search-query="searchQuery"
                />
              </Ellipsis>
            </p>
          </div>
        </div>
        <div v-if="monitor.isPending" class="text-center m-3" v-html="$t('loading')" />
        <div v-else>
          <div class="text-center m-2" v-if="!monitor.disableFilterModification">
            <button
              type="button"
              class="btn btn-sm btn-outline-primary mr-1 mb-1"
              @click="applyFilter('include')"
              >{{ $t('actions.addToCurrentFilters') }}</button
            >
            <button
              type="button"
              class="btn btn-sm btn-outline-primary ml-1"
              @click="applyFilter('exclude')"
              >{{ $t('actions.removeFromCurrentFilters') }}</button
            >
          </div>

          <!-- detailed label -->
          <div class="mx-3">
            <div v-if="monitor.type === 'person' || monitor.type === 'location'">
              <WikidataBlock :item="monitor.item" v-if="monitor.item.wikidataId" class="p-2" />
            </div>
            <div v-else class="m-2" style="max-height: 150px; overflow: scroll">
              <ItemLabel :item="monitor.item" :type="labelFacetType" detailed />
            </div>
          </div>

          <!-- button url  -->
          <div class="text-center m-2" v-if="detailsUrl">
            <router-link class="btn btn-primary btn-sm" :to="detailsUrl" @click="monitor.hide()">
              {{ $t('actions.more') }}
            </router-link>
          </div>
        </div>
      </div>
      <div v-else>{{ $t('noSelection') }}</div>
    </ModalDraggable>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { useMonitorStore } from '@/stores/monitor'
import ModalDraggable from '@/components/ModalDraggable.vue'
import Icon from '@/components/base/Icon.vue'
import BFormCheckbox from '@/components/legacy/bootstrap/BFormCheckbox.vue'
import Ellipsis from '@/components/modules/Ellipsis.vue'
import Timeline from '@/components/modules/Timeline.vue'
import WikidataBlock from '@/components/modules/WikidataBlock.vue'
import ItemLabel from '@/components/modules/lists/ItemLabel.vue'
import SearchQuerySummary from '@/components/modules/SearchQuerySummary.vue'
import SearchQuery from '@/models/SearchQuery'
import { containsFilter } from '@/logic/filters'
import type { Entity, FilterWithItems } from '@/models'
import { FacetTypes } from '@/models'
import { Routes } from '@/router/routes'
import type { FilterContext } from 'impresso-jscommons'

const monitor = useMonitorStore()

const labelFacetType = computed(() => {
  if (monitor.type && (monitor.type === 'hasTextContents' || !FacetTypes.has(monitor.type))) {
    console.error(`Unknown type: ${monitor.type}`)
  }
  return monitor.type ?? ''
})

const itemTimelineDomain = computed<[number, number] | []>(() => {
  if (!monitor.timeline.length) return []
  const first = monitor.timeline[0]
  const last = monitor.timeline[monitor.timeline.length - 1]
  if ('t' in first && typeof first.t === 'number' && 't' in last && typeof last.t === 'number') {
    return [first.t, last.t]
  }
  console.error('[Monitor] Invalid timeline domain', first, last)
  return []
})

const searchQuery = computed(() => new SearchQuery({ filters: monitor.filters }))
const countActiveFilters = computed(() => searchQuery.value.countActiveFilters())
const statsLabelKey = computed(() => {
  if (monitor.isPendingTimeline) return 'actions.loading'
  if (!itemTimelineDomain.value.length) return 'itemStatsEmpty'
  if (monitor.applyCurrentSearchFilters && countActiveFilters.value) return 'itemStatsFiltered'
  return 'itemStats'
})

const applyCurrentSearchFilters = computed({
  get: () => monitor.applyCurrentSearchFilters,
  set: (value: boolean) => {
    monitor.setApplyCurrentSearchFilters(value)
    monitor.loadItemTimeline()
  }
})

const detailsUrl = computed<RouteLocationRaw | null>(() => {
  if (!monitor.item) return null
  const id = monitor.item.id
  if (monitor.type === 'newspaper' || monitor.type === 'mediaSource') {
    return { name: Routes.mediaSource.children.metadata.name, params: { media_source_id: id } }
  }
  if (monitor.type === 'topic') return { name: 'topic', params: { topic_id: id } }
  if (monitor.type === 'person' || monitor.type === 'location') {
    return { name: 'entity', params: { entity_id: id } }
  }
  if (monitor.type === 'textReuseCluster') {
    return { name: 'text-reuse-clusters', query: { q: `#${id}` } }
  }
  return null
})

const applyFilter = async (context: FilterContext) => {
  const { item, type, filters } = monitor
  if (!item || !type) {
    console.error('[Monitor] Cannot apply a filter without a selected item and type')
    return
  }
  const selectedItem: Entity = {
    ...item,
    label: 'label' in item && typeof item.label === 'string' ? item.label : item.id
  }
  const newFilter: FilterWithItems = {
    type,
    q: selectedItem.id,
    items: [selectedItem],
    context
  }
  if (!filters.some(containsFilter(newFilter))) {
    await monitor.updateFilters([...filters, newFilter])
  }
  monitor.hide()
}
</script>

<style lang="scss" scoped>
.monitor {
  width: min(400px, 100vw);

  h2 {
    font-size: inherit;
  }
}
.monitor-header-title {
  min-width: 0;
  overflow-wrap: anywhere;
}
</style>
<i18n lang="json">
{
  "en": {
    "noSelection": "There is no selection.",
    "reduce": "Reduce",
    "restore": "Restore",
    "tabs": {
      "selectedItem": "current selection"
    },
    "labels": {
      "applyCurrentSearchFilters": "apply current search filters ({count} filters)"
    },
    "itemStatsEmpty": "No results apparently",
    "itemStats": "<b class='number'>{count}</b> results in total (from {from} to {to})",
    "itemStatsFiltered": "<b class='number'>{count}</b> results from {from} to {to}, within current search:"
  }
}
</i18n>
