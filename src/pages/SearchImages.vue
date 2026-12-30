<template>
  <i-layout class="search-images">
    <SearchSidebar
      width="380px"
      :filters="availableFiltersWithItems"
      :ignored-filter-types="ignoredFilterTypes"
      :facets="facets"
      contextTag="images"
      searchIndex="images"
      @changed="handleFiltersChanged"
    >
      <template v-slot:header>
        <div class="mb-2">
          <filter-image-upload v-if="enableUpload" />
          <search-input ref="searchInputRef" @submit="onSearchQuery" />
          <!-- next to the filter pills, because it is combined with them -->
          <div
            v-if="similarToImage"
            class="ImageItemSimilar p-1 mt-2 bg-white rounded drop-shadow d-flex gap-3"
          >
            <div class="flex-shrink-1">
              <auth-img
                class="h-100"
                v-if="similarToImage.previewUrl"
                :src="similarToImage.previewUrl"
              />
            </div>
            <div class="align-self-between">
              <span class="very-small-caps">{{ $t('similar_to_image') }}</span>
              <media-source-label
                :item="{
                  id: similarToImage.mediaSourceRef?.id || '',
                  name: similarToImage.mediaSourceRef?.name || '',
                  type: 'newspaper'
                }"
              ></media-source-label>

              <p v-if="similarToImage.date" class="small m-0">
                {{ $d(similarToImage.date, 'long') }}
                <span class="text-nowrap">
                  &mdash;
                  {{
                    similarToImage.pageNumbers
                      ? $t('pageNumber', { n: similarToImage.pageNumbers.join(', ') })
                      : ''
                  }}
                </span>
              </p>
            </div>
            <div class="flex-shrink-1 ml-auto">
              <button
                class="ImageItemSimilar__remove btn btn-transparent"
                @click.prevent="onRemoveSimilarTo"
              >
                <icon name="cross" />
              </button>
            </div>
          </div>
        </div>
      </template>
      <b-form-group class="mx-3">
        <b-form-checkbox v-model="isFront" switch>
          {{ $t('label.isFront') }}
        </b-form-checkbox>
      </b-form-group>
    </SearchSidebar>

    <i-layout-section main>
      <template v-slot:header>
        <PageNavbarHeading :label="$t('search')" :title="$t('searchImages')">
          <template #actions>
            <b-button
              size="sm"
              variant="outline-primary"
              :disabled="!canLoadRandomPage"
              @click="loadRandomPage"
            >
              {{ $t('actions.loadRandomPage') }}
            </b-button>
          </template>
        </PageNavbarHeading>
        <b-navbar type="light" variant="light" class="border-bottom py-0 px-3">
          <b-navbar-nav class="border-right flex-grow-1 py-2">
            <ellipsis :initialHeight="60">
              <search-results-summary
                :isLoading="isLoading"
                :groupBy="'images'"
                :searchQuery="{ filters: availableFiltersWithItems }"
                :totalRows="paginationTotalRows"
              >
                <template #beforeSummary>
                  <span v-if="similarToImage">
                    {{ $t('topResultsSimilarToImage', { imageId: similarToImage.id }) }}
                  </span>
                </template>
              </search-results-summary>
            </ellipsis>
          </b-navbar-nav>
          <b-navbar-nav class="ml-auto pl-2 align-items-center" v-if="!similarToImage">
            <label class="mr-1 mb-0 text-nowrap">{{ $t('label_order') }}</label>
            <i-dropdown
              v-model="orderBy"
              :options="translatedOrderByOptions"
              size="sm"
              variant="outline-primary"
              class="pl-1"
            />
          </b-navbar-nav>
          <b-navbar-nav class="ml-auto pl-2 align-items-center" v-else>
            <label class="mr-1 mb-0 text-nowrap">{{ $t('label_order') }}</label>
            <b class="small-caps font-weight-bold">{{ $t('sort_by_similarity') }}</b>
            <label class="ml-3 mr-1 mb-0 text-nowrap">{{ $t('label_similarity_model') }}</label>
            <i-dropdown
              v-model="similarityModel"
              :options="similarityModelOptions"
              size="sm"
              variant="outline-primary"
              class="pl-1"
              right
              data-testid="similarity-model"
            />
          </b-navbar-nav>
        </b-navbar>
      </template>

      <div class="p-1 my-2">
        <p
          v-if="similarToImageId && !isLoading && paginationTotalRows === 0"
          class="m-3"
          role="status"
        >
          {{ $t('no_similar_images') }}
        </p>
        <div class="card-group row-cols-1 row-cols-md-2 row-cols-lg-3 row-cols-xl-3 row-cols-xxl-4">
          <div class="col mb-2" v-for="searchResult in searchResults" :key="searchResult.id">
            <ImageContentItem
              :image="searchResult"
              showImageTypes
              showLink
              showPreview
              :showContentItemAccess="false"
              class="border p-2 rounded-sm"
              :max-words-in-caption="10"
            >
              <div class="d-flex justify-content-between gap-2 pt-2 flex-wrap">
                <router-link
                  v-if="searchResult.contentItemId"
                  :to="{
                    name: 'contentItem',
                    params: { content_item_id: searchResult.contentItemId }
                  }"
                  class="btn btn-outline-primary btn-sm"
                >
                  {{ $t('actions.readContentItem') }}
                </router-link>
                <b-button
                  v-if="enableSimilarTo"
                  variant="outline-primary"
                  @click="onClickSearch(searchResult)"
                  class="buttonFindSimilar"
                  size="sm"
                >
                  {{ $t('actions.getSimilarImages') }}
                </b-button>
              </div>
            </ImageContentItem>
          </div>
        </div>
        <div
          v-if="paginationTotalRows && paginationCurrentPage > 0"
          class="fixed-pagination-footer p-1 m-0"
        >
          <pagination
            :perPage="paginationPerPage"
            :current-page="paginationCurrentPage"
            :totalRows="paginationTotalRows"
            class="float-left small-caps"
            @change="(p: number) => (paginationCurrentPage = p)"
          />
        </div>
      </div>
    </i-layout-section>
  </i-layout>
</template>

<i18n lang="json">
{
  "en": {
    "similar_to_image": "Similar to this image",
    "label_order": "Order By",
    "sort_by_similarity": "Similarity",
    "label_similarity_model": "Compare using",
    "similarity_model_dinov2-1024": "Visual appearance (DINOv2)",
    "similarity_model_openclip-768": "Image content (OpenCLIP)",
    "similarity_model_siglip2-768": "Image content (SigLIP 2)",
    "no_similar_images": "No similar images found. The selected method may not be available for this image.",
    "sort_date": "Date",
    "sort_asc": "ascending",
    "sort_desc": "descending"
  }
}
</i18n>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch, getCurrentInstance } from 'vue'
import type { ComponentCustomProperties } from 'vue'
import { useRoute } from 'vue-router'

import AuthImg from '@/components/AuthImg.vue'
import FilterImageUpload from '@/components/modules/FilterImageUpload.vue'
import SearchResultsImageItem from '@/components/modules/SearchResultsImageItem.vue'
import Pagination from '@/components/modules/Pagination.vue'
import SearchSidebar from '@/components/modules/SearchSidebar.vue'
import SearchResultsSummary from '@/components/modules/SearchResultsSummary.vue'
import Ellipsis from '@/components/modules/Ellipsis.vue'
import SearchInput from '@/components/modules/SearchInput.vue'

import { useSimilarImagesFilter } from '@/composables/useSimilarImagesFilter'
import { searchQueryGetter, searchQuerySetter } from '@/logic/queryParams'
import { FacetsByContext, serializeFilters, SupportedFiltersByContext } from '@/logic/filters'
import { buildEmptyFacets } from '@/logic/facets'
import {
  DefaultImageSimilarityModel,
  ImageSimilarityModels,
  toImageSimilarityModel
} from '@/logic/imageSimilarity'
import {
  images as imagesService,
  searchFacetsImages as searchFacetsImagesService
} from '@/services'
import FilterFactory from '@/models/FilterFactory'
import SearchQuery from '@/models/SearchQuery'
import FacetModel from '@/models/Facet'
import { useUserStore } from '@/stores/user'
import { Navigation } from '@/plugins/Navigation'
import { CommonQueryParameters } from '@/router/util'
import type { IImage, Filter, FilterType, FacetType } from '@/models'
import { includes } from '@/util/fn'
import Icon from '@/components/base/Icon.vue'
import MediaSourceLabel from '@/components/modules/lists/MediaSourceLabel.vue'
import ImageContentItem from '@/components/images/ImageContentItem.vue'
import PageNavbarHeading from '@/components/PageNavbarHeading.vue'

const AllowedFilterTypes = SupportedFiltersByContext.images
const AllowedFacetTypes = FacetsByContext.images

const MIN_LIMIT = 12
const MAX_LIMIT = 50
const DEFAULT_LIMIT = 12
const DEFAULT_ORDER_BY = '-date'

export interface SearchImagesProps {
  enableUpload?: boolean
  enableSimilarTo?: boolean
  filters?: Filter[]
  filtersWithItems?: Filter[]
}

const props = withDefaults(defineProps<SearchImagesProps>(), {
  enableUpload: false,
  enableSimilarTo: true,
  filtersWithItems: () => []
})

const proxy = getCurrentInstance()!.proxy as ComponentCustomProperties
const route = useRoute()
const userStore = useUserStore()
const { fetchSimilarImagesFilter } = useSimilarImagesFilter()
const emit = defineEmits<{
  (e: 'filters-changed', newFilters: Filter[]): void
}>()
/**
 * `searchQueryGetter` / `searchQuerySetter` in `@/logic/queryParams` are
 * legacy Options-API helpers that expect `this.$route`, `this.$navigation`
 * and `this.$nextTick`. `queryParamsCtx` adapts the current instance so those
 * functions can still be called via `.call(queryParamsCtx, …)`.
 * When the legacy module is later migrated to a proper composable this
 * adapter can be removed.
 */
const queryParamsCtx: Record<string, unknown> = {}
Object.defineProperties(queryParamsCtx, {
  $route: { get: () => proxy.$route, enumerable: true },
  $router: { get: () => proxy.$router, enumerable: true },
  $navigation: { get: () => new Navigation(proxy), enumerable: true },
  $nextTick: { value: nextTick, enumerable: true }
})

const isLoading = ref(false)
const selectedItems = ref<IImage[]>([])
const similarToImage = ref<IImage | null>(null)
const searchResults = ref<IImage[]>([])
const searchInputRef = ref<{
  focus(): void
} | null>(null)
const paginationTotalRows = ref(0)
const canLoadRandomPage = computed(() => !isLoading.value && paginationTotalRows.value > 0)
const facets = ref<FacetModel[]>(buildEmptyFacets(AllowedFacetTypes) as FacetModel[])

const userPlan = computed(() => userStore.userPlan)

const sqGet = searchQueryGetter().get as (this: unknown) => SearchQuery
const sqSet = searchQuerySetter({
  additionalQueryParams: { p: 1 as unknown as string }
}).set as (this: unknown, sq: SearchQuery) => void

const searchQuery = computed<SearchQuery>({
  get: () => sqGet.call(queryParamsCtx),
  set: (value: SearchQuery) => sqSet.call(queryParamsCtx, value)
})

const seed = computed(() => route.query.seed ?? 0)

// The warning only needs filter types. Do not wait for item enrichment.
const ignoredFilterTypes = computed<FilterType[]>(() =>
  (props.filters ?? props.filtersWithItems)
    .filter(({ type }) => type !== 'hasTextContents' && !includes(AllowedFilterTypes, type))
    .map(({ type }) => type)
)

const availableFiltersWithItems = computed<Filter[]>(() =>
  props.filtersWithItems.filter(({ type }) => includes(AllowedFilterTypes, type))
)

function firstQueryValue(value: unknown, fallback: string): string {
  if (Array.isArray(value)) return (value[0] as string | undefined) ?? fallback
  if (typeof value === 'string') return value
  return fallback
}

const similarToImageId = computed<string>({
  get() {
    return firstQueryValue(route.query.similarTo, '')
  },
  set(similarTo) {
    const qp: Record<string, unknown> = { p: 1, similarTo: null }
    if (similarTo && similarTo.length) qp.similarTo = similarTo
    else qp.similarityModel = null
    new Navigation(proxy).updateQueryParametersWithHistory(qp)
  }
})

const similarityModel = computed<string>({
  get() {
    return toImageSimilarityModel(firstQueryValue(route.query.similarityModel, ''))
  },
  set(model) {
    new Navigation(proxy).updateQueryParametersWithHistory({
      p: 1,
      similarityModel: model === DefaultImageSimilarityModel ? null : model
    })
  }
})

const similarityModelOptions = computed(() =>
  ImageSimilarityModels.map(value => ({ value, text: proxy.$t(`similarity_model_${value}`) }))
)

const isFront = computed<boolean>({
  get() {
    return availableFiltersWithItems.value.some(({ type }) => type === 'isFront')
  },
  set(value) {
    handleFiltersChanged(
      availableFiltersWithItems.value
        .filter(d => d.type !== 'isFront')
        .concat(value ? [FilterFactory.create({ type: 'isFront' })] : [])
    )
  }
})

interface OrderByOptionSpec {
  value: string
  textKey: string
  suffixKey: string
}

const orderByOptions: OrderByOptionSpec[] = [
  { value: '-date', textKey: 'sort_date', suffixKey: 'sort_desc' },
  { value: 'date', textKey: 'sort_date', suffixKey: 'sort_asc' }
]

/**
 * `i-dropdown` accepts `{ value, text }[]`, so the labels have to be
 * resolved eagerly. `proxy.$t` is used here (rather than `useI18n`) to keep
 * setup free of the `useI18n` hook per project conventions.
 */
const translatedOrderByOptions = computed(() =>
  orderByOptions.map(o => ({
    value: o.value,
    text: `${proxy.$t(o.textKey)} ${proxy.$t(o.suffixKey)}`
  }))
)

const orderBy = computed<string>({
  get() {
    return firstQueryValue(route.query.orderBy, DEFAULT_ORDER_BY)
  },
  set(value) {
    new Navigation(proxy).updateQueryParametersWithHistory({ orderBy: value })
  }
})

const paginationCurrentPage = computed<number>({
  get() {
    const parsed = Number(firstQueryValue(route.query.p, '1'))
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1
  },
  set(page) {
    new Navigation(proxy).updateQueryParametersWithHistory({
      p: Number.isSafeInteger(page) && page > 0 ? page : 1
    })
  }
})

const paginationPerPage = computed<number>({
  get() {
    const parsed = parseInt(String(route.query.limit ?? DEFAULT_LIMIT), 10)
    const value = isNaN(parsed) ? DEFAULT_LIMIT : parsed
    return Math.min(MAX_LIMIT, Math.max(value, MIN_LIMIT))
  },
  set(limit) {
    new Navigation(proxy).updateQueryParametersWithHistory({ limit })
  }
})

/**
 * The aggregated inputs used to fetch results. Watching this triggers a
 * single request whenever any of the inputs change.
 */
const serviceQuery = computed(() => ({
  seed: seed.value,
  similarTo: similarToImageId.value,
  similarityModel: toImageSimilarityModel(similarityModel.value),
  filters: availableFiltersWithItems.value,
  orderBy: orderBy.value,
  limit: paginationPerPage.value,
  page: paginationCurrentPage.value
}))

function handleFiltersChanged(newFilters: Filter[]) {
  emit('filters-changed', newFilters)
  // searchQuery.value = new SearchQuery({
  //   filters: newFilters.concat(ignoredFilters.value)
  // })
}

function toggleSelected(item: IImage) {
  const idx = selectedItems.value.findIndex(c => c.id === item.id)
  if (idx === -1) selectedItems.value.push(item)
  else selectedItems.value.splice(idx, 1)
}

function isChecked(item: IImage): boolean {
  return selectedItems.value.some(c => c.id === item.id)
}

/**
 * Similar images rarely share the caption of the selected image, so the caption
 * query is removed. All other filters stay, also those not supported on this page.
 */
function onClickSearch(image: IImage) {
  const filters = props.filters ?? props.filtersWithItems
  const query: Record<string, unknown> = { p: 1, similarTo: image.id }
  if (filters.some(({ type }) => type === 'title')) {
    query[CommonQueryParameters.SearchFilters] = serializeFilters(
      filters.filter(({ type }) => type !== 'title')
    )
  }
  // A single navigation, so that "Back" restores the caption query.
  new Navigation(proxy).updateQueryParametersWithHistory(query)
}

function onRemoveSimilarTo() {
  similarToImageId.value = ''
}

function onSearchQuery({ q = '' }: { q?: string }) {
  handleFiltersChanged(
    availableFiltersWithItems.value.concat(
      q.trim().length ? [FilterFactory.create({ type: 'title', q })] : []
    )
  )
}

async function loadRandomPage() {
  if (!canLoadRandomPage.value) return
  const totalPages = Math.ceil(paginationTotalRows.value / paginationPerPage.value)
  const page = Math.floor(Math.random() * totalPages) + 1
  await fetchSearchResults(page)
}

let latestRequestId = 0
let synchronizedQuery = ''

async function fetchSearchResults(page = paginationCurrentPage.value) {
  const requestId = ++latestRequestId
  isLoading.value = true
  try {
    const q = { ...serviceQuery.value, page }
    const serializedFilters = serializeFilters(q.filters)
    const query: Record<string, unknown> = {
      filters: serializedFilters,
      limit: q.limit,
      offset: (q.page - 1) * q.limit
    }
    // Without an explicit order the API sorts similar images by similarity.
    if (!q.similarTo) query.order_by = q.orderBy
    else if (q.similarityModel === DefaultImageSimilarityModel)
      query.similar_to_image_id = q.similarTo
    else {
      const filter = await fetchSimilarImagesFilter({
        imageId: q.similarTo,
        model: q.similarityModel,
        limit: q.limit
      })
      if (requestId !== latestRequestId) return
      if (filter == null) {
        paginationTotalRows.value = 0
        searchResults.value = []
        return
      }
      query.filters = serializeFilters([...q.filters, filter])
    }

    const [imagesRes, facetsRes] = await Promise.all([
      imagesService.find({ query }),
      searchFacetsImagesService.find({
        query: {
          filters: serializedFilters,
          facets: AllowedFacetTypes
        }
      })
    ])

    // A newer search may have started while these requests were pending.
    if (requestId !== latestRequestId) return

    paginationTotalRows.value = imagesRes.pagination.total
    searchResults.value = imagesRes.data
    const resolvedPage = Math.floor(imagesRes.pagination.offset / imagesRes.pagination.limit) + 1
    // Updating the URL must not fetch the results we have just received again.
    synchronizedQuery = JSON.stringify({ ...q, page: resolvedPage })
    await new Navigation(proxy).updateQueryParametersWithHistory({ p: resolvedPage })
    if (requestId !== latestRequestId) return
    facets.value = (facetsRes.data as unknown[]).map(f => new FacetModel(f as never))
  } finally {
    if (requestId === latestRequestId) isLoading.value = false
  }
}

async function fetchSimilarToImage(id: string) {
  if (!id) {
    similarToImage.value = null
    return
  }
  const res = await imagesService.get(id)
  similarToImage.value = res as IImage
}

watch(similarToImageId, id => fetchSimilarToImage(id), { immediate: true })
watch(
  [
    () => JSON.stringify(serviceQuery.value),
    () => serializeFilters(availableFiltersWithItems.value)
  ],
  ([query, filters], [, previousFilters]) => {
    const isSynchronized = query === synchronizedQuery
    synchronizedQuery = ''
    if (
      previousFilters !== undefined &&
      filters !== previousFilters &&
      paginationCurrentPage.value !== 1
    ) {
      // Wait for the route watcher to fetch page one, rather than fetching the
      // previous page with the new filters. Invalidate any pending old response.
      isLoading.value = true
      latestRequestId++
      paginationCurrentPage.value = 1
      return
    }
    if (!isSynchronized) return fetchSearchResults()
  },
  { immediate: true }
)

onMounted(() => {
  // Focus the search field as soon as the page is ready.
  nextTick(() => {
    searchInputRef.value?.focus()
  })
})
</script>

<style>
button.ImageItemSimilar__remove {
  height: 2rem;
  width: 2rem;
  padding: 0;
  line-height: 2rem;
}
.ImageItemSimilar img {
  height: 100%;
  min-height: 100px;
  max-height: 200px;
  width: 100px;
  overflow: hidden;
  object-fit: cover;
  border-top-left-radius: 0.35rem;
  border-bottom-left-radius: 0.35rem;
  border-top-right-radius: 0.15rem;
  border-bottom-right-radius: 0.15rem;
}
</style>

<i18n lang="json">
{
  "en": {
    "search": "search",
    "searchImages": "Search Images",
    "topResultsSimilarToImage": "Top results similar to selected image"
  }
}
</i18n>
