<template>
  <Modal
    class="Explorer"
    dialogClass="modal-dialog-scrollable modal-lg"
    :id="id"
    :show="isVisible"
    body-class="p-0"
    :title="title || $t('explore')"
    @close="emit(events.Hide)"
  >
    <template v-slot:modal-header-extra>
      <div class="p-3 border-bottom">
        <slot name="scope" />
        <b-button
          v-for="(availableType, i) in typeOptions"
          :key="i"
          class="mr-1 mt-1"
          variant="outline-primary"
          size="sm"
          @click="handleTypeChange(availableType)"
          :class="{ active: currentType === availableType }"
        >
          {{ $t(`labels.${availableType}`) }}
        </b-button>
        <div v-if="!isSliderType" class="small mt-2">
          <span v-if="isLoading">{{ $t('actions.loading') }}</span>
          <span
            v-else-if="searchQueryModel.length === 0"
            v-html="
              $t(
                `description.${searchingEnabled ? 'search' : 'facets'}`,
                {
                  searchQuery: searchQueryModel,
                  count: $n(totalResults)
                },
                totalResults
              )
            "
          />
          <span
            v-else
            v-html="
              $t(
                `description.${searchingEnabled ? 'search' : 'facets'}`,
                {
                  searchQuery: searchQueryModel,

                  count: $n(totalResults)
                },
                totalResults
              )
            "
          ></span>
        </div>
        <form v-if="searchingEnabled" @submit.prevent="search" class="mt-2">
          <div class="input-group">
            <b-form-input
              :placeholder="$t('searchField.placeholder', totalResults)"
              v-model.trim="searchQueryModel"
              autofocus
              data-testid="search-field"
            />
            <div class="input-group-append">
              <button type="button" class="btn btn-outline-primary pt-2 pb-1 px-2" @click="search">
                <div class="search-submit dripicons-search"></div>
              </button>
            </div>
          </div>
        </form>
      </div>
    </template>
    <div class="bg-light">
      <LoadingBlock v-if="isLoading" :label="$t('actions.loading')" :height="50" class="m-3" />
      <component
        v-if="isSliderType && isVisible"
        :is="currentType === 'ocrQuality' ? FilterDecimalRange : FilterDynamicRange"
        :key="currentType"
        class="Explorer__slider p-3"
        :facet-type="currentType"
        :facet-filters="modelValue"
        :is-filtered="modelValue.some(({ type }) => type === currentType)"
        :index="index"
        count-label="numbers.contentItems"
        @changed="applyFilters"
      >
        <template #description>{{ $t(`label.${currentType}.description`) }}</template>
      </component>
      <FacetExplorer
        v-if="!includes(RangeFacets, currentType)"
        :filterType="currentType"
        :itemType="currentType"
        :buckets="buckets"
        v-model="filter"
      >
        <template v-slot:pagination>
          <pagination
            :current-page="currentPage"
            @change="handlePageChange"
            :perPage="pageSize"
            :totalRows="totalResults"
            :showDescription="false"
          />
        </template>
      </FacetExplorer>
      <range-facet-explorer
        class="p-3"
        v-if="!isSliderType && includes(NumericRangeFacets, currentType)"
        :filter-type="currentType"
        :buckets="buckets"
        :range="range"
        v-model="filter"
      />
      <time-facet-explorer
        v-if="includes(TimeRangeFacets, currentType)"
        v-model="filter"
        :filter-type="currentType"
        :buckets="buckets"
      />
    </div>
    <template v-slot:modal-footer="{ close }">
      <b-button @click="close()" size="sm" variant="outline-primary">{{
        $t('actions.close')
      }}</b-button>
    </template>
  </Modal>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { v4 } from 'uuid'
// Assuming these imports are available and correctly typed
import { entities, topics, mediaSources, collections, getSearchFacetsService } from '@/services'
import Modal from 'impresso-ui-components/components/legacy/BModal.vue'
import FacetExplorer from './modules/FacetExplorer.vue'
import TimeFacetExplorer from './modules/TimeFacetExplorer.vue'
import RangeFacetExplorer from './modules/RangeFacetExplorer.vue'
import FilterDecimalRange from './modules/FilterDecimalRange.vue'
import FilterDynamicRange from './modules/FilterDynamicRange.vue'
import Pagination from './modules/Pagination.vue'
import Bucket from '@/models/Bucket'
import { RangeFacets, TimeRangeFacets } from '@/logic/facets'
import { NumericRangeFacets } from '@/logic/facets'
import { NumericContentItemsFacets } from '@/logic/filters'
import type { FacetType, Filter, FilterType } from '@/models'
import { useUserStore } from '@/stores/user'
import LoadingBlock from './LoadingBlock.vue'
import { includes } from '@/util/fn.js'

const userStore = useUserStore()
// --- Constants ---
const TypeToServiceMap = Object.freeze({
  person: entities,
  location: entities,
  organisation: entities,
  nag: entities,
  topic: topics,
  mediaSource: mediaSources,
  collection: collections
}) as Readonly<
  Record<
    string,
    typeof entities | typeof topics | typeof mediaSources | typeof collections | undefined
  >
>

const PageSize = 20
// The date chart needs all years at once.
const TimelinePageSize = 500

const Events = Object.freeze({
  Hide: 'onHide'
})

const AllSupportedFacetTypes: ReadonlyArray<FacetType> = [
  'location',
  'country',
  'person',
  'organisation',
  'nag',
  'language',
  'topic',
  'mediaSource',
  'year',
  'month',
  'textReuseClusterSize',
  'textReuseClusterLexicalOverlap',
  'textReuseClusterDayDelta',
  'daterange',
  'type',
  'partner',
  'copyright',
  'sourceType',
  'sourceMedium',
  'permissionExplore',
  'permissionGetTranscript',
  'permissionGetImage',
  'ocrQuality',
  'contentLength'
] as const // Use 'as const' for literal types

// --- Props & Emits ---
export interface ExplorerProps {
  title?: string
  modelValue: Filter[]
  searchingEnabled: boolean
  initialQ?: string
  isVisible: boolean
  initialType?: string
  includedTypes?: FacetType[]
  index?: string
}

const props = withDefaults(defineProps<ExplorerProps>(), {
  modelValue: () => [],
  searchingEnabled: false,
  index: 'search'
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: Filter[]): void
  (e: 'hide'): void
  (e: 'onHide'): void
}>()

// --- State ---
const id = ref<string | undefined>(undefined)
const uid = ref<string | undefined>(undefined)
const events = Events
const currentType = ref<FacetType>('mediaSource')
const currentPage = ref(1)
const totalResults = ref(0)
const buckets = ref<Bucket[]>([]) // Use your actual Bucket type
const range = ref<number[]>([])
const isLoading = ref(false)
// const isTimelineLoading = ref(false) // Not used in the original component, removed
const pageSize = computed(() =>
  includes(TimeRangeFacets, currentType.value) ? TimelinePageSize : PageSize
)
// These types load their own values and show them in the slider of the Search sidebar.
const isSliderType = computed(() => includes(NumericContentItemsFacets, currentType.value))

// --- Helper Functions ---
function buildServiceQueryParam(page: number, limit: number, type: FacetType, q?: string) {
  const query: Record<string, any> = {
    offset: (page - 1) * limit,
    limit
  }
  if (type === 'topic') {
    // The topics service only searches with `q`: it ignores a `string` filter.
    if (q != null && q.length > 0) query.q = q
  } else if (['person', 'location', 'nag', 'organisation'].includes(type)) {
    query.filters = [
      {
        type: 'type',
        q: type
      }
    ]
    if (q != null && q.length > 0) {
      query.filters.push({
        type: 'string',
        q
      })
    }
  } else if (q != null && q.length > 0) {
    query.term = q
  }
  return query
}

interface SearchParams {
  filters: Filter[]
  searchingEnabled: boolean
  type: FacetType
  searchQuery?: string
  currentPage: number
  pageSize: number
}
/**
 * Modality: refine existing search quereies using facets
 */
async function searchWithFacetService(searchParams: SearchParams): Promise<{
  totalResults: number
  buckets: Bucket[]
  range?: [number, number]
}> {
  const query = {
    filters: searchParams.filters,
    offset: (searchParams.currentPage - 1) * searchParams.pageSize,
    limit: searchParams.pageSize
  }
  const result = await getSearchFacetsService(props.index).get(searchParams.type, {
    query
  })
  return {
    totalResults: result.numBuckets,
    buckets: result.buckets.map(
      (d: any) =>
        new Bucket({
          ...d,
          item: d.item,
          type: searchParams.type
        })
    ) as any[],
    range:
      Number.isFinite(result.min) && Number.isFinite(result.max)
        ? ([result.min, result.max] as [number, number])
        : undefined
  }
}

async function searchWithService(searchParams: SearchParams): Promise<{
  totalResults: number
  buckets: Bucket[]
  range?: [number, number]
}> {
  const service = TypeToServiceMap[searchParams.type]
  if (!service) {
    console.warn(
      `[Explorer] No service found for filter type: ${searchParams.type}. Returning empty results.`
    )
  }
  const query = buildServiceQueryParam(
    searchParams.currentPage,
    searchParams.pageSize,
    searchParams.type,
    searchParams.searchQuery
  )
  console.info(`[Explorer] Fetching data from service  ${searchParams.type} with query:`, query)
  const response = await service
    .find({
      query
    })
    .then((res: { total?: number; pagination?: { total: number }; data: any[] }) => {
      console.info(
        `[Explorer] Successfully fetched data from service  ${searchParams.type} with query:`,
        query
      )
      if (res.pagination) {
        return {
          total: res.pagination.total,
          data: res.data
        }
      }
      return {
        total: res.total || 0,
        data: res.data
      }
    })
    .catch(err => {
      console.error(
        `[Explorer] Error fetching data from service  ${searchParams.type} with query:`,
        query,
        '\nError:',
        err
      )
      return {
        total: 0,
        data: []
      }
    })

  return {
    totalResults: response.total,
    buckets: response.data.map(
      (item: any) =>
        new Bucket({
          value: item.id,
          label: item.label ?? item.name ?? item.title ?? item.id,
          item,
          type: searchParams.type
        })
    ) as any[],
    range: undefined
  }
}

const handlePageChange = (page: number) => {
  currentPage.value = page
  search()
}

// --- Methods ---
const handleTypeChange = (type: FacetType) => {
  currentType.value = type
}

const applyFilters = (filters: Filter[]) => {
  emit('update:modelValue', filters)
  emit(events.Hide)
}

// Another type can be chosen while the options load: only the latest request counts.
let latestRequest = 0

/**
 * Triggers a search based on the current search parameters.
 */
async function search(): Promise<void> {
  if (!props.isVisible) return
  const request = ++latestRequest
  if (isSliderType.value) {
    isLoading.value = false
    return
  }

  buckets.value = []
  isLoading.value = true

  if (props.searchingEnabled) {
    await searchWithService(searchParameters.value).then(result => {
      if (request !== latestRequest) return
      totalResults.value = result.totalResults
      buckets.value = result.buckets
    })
  } else {
    await searchWithFacetService(searchParameters.value).then(result => {
      if (request !== latestRequest) return
      totalResults.value = result.totalResults
      buckets.value = result.buckets
    })
  }
  if (request === latestRequest) isLoading.value = false
}

const searchParameters = computed<SearchParams>(() => {
  return {
    filters: props.modelValue,
    searchingEnabled: props.searchingEnabled,
    type: currentType.value,
    searchQuery: searchQueryModel.value,
    currentPage: currentPage.value,
    pageSize: pageSize.value
  }
})

const typeOptions = computed<FacetType[]>(() => {
  let types = [] as FacetType[]
  if (props.includedTypes) {
    types = [...new Set(props.includedTypes)].filter(type =>
      (AllSupportedFacetTypes as readonly string[]).includes(type)
    )
  } else if (props.searchingEnabled) {
    types = ['newspaper', 'topic'] as FacetType[]
  }
  if (userStore.isLoggedIn) {
    types.push('collection')
  }
  return types
})

// Two-way binding for `v-model` on child components
const filter = computed({
  get() {
    return props.modelValue.find(({ type }) => type === currentType.value)
  },
  set(filterToSet) {
    if (!filterToSet) return

    const index = props.modelValue.findIndex(({ type }) => type === filterToSet.type)
    const updatedFilters = [...props.modelValue]
    if (index >= 0) updatedFilters[index] = filterToSet
    else updatedFilters.push(filterToSet)

    applyFilters(updatedFilters)
  }
})

const searchQueryModel = ref<string>(props.initialQ || '')

// --- Lifecycle & Watchers ---
onMounted(() => {
  uid.value = v4()
  id.value = `facet-explorer-modal-${uid.value}`
})

// Watch initialType to set currentType
watch(
  () => props.initialType,
  () => {
    if (props.initialType == null) {
      // Must check if typeOptions has data before accessing index 0
      if (typeOptions.value.length > 0) {
        currentType.value = typeOptions.value[0]
      }
    } else {
      currentType.value = props.initialType as FacetType
    }
  },
  { immediate: true }
)

// Opening or switching scope can also change the type. Load only the final selection.
watch(
  [() => props.isVisible, currentType, () => props.searchingEnabled],
  ([visible, type, mode], [wasVisible, , previousMode]) => {
    if (!visible) {
      latestRequest++
      return
    }
    currentPage.value = 1
    if (!wasVisible) searchQueryModel.value = props.initialQ ?? ''
    if (!wasVisible || mode !== previousMode) {
      const preferred = wasVisible ? type : (props.initialType as FacetType | undefined)
      const next =
        preferred && typeOptions.value.includes(preferred) ? preferred : typeOptions.value[0]
      if (next && next !== type) {
        currentType.value = next
        return
      }
    }
    search()
  }
)
</script>

<style lang="css">
/* the value of the right handle is wider than the space next to it */
.Explorer__slider {
  overflow-x: clip;
}
.Explorer {
  color: var(--impresso-color-black);
}
.Explorer .input-group input {
  border-color: var(--impresso-color-black);
  border-top-left-radius: var(--border-radius-sm);
  border-bottom-left-radius: var(--border-radius-sm);
}
</style>

<i18n lang="json">
{
  "en": {
    "explore": "Refine your search with additional filters",
    "description": {
      "search": "It looks like there are <b>no available options</b> matching '{searchQuery}' | ... Just <b>one</b> option matching '{searchQuery}' | Select among <b>{count}</b> options matching '{searchQuery}'",
      "facets": "It looks like there are <b>no available options</b> using current search  | ... Just <b>one</b> option to refine your search | Select among <b>{count}</b> options to refine your search "
    },
    "searchField": {
      "placeholder": "...|There is only one choice...|Search one of {n} available choices",
      "notAvailable": "...|There is only one choice:|Pick one of the <span class='number'>{n}</span> available choiches:"
    },
    "labels": {
      "daterange": "by date",
      "location": "location",
      "organisation": "organisation",
      "nag": "news agency",
      "country": "country",
      "person": "person",
      "language": "language",
      "topic": "topic",
      "newspaper": "newspaper",
      "mediaSource": "media source",
      "collection": "collection",
      "year": "year",
      "month": "month",
      "type": "item type",
      "partner": "provider",
      "copyright": "copyright status",
      "sourceType": "media type",
      "sourceMedium": "source medium",
      "permissionExplore": "availability in Web App",
      "permissionGetTranscript": "transcript availability",
      "permissionGetImage": "facsimile availability",
      "ocrQuality": "OCR quality",
      "contentLength": "transcript length",
      "textReuseClusterSize": "cluster size",
      "textReuseClusterLexicalOverlap": "cluster lexical overlap",
      "textReuseClusterDayDelta": "cluster span in days"
    }
  }
}
</i18n>
