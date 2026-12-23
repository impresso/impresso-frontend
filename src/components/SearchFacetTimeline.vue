<template>
  <div class="SearchFacetTimeline">
    <slot name="beforeHeader"></slot>
    <slot name="header" :total="total" :values="timelineValues" :status="status">
      <h5 class="m-0 font-size-inherit font-weight-bold" v-if="props.title">
        <span v-html="props.title"></span>
      </h5>
    </slot>
    <slot name="afterHeader"></slot>

    <div :class="props.itemsClass" style="min-height: 100px">
      <LoadingBlock v-if="status === 'loading'" :height="85" />

      <div v-if="status === 'error'" class="p-1">
        <Alert type="warning" :closable="false">
          <span v-html="props.errorLoadingItemsMessage"></span>
        </Alert>
      </div>

      <div v-if="status === 'success' && !timelineValues.length" class="p-3">
        <Alert
          type="info"
          class="border border-info"
          :closable="false"
          v-html="props.listIsEmptyMessage"
        />
      </div>

      <Timeline
        v-if="status === 'success' && timelineValues.length"
        :values="timelineValues"
        :height="props.height"
        :domain="props.domain"
        :brushable="false"
      >
        <template #default="{ tooltip }">
          <slot name="tooltip" :tooltip="tooltip" :values="timelineValues" :total="total">
            <div class="p-2">{{ tooltip }}</div>
          </slot>
        </template>
      </Timeline>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { FeathersError } from '@feathersjs/errors'
import type { Filter, FacetType } from '@/models'
import { useTimelineFacet } from '@/composables/useTimelineFacet'
import type { TimelineFacetStatus } from '@/composables/useTimelineFacet'
import LoadingBlock from '@/components/LoadingBlock.vue'
import Alert from 'impresso-ui-components/components/Alert.vue'
import Timeline from '@/components/modules/Timeline.vue'
import { facetToTimelineValues } from '@/logic/facets'
import type { TimelineValue } from '@/logic/facets'

export interface SearchFacetTimelineState {
  status: TimelineFacetStatus
  total: number
  values: TimelineValue[]
  error: FeathersError | null
}

export interface SearchFacetTimelineProps {
  title?: string
  searchIndex?: string
  facetType: FacetType
  filters?: Filter[]
  limit?: number
  fetchItemsWhenVisible?: boolean
  errorLoadingItemsMessage?: string
  listIsEmptyMessage?: string
  itemsClass?: string
  height?: string
  domain?: (string | number | Date)[]
}

const props = withDefaults(defineProps<SearchFacetTimelineProps>(), {
  title: '',
  searchIndex: 'search',
  filters: () => [],
  limit: 400,
  fetchItemsWhenVisible: true,
  errorLoadingItemsMessage: 'errorLoadingItems',
  listIsEmptyMessage: 'listIsEmpty',
  itemsClass: 'p-2',
  height: '85px'
})

const emit = defineEmits<{
  (e: 'update:state', value: SearchFacetTimelineState): void
}>()

const { facet, status, error, fetchTimelineFacet } = useTimelineFacet()
const latestQueryFingerprint = ref('')

const timelineValues = computed<TimelineValue[]>(() => {
  if (!facet.value) return []
  return facetToTimelineValues(facet.value)
})

const total = computed(() => timelineValues.value.reduce((sum, item) => sum + (item.count ?? 0), 0))

const timelineState = computed<SearchFacetTimelineState>(() => ({
  status: status.value,
  total: total.value,
  values: timelineValues.value,
  error: error.value
}))

const queryPayload = computed(() => ({
  index: props.searchIndex,
  facetType: props.facetType,
  limit: props.limit,
  filters: props.filters
}))

const stableStringify = (value: unknown): string => {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  const sortedEntries = Object.entries(value as Record<string, unknown>)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, val]) => `${JSON.stringify(key)}:${stableStringify(val)}`)
  return `{${sortedEntries.join(',')}}`
}

const fetchFacet = async () => {
  if (!props.fetchItemsWhenVisible) return

  const fingerprint = stableStringify(queryPayload.value)
  if (latestQueryFingerprint.value === fingerprint && status.value === 'success') {
    // Nothing to load, but the parent may have reset its copy of the state.
    emit('update:state', timelineState.value)
    return
  }

  latestQueryFingerprint.value = fingerprint
  await fetchTimelineFacet({
    searchIndex: props.searchIndex,
    facetType: props.facetType,
    filters: props.filters,
    limit: props.limit
  })
}

watch(
  timelineState,
  value => {
    emit('update:state', value)
  },
  { immediate: true }
)

watch(
  () => props.fetchItemsWhenVisible,
  value => {
    if (value && status.value === 'idle') fetchFacet()
  },
  { immediate: true }
)

watch(
  () => [props.searchIndex, props.facetType, props.filters, props.limit],
  () => fetchFacet(),
  { deep: true }
)
</script>
