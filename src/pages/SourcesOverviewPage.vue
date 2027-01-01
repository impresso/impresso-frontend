<script setup lang="ts">
import Ellipsis from '@/components/modules/Ellipsis.vue'
import SearchSidebar from '@/components/modules/SearchSidebar.vue'
import PageNavbarHeading from '@/components/PageNavbarHeading.vue'
import SourcesOverviewTimeline, {
  type TimelineViewport,
  type TooltipPosition
} from '@/components/sourcesOverview/SourcesOverviewTimeline.vue'
import { buildEmptyFacets, SearchDecimalFacetTypes, SearchDynamicFacetTypes } from '@/logic/facets'
import { serializeFilters, SupportedFiltersByContext, TextContentItemFacets } from '@/logic/filters'
import {
  DefaultSourcesOrder,
  sortSources,
  toSourcesOrder,
  type SourcesOrder
} from '@/logic/sourcesOrder'
import FacetModel from '@/models/Facet'
import { CommonQueryParameters } from '@/router/util'
import {
  searchFacets as searchFacetsService,
  stats as statsService,
  filtersItems as filterItemsService
} from '@/services'
import { watch } from 'vue'
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { DataValue } from '@/components/sourcesOverview/SourcesOverviewDateValueItem.vue'
import type { MediaSource } from '@/models/generated/canonical'
import InfoButton from '@/components/base/InfoButton.vue'
import SourceOverviewLegend from '@/components/sourcesOverview/SourceOverviewLegend.vue'
import SourceOverviewOrder from '@/components/sourcesOverview/SourceOverviewOrder.vue'
import SourceOverviewNavigator from '@/components/sourcesOverview/SourceOverviewNavigator.vue'
import SourcesOverviewModal from '@/components/sourcesOverview/SourcesOverviewModal.vue'
import SourceOverviewMiniTimeline from '@/components/sourcesOverview/SourceOverviewMiniTimeline.vue'
import { useSelectionMonitorStore } from '@/stores/selectionMonitor'
import SearchResultsSummary from '@/components/modules/SearchResultsSummary.vue'
import Autocomplete from '@/components/Autocomplete.vue'
import RefineFiltersButton from '@/components/RefineFiltersButton.vue'
import { Filter } from '@/models'
import type { FacetType } from '@/models'
import { useSettingsStore } from '@/stores/settings'
import { useUserStore } from '@/stores/user'
import MediaTypeSwitch, { MediaType } from '@/components/MediaTypeSwitch.vue'
/** User-specific facets that require authentication. */
const UserFacetTypes = ['collection'] satisfies FacetType[]

interface Props {
  filtersWithItems?: Array<any>
  filters?: Array<any>
  onFiltersChanged?: (newFilters: Array<Filter>) => void
}

const props = withDefaults(defineProps<Props>(), {
  filters: () => [],
  filtersWithItems: () => [],
  onFiltersChanged: () => {}
})

const emit = defineEmits<{
  (e: 'filtersChanged', newFilters: Array<Filter>): void
}>()

const refineFiltersButtonRef = ref<InstanceType<typeof RefineFiltersButton> | null>(null)

const onSuggestion = (suggestion: Filter | Filter[]) => {
  console.log('Suggestion submitted:', suggestion)
  emit('filtersChanged', props.filters.concat(suggestion))
}

const allowedFilters = computed(() => {
  return props.filters.filter(({ type }) => SupportedFiltersByContext.search.includes(type))
})
const pageTitleKey = computed(() => {
  if (isLoading.value) return 'pageTitle-loading'
  return allowedFilters.value.length ? 'pageTitle-filtered' : 'pageTitle'
})
const allowedFiltersWithItems = computed(() => {
  return props.filtersWithItems.filter(({ type }) =>
    SupportedFiltersByContext.search.includes(type)
  )
})
const dateRangeBounds = computed<{ min: Date; max: Date }>(() => {
  const allDates: Date[] = dataValues.value.flatMap((dv: DataValue<MediaSource>) => dv.dateRange)
  return allDates.reduce(
    (bounds: { min: Date; max: Date }, date: Date) => ({
      min: date < bounds.min ? date : bounds.min,
      max: date > bounds.max ? date : bounds.max
    }),
    { min: new Date('2030-12-31'), max: new Date('1700-01-01') }
  )
})

const minStartDate = computed(() => dateRangeBounds.value.min)
const maxEndDate = computed(() => dateRangeBounds.value.max)

const totalContentItems = computed(() => dataValues.value.reduce((sum, dv) => sum + dv.value, 0))
const facets = ref([])
const dataValues = ref<DataValue<MediaSource>[]>([])
const isLoading = ref(true)
const totalResults = ref(0)
const settingsStore = useSettingsStore()
const userStore = useUserStore()
const route = useRoute()
const router = useRouter()
const isHelperModalVisible = ref(settingsStore.showGettingStartedInSourcesOverview)

const loadCollectionsFlag = computed({
  get() {
    return route.query.c === '1'
  },
  set(loadCollections: boolean) {
    const query = { ...route.query }
    if (loadCollections) {
      query.c = '1'
    } else {
      delete query.c
    }
    router.push({ query }).catch(() => {})
  }
})

const sourcesOrder = computed<SourcesOrder>({
  get() {
    return toSourcesOrder(route.query[CommonQueryParameters.VisualisationOrderBy])
  },
  set(order) {
    router.push({
      query: {
        ...route.query,
        [CommonQueryParameters.VisualisationOrderBy]:
          order === DefaultSourcesOrder ? undefined : order
      }
    })
  }
})

const sortedDataValues = computed(() => sortSources(dataValues.value, sourcesOrder.value))

// `post`: the timeline must have drawn the new order before it can scroll to it
watch(
  [sourcesOrder, dataValues],
  ([order], [previousOrder]) => {
    if (order !== previousOrder || order !== DefaultSourcesOrder) {
      timelineRef.value?.scrollToFirstRows()
    }
  },
  { flush: 'post' }
)

const shouldLoadCollections = computed(() => userStore.isLoggedIn && loadCollectionsFlag.value)

const visualisationSettingsDefaults = {
  normalize: false,
  fitToContainerWidth: false,
  minimumGap: 10,
  minimumVerticalGap: 50,
  minimumVerticalHeight: 4,
  withPowerScale: true
} as const

const normalize = ref(visualisationSettingsDefaults.normalize)
const fitToContainerWidth = ref(visualisationSettingsDefaults.fitToContainerWidth)
const minimumGap = ref<number>(visualisationSettingsDefaults.minimumGap)
const minimumVerticalGap = ref<number>(visualisationSettingsDefaults.minimumVerticalGap)
const minimumVerticalHeight = ref<number>(visualisationSettingsDefaults.minimumVerticalHeight)
const withPowerScale = ref(visualisationSettingsDefaults.withPowerScale)
const timelineViewport = ref<TimelineViewport | null>(null)
const selectedId = ref<string | null>(null)
const selectedIdx = computed<number | null>(() => {
  const idx = sortedDataValues.value.findIndex(({ id }) => id === selectedId.value)
  return idx === -1 ? null : idx
})
const timelineRef = ref<InstanceType<typeof SourcesOverviewTimeline>>()
const mediaType = ref<MediaType>('radio_broadcast')

const resetVisualisationSettings = () => {
  normalize.value = visualisationSettingsDefaults.normalize
  fitToContainerWidth.value = visualisationSettingsDefaults.fitToContainerWidth
  minimumGap.value = visualisationSettingsDefaults.minimumGap
  minimumVerticalGap.value = visualisationSettingsDefaults.minimumVerticalGap
  minimumVerticalHeight.value = visualisationSettingsDefaults.minimumVerticalHeight
  withPowerScale.value = visualisationSettingsDefaults.withPowerScale
}

const isNavigatorReduced = computed({
  get: () => settingsStore.sourcesOverviewNavigatorReduced,
  set: (reduced: boolean) => settingsStore.setSourcesOverviewNavigatorReduced(reduced)
})
const selectionMonitorStore = useSelectionMonitorStore()

const handleTooltipClick = (pos: TooltipPosition) => {
  const item = sortedDataValues.value[pos.idx]
  if (item) {
    selectedId.value = item.id
    selectionMonitorStore.show({
      item,
      searchIndex: 'search',
      type: 'mediaSource',
      applyCurrentSearchFilters: true,
      displayCurrentSearchFilters: true
    })
  }
}

const handleScrollUpdate = (updated: TimelineViewport) => {
  timelineViewport.value = updated
  timelineRef.value?.scrollTo(updated.scrollLeft, updated.scrollTop)
}

const toggleOpenHelperModal = (isOpen: boolean) => {
  isHelperModalVisible.value = isOpen
  // The guide opens by itself until the user closes it for the first time.
  if (!isOpen) settingsStore.setShowGettingStartedInSourcesOverview(false)
}

const initializeMediaTypeFromFilters = () => {
  const sourceTypeFilter = props.filters.find(f => f.type === 'sourceType')
  if (sourceTypeFilter) {
    const filterValue = sourceTypeFilter as Filter
    if (filterValue.context === 'exclude') {
      if (filterValue.q === 'radio') {
        mediaType.value = 'newspaper'
      } else if (filterValue.q === 'newspaper') {
        mediaType.value = 'radio_broadcast'
      } else {
        mediaType.value = 'both'
      }
    } else if (filterValue.q === 'radio_broadcast' || filterValue.q === 'newspaper') {
      mediaType.value = filterValue.q as MediaType
    } else {
      mediaType.value = 'both'
    }
  } else {
    mediaType.value = 'both'
  }
}

watch(
  // compared as text, because every change of the address creates new filter objects
  [() => serializeFilters(allowedFilters.value), shouldLoadCollections],
  async (_newValues, _oldValues, onCleanup) => {
    const newVal = allowedFilters.value
    // a slow response must not replace the results of newer filters
    let isStale = false
    onCleanup(() => {
      isStale = true
    })
    selectedId.value = null
    selectionMonitorStore.hide()
    isLoading.value = true
    totalResults.value = 0

    initializeMediaTypeFromFilters()
    const decimalRangeFacets = buildEmptyFacets(SearchDecimalFacetTypes)
    const dynamicFacets = buildEmptyFacets(SearchDynamicFacetTypes)
    const [facetsItems, timelineFacets, userFacets] = await Promise.all([
      searchFacetsService
        .find({
          query: {
            facets: TextContentItemFacets,
            filters: newVal
          }
        })
        .then(response => response.data.map(f => new FacetModel(f as any))),
      searchFacetsService
        .find({
          query: {
            facets: ['year'],
            filters: newVal,
            limit: 300 // get all values
          }
        })
        .then(response => response.data.map(f => new FacetModel(f as any))),
      shouldLoadCollections.value
        ? searchFacetsService
            .find({
              query: {
                facets: UserFacetTypes,
                filters: newVal
              }
            })
            .then(response => response.data.map(f => new FacetModel(f as any)))
        : Promise.resolve([])
    ])
    if (isStale) return
    facets.value = [
      ...timelineFacets,
      ...dynamicFacets,
      ...decimalRangeFacets,
      ...facetsItems,
      ...userFacets
    ]
    const statsItems = await statsService.find({
      query: {
        facet: 'mediaSource',
        domain: 'time',
        index: 'search',
        filters: serializeFilters(newVal)
      }
    })
    if (isStale) return
    // for each Media Source, get the item fom filter itm service to be used in the timeline
    const mediaSourceIds = Object.keys(statsItems.itemsDictionary)
    const mediaSources = await filterItemsService
      .find({
        query: { filters: serializeFilters([{ type: 'mediaSource', q: mediaSourceIds }]) }
      })
      .then(({ filtersWithItems }) => {
        if (Array.isArray(filtersWithItems) && filtersWithItems.length > 0) {
          return filtersWithItems[0].items || []
        }
        return []
      })
    if (isStale) return

    const mediaSourcesById = mediaSources.reduce(
      (acc: Record<string, MediaSource>, item: MediaSource) => {
        acc[item.id] = item
        return acc
      },
      {} as Record<string, MediaSource>
    )

    const dataValuesByMediaSourceId: Record<string, DataValue<MediaSource>[]> =
      statsItems.items.reduce(
        (
          acc: Record<string, DataValue<MediaSource>[]>,
          d: {
            domain: string
            value: {
              count: number
              items: {
                term: string
                count: number
              }[]
            }
          }
        ) => {
          d.value.items.forEach(item => {
            if (!acc[item.term]) {
              acc[item.term] = []
            }
            const date = new Date(d.domain)
            let startDate = new Date(date.getFullYear(), 0, 1)
            let endDate = new Date(date.getFullYear(), 11, 31)
            if (statsItems.meta.resolution === 'month') {
              startDate = new Date(date.getFullYear(), date.getMonth(), 1)
              endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0)
            } else if (statsItems.meta.resolution === 'day') {
              startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate())
              endDate = new Date(date.getFullYear(), date.getMonth(), date.getDate())
            }
            acc[item.term].push({
              id: `${item.term}-${d.domain}`,
              date: startDate,
              dateRange: [startDate, endDate],
              value: item.count,
              label: item.term
            } as DataValue<MediaSource>)
          })
          return acc
        },
        {} as Record<string, DataValue<MediaSource>[]>
      )

    dataValues.value = Object.entries(dataValuesByMediaSourceId).map(([mediaSourceId, values]) => {
      const allDates = values.flatMap(v => [v.dateRange[0], v.dateRange[1]])
      const minDate = new Date(Math.min(...allDates.map(d => d.getTime())))
      const maxDate = new Date(Math.max(...allDates.map(d => d.getTime())))
      const totalValue = values.reduce((sum, v) => sum + v.value, 0)
      const label = statsItems.itemsDictionary[mediaSourceId] ?? mediaSourceId
      return {
        id: mediaSourceId,
        date: minDate,
        dateRange: [minDate, maxDate],
        value: totalValue,
        label,
        item: mediaSourcesById[mediaSourceId],
        dataValues: values
      } as DataValue<MediaSource>
    })
    totalResults.value = dataValues.value.length
    isLoading.value = false

    // Lading
  },
  { immediate: true }
)

const changeMediaTypeFilter = (v: MediaType) => {
  mediaType.value = v
  const filtervalue = v === 'both' ? ['newspaper', 'radio_broadcast'] : v
  // check if there is already a mediaFilterType
  if (props.filters.some(f => f.type === 'sourceType')) {
    emit('filtersChanged', [
      ...props.filters.filter(f => f.type !== 'sourceType'),
      { type: 'sourceType', q: filtervalue }
    ])
  } else {
    emit('filtersChanged', [...props.filters, { type: 'sourceType', q: filtervalue }])
  }
}

onMounted(() => {
  facets.value = []
})
</script>

<template>
  <i-layout class="SearchOverviewPage">
    <SearchSidebar
      width="350px"
      :filters="allowedFiltersWithItems"
      :facets="facets"
      contextTag="search"
      @changed="emit('filtersChanged', $event)"
    >
      <template #tabs>
        <b-tabs pills class="mx-2 pt-2">
          <template v-slot:tabs-end>
            <b-nav-item :to="{ name: 'sources' }" class="active" active-class="none">
              <span v-html="$t('pageLabel' + (isLoading ? '-loading' : ''))" />
            </b-nav-item>
          </template>
        </b-tabs>
      </template>
      <template v-slot:header="{ focusHandler }">
        <div class="d-flex gap-1 mb-2">
          <Autocomplete
            @submit="onSuggestion"
            @open-explorer="refineFiltersButtonRef?.openExplorer($event)"
            @input-focus="focusHandler"
            :filters="filters"
          >
            <template #extra-actions>
              <RefineFiltersButton
                ref="refineFiltersButtonRef"
                :filters="filters"
                @filters-changed="emit('filtersChanged', $event)"
              />
            </template>
          </Autocomplete>
        </div>
      </template>
      <template v-slot:after-facets>
        <div class="p-3">
          <b-form-checkbox v-model="loadCollectionsFlag" switch>
            {{ $t('label_loadCollection') }}
          </b-form-checkbox>
        </div>
      </template>
    </SearchSidebar>
    <i-layout-section main>
      <template v-slot:header>
        <PageNavbarHeading :label="$t('sectionLabel')" :title="$t(pageTitleKey)">
          <template #actions>
            <li>
              <div
                class="d-block mb-1"
                :class="{
                  'text-muted': isLoading
                }"
              >
                {{ $t('label_mediaType') }}
              </div>
              <MediaTypeSwitch
                class="small"
                :model-value="mediaType"
                @update:model-value="changeMediaTypeFilter"
                :disabled="isLoading"
              />
            </li>
          </template>
          <template #summaryActions>
            <div class="d-flex flex-column gap-2">
              <div
                class="d-flex flex-wrap flex-md-nowrap align-items-center justify-content-md-end gap-2"
              >
                <SourceOverviewLegend
                  :normalize-locally="normalize"
                  :with-power-scale="withPowerScale"
                />
                <b-button
                  size="sm"
                  variant="outline-secondary"
                  type="button"
                  @click="toggleOpenHelperModal(true)"
                >
                  {{ $t('gettingStarted') }}
                </b-button>
                <b-dropdown size="sm" variant="outline-secondary" right containsForm>
                  <template #button-content> {{ $t('visualisationSettings') }}</template>
                  <section class="py-2">
                    <div
                      class="d-flex align-items-center justify-content-between mx-3 py-2 gap-2 border-bottom"
                    >
                      <b-form-checkbox v-model="normalize" switch>
                        <span class="no-small-caps">{{ $t('normalizeLocally') }}</span>
                      </b-form-checkbox>
                      <InfoButton
                        :name="$t('normalizeLocallyInfoTitle')"
                        :defaultContent="$t('normalizeLocallyInfoDescription')"
                      >
                      </InfoButton>
                    </div>

                    <div class="d-flex align-items-center justify-content-between px-3 py-2 gap-2">
                      <b-form-checkbox v-model="fitToContainerWidth" switch>
                        <span class="no-small-caps">{{ $t('fitToContainerWidth') }}</span>
                      </b-form-checkbox>
                      <InfoButton
                        :name="$t('fitToContainerWidthInfoTitle')"
                        :defaultContent="$t('fitToContainerWidthInfoDescription')"
                      >
                      </InfoButton>
                    </div>

                    <div class="mx-3 my-2 pb-3 border-bottom">
                      <span class="text-muted small">{{ $t('minimumGap') }}</span>
                      <b-form-input
                        type="number"
                        v-model.number="minimumGap"
                        min="10"
                        step="1"
                        :disabled="fitToContainerWidth"
                        class="rounded-sm form-control-sm"
                      ></b-form-input>
                    </div>
                    <div class="mx-3 my-2">
                      <span class="text-muted small">{{ $t('minimumVerticalGap') }}</span>
                      <b-form-input
                        type="number"
                        v-model.number="minimumVerticalGap"
                        min="15"
                        step="1"
                        class="rounded-sm form-control-sm"
                      ></b-form-input>
                    </div>
                    <div class="mx-3 my-2">
                      <span class="text-muted small">{{ $t('minimumVerticalHeight') }}</span>
                      <b-form-input
                        type="number"
                        v-model.number="minimumVerticalHeight"
                        :min="1"
                        :max="minimumVerticalGap"
                        step="1"
                        class="rounded-sm form-control-sm"
                      ></b-form-input>
                    </div>
                    <div class="d-flex align-items-center justify-content-between mx-3 py-2 gap-2">
                      <b-form-checkbox v-model="withPowerScale" switch>
                        <span class="no-small-caps">{{ $t('withPowerScale') }}</span>
                      </b-form-checkbox>
                      <InfoButton
                        :name="$t('withPowerScaleInfoTitle')"
                        :defaultContent="$t('withPowerScaleInfoDescription')"
                      >
                      </InfoButton>
                    </div>
                    <div class="border-top px-3 pt-3">
                      <b-button
                        size="sm"
                        variant="outline-secondary"
                        type="button"
                        @click="resetVisualisationSettings"
                      >
                        {{ $t('resetVisualisationSettings') }}
                      </b-button>
                    </div>
                  </section>
                </b-dropdown>
              </div>
              <div class="d-flex justify-content-md-end">
                <SourceOverviewOrder v-model="sourcesOrder" />
              </div>
            </div>
          </template>
          <template #summary>
            <Ellipsis v-bind:initialHeight="70" :additional-height="50">
              <SearchResultsSummary
                :isLoading="isLoading"
                group-by="articles"
                :search-query="{ filters: allowedFiltersWithItems }"
                :totalRows="totalContentItems"
                v-memo="[
                  isLoading,
                  totalContentItems,
                  totalResults,
                  minStartDate?.getTime?.(),
                  maxEndDate?.getTime?.(),
                  allowedFiltersWithItems
                ]"
              >
                <template #beforeSummary>
                  <div v-if="isLoading">Loading...</div>
                  <div v-else>
                    <span
                      v-html="
                        $t('numbers.contentItems', { n: $n(totalContentItems) }, totalContentItems)
                      "
                    ></span>
                    {{ $t('sources_overview_page_summary', { total: totalResults }, totalResults) }}
                    <span
                      v-if="dataValues.length"
                      v-html="
                        $t('dates.fromTo', {
                          from: $d(minStartDate, 'short'),
                          to: $d(maxEndDate, 'short')
                        })
                      "
                    ></span>
                  </div>
                </template>
              </SearchResultsSummary>
            </Ellipsis>
          </template>
        </PageNavbarHeading>
      </template>
      <SourcesOverviewTimeline
        ref="timelineRef"
        :normalizeLocally="normalize"
        class="h-100"
        :fitToContainerWidth="fitToContainerWidth"
        :startDate="minStartDate"
        :endDate="maxEndDate"
        :dataValues="sortedDataValues"
        :minimumGap="minimumGap"
        :minimumVerticalGap="minimumVerticalGap"
        :minimumVerticalHeight="minimumVerticalHeight"
        :scaleExponent="withPowerScale ? 4 : 1"
        @viewport-change="timelineViewport = $event"
        @tooltip-click="handleTooltipClick"
        :selected-idx="selectedIdx"
      />
      <div class="position-absolute top-0 right-0 left-0 bottom-0 pointer-events-none">
        <SourceOverviewNavigator
          @update:tooltipPosition="handleScrollUpdate"
          :tooltip-position="dataValues.length ? timelineViewport : null"
          v-model:reduced="isNavigatorReduced"
          :z-index="900"
        >
          <template #minimap>
            <SourceOverviewMiniTimeline
              :startDate="minStartDate"
              :endDate="maxEndDate"
              :dataValues="sortedDataValues"
              :containerWidth="250"
              :height="200"
            />
          </template>
        </SourceOverviewNavigator>
      </div>

      <SourcesOverviewModal
        :isVisible="isHelperModalVisible"
        :filters="allowedFiltersWithItems"
        @dismiss="toggleOpenHelperModal(false)"
      ></SourcesOverviewModal>
    </i-layout-section>
  </i-layout>
</template>

<i18n lang="json">
{
  "en": {
    "pageLabel": "Corpus overview",
    "sectionLabel": "Explore",
    "pageTitle": "Corpus overview",
    "pageTitle-filtered": "Corpus overview of your search",
    "pageLabel-loading": "Loading...",
    "pageTitle-loading": "Loading...",
    "sources_overview_page_summary": "0 media sources | in 1 media source | in {total} media sources",
    "visualisationSettings": "Visualisation Settings",
    "normalizeLocally": "Normalize Data per source",
    "normalizeLocallyInfoTitle": "Normalize Data per Source",
    "normalizeLocallyInfoDescription": "When enabled, the data for each media source is normalized individually, allowing for better comparison between sources with varying content volumes.",
    "fitToContainerWidth": "Fit to screen Width",
    "fitToContainerWidthInfoTitle": "Fit to screen Width",
    "fitToContainerWidthInfoDescription": "When enabled, the timeline will adjust its width to fit the container, providing an optimal viewing experience across different screen sizes.",
    "minimumVerticalGap": "Vertical bar height (px)",
    "minimumGap": "Horizontal bar width (px)",
    "minimumVerticalHeight": "Minimum height for lower values (px)",
    "withPowerScale": "Apply Power Scale",
    "withPowerScaleInfoTitle": "Apply Power Scale",
    "withPowerScaleInfoDescription": "When enabled, bar heights use a power scale: peaks stand out, and low values look almost flat. Disable it to compare lower values.",
    "resetVisualisationSettings": "Reset visualisation settings",
    "gettingStarted": "Getting Started Guide",
    "label_loadCollection": "Enable Collections",
    "label_mediaType": "Media Type"
  }
}
</i18n>
