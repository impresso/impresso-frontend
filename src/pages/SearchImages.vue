<template>
  <i-layout class="search-images">
    <SearchSidebar
      width="380px"
      :filters="availableFiltersWithItems"
      :ignored-filter-types="ignoredFilterTypes"
      :facets="facets"
      contextTag="images"
      with-section-labels
      searchIndex="images"
      @changed="handleFiltersChanged"
    >
      <template v-slot:header="{ focusHandler }">
        <div class="mb-2">
          <filter-image-upload v-if="enableUpload" />
          <div class="d-flex gap-1 mb-2">
            <Autocomplete
              ref="autocompleteRef"
              class="flex-grow-1"
              v-model:search-mode="autocompleteSearchMode"
              :enable-mode-switch="true"
              :available-search-modes="['keyword', 'semantic']"
              :allowed-suggestion-types="ImageSuggestionTypes"
              :keyword-types="['title']"
              :keyword-placeholder="$t('search_captions')"
              :keyword-label="$t('search_captions_label')"
              without-explorer
              @submit="onSuggestion"
              @submit-semantic="onSemanticSearch"
              @input-focus="focusHandler"
              :filters="availableFiltersWithItems"
            >
              <template v-if="autocompleteSearchMode === 'semantic'" #hint>
                <p class="small text-muted mt-1 mb-0">
                  {{ $t(isLoggedIn ? 'description_hint' : 'description_hint_login') }}
                </p>
              </template>
              <template v-if="description" #append>
                <button
                  type="button"
                  class="btn btn-outline-primary px-2 pt-1"
                  :title="$t('clear_description')"
                  :aria-label="$t('clear_description')"
                  data-testid="image-description-clear"
                  @click="description = ''"
                >
                  <icon name="cross" :stroke-width="2" :height="16" :width="16" />
                </button>
              </template>
            </Autocomplete>
          </div>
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
                v-if="!descriptionErrorKey"
                :isLoading="isLoading"
                :groupBy="'images'"
                :searchQuery="{ filters: availableFiltersWithItems }"
                :totalRows="paginationTotalRows"
              >
                <template v-if="similarToImage || description" #beforeSummary>
                  <span v-if="similarToImage" data-testid="similar-images-summary">
                    {{
                      isLoading
                        ? $t('loading_similar_images')
                        : $t(
                            'results_similar_images',
                            { n: $n(paginationTotalRows) },
                            paginationTotalRows
                          )
                    }}
                  </span>
                  <span v-else data-testid="description-summary">
                    {{
                      isLoading
                        ? $t('loading_description', { description })
                        : $t(
                            'results_description',
                            { description, n: $n(paginationTotalRows) },
                            paginationTotalRows
                          )
                    }}
                  </span>
                  <template v-if="!isLoading && paginationTotalRows > 0">
                    {{ ' ' }}<SimilarityInfoButton />
                  </template>
                </template>
              </search-results-summary>
            </ellipsis>
          </b-navbar-nav>
          <b-navbar-nav class="ml-auto pl-2 align-items-center" v-if="!isSimilaritySearch">
            <label class="mr-1 mb-0 text-nowrap">{{ $t('sortBy') }}</label>
            <i-dropdown
              v-model="orderBy"
              :options="toOrderByOptions($t, orderByOptions)"
              size="sm"
              variant="outline-primary"
              class="pl-1"
            />
          </b-navbar-nav>
          <b-navbar-nav class="ml-auto pl-2 align-items-center" v-else>
            <label class="mr-1 mb-0 text-nowrap">{{ $t('sortBy') }}</label>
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
        <p v-if="descriptionErrorKey" class="m-3" role="alert">{{ $t(descriptionErrorKey) }}</p>
        <div class="card-group row-cols-1 row-cols-md-2 row-cols-lg-3 row-cols-xl-3 row-cols-xxl-4">
          <div class="col mb-2" v-for="searchResult in searchResults" :key="searchResult.id">
            <ImageContentItem
              :image="searchResult"
              showImageTypes
              :filters="availableFiltersWithItems"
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
    "sort_by_similarity": "Similarity",
    "label_similarity_model": "Compare using",
    "similarity_model_dinov2-1024": "Visual appearance (DINOv2)",
    "similarity_model_openclip-768": "Image content (OpenCLIP)",
    "similarity_model_siglip2-768": "Image content (SigLIP 2)",
    "no_similar_images": "No similar images found. The selected method may not be available for this image.",
    "search_captions": "Search in captions ...",
    "search_captions_label": "Search in captions",
    "clear_description": "Remove the description",
    "description_hint": "Compares your description with the images themselves, not with their captions.",
    "description_hint_login": "Log in to find images by describing them.",
    "loading_description": "... looking for images that match “{description}”",
    "loading_similar_images": "... looking for images similar to the selected image",
    "results_similar_images": "No images similar to the selected image found | The image most similar to the selected image | The {n} images most similar to the selected image",
    "results_description": "No images found for “{description}” | The image that best matches “{description}” | The {n} images that best match “{description}”",
    "description_failed": "The description could not be processed. Please try again later.",
    "description_login": "Log in to see the images that match this description."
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
import SimilarityInfoButton from '@/components/modules/SimilarityInfoButton.vue'
import Ellipsis from '@/components/modules/Ellipsis.vue'
import Autocomplete from '@/components/Autocomplete.vue'
import type { SearchMode } from '@/components/SearchModeSwitch.vue'

import { useImageFacets } from '@/composables/useImageFacets'
import { useImageDescriptionFilter } from '@/composables/useImageDescriptionFilter'
import { useSimilarImagesFilter } from '@/composables/useSimilarImagesFilter'
import { orderByOptions as toOrderByOptions } from '@/logic/orderBy'
import { searchQueryGetter, searchQuerySetter } from '@/logic/queryParams'
import { serializeFilters, SupportedFiltersByContext } from '@/logic/filters'
import {
  DefaultImageDescriptionModel,
  DefaultImageSimilarityModel,
  ImageDescriptionModels,
  ImageSimilarityModels,
  toImageDescriptionModel,
  toImageSimilarityModel
} from '@/logic/imageSimilarity'
import { images as imagesService } from '@/services'
import FilterFactory from '@/models/FilterFactory'
import SearchQuery from '@/models/SearchQuery'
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
/** Suggestions that the image search can filter by: the sources and the dates. */
const ImageSuggestionTypes = ['newspaper', 'daterange']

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
const { fetchImageDescriptionFilter } = useImageDescriptionFilter()
const { facets, fetchImageFacets } = useImageFacets()
const emit = defineEmits<{
  (e: 'filters-changed', newFilters: Filter[]): void
}>()
/**
 * `searchQueryGetter` / `searchQuerySetter` in `@/logic/queryParams` are
 * legacy Options-API helpers that expect `this.$route` and
 * `this.$navigation`. `queryParamsCtx` adapts the current instance so those
 * functions can still be called via `.call(queryParamsCtx, …)`.
 * When the legacy module is later migrated to a proper composable this
 * adapter can be removed.
 */
const queryParamsCtx: Record<string, unknown> = {}
Object.defineProperties(queryParamsCtx, {
  $route: { get: () => proxy.$route, enumerable: true },
  $router: { get: () => proxy.$router, enumerable: true },
  $navigation: { get: () => new Navigation(proxy), enumerable: true }
})

const isLoading = ref(false)
const selectedItems = ref<IImage[]>([])
const similarToImage = ref<IImage | null>(null)
const searchResults = ref<IImage[]>([])
const autocompleteRef = ref<{
  focus(): void
} | null>(null)
const autocompleteSearchMode = ref<SearchMode>('keyword')
const paginationTotalRows = ref(0)
const canLoadRandomPage = computed(() => !isLoading.value && paginationTotalRows.value > 0)

const isLoggedIn = computed(() => !!userStore.userData)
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

/**
 * What the images should show. Only the text is kept in the address; its embedding
 * is much longer and depends on the model.
 */
const description = computed<string>({
  get() {
    // An image to compare with takes precedence, the API supports only one similarity search.
    return similarToImageId.value ? '' : firstQueryValue(route.query.description, '').trim()
  },
  set(value) {
    const query: Record<string, unknown> = { p: 1, description: value || null, similarTo: null }
    // The models differ, unless a description is replaced by another one.
    if (!value || !description.value) query.similarityModel = null
    new Navigation(proxy).updateQueryParametersWithHistory(query)
  }
})
const descriptionErrorKey = ref<'description_failed' | 'description_login' | null>(null)

const isSimilaritySearch = computed(() => !!similarToImageId.value || !!description.value)

const similarityModel = computed<string>({
  get() {
    const model = firstQueryValue(route.query.similarityModel, '')
    return description.value ? toImageDescriptionModel(model) : toImageSimilarityModel(model)
  },
  set(model) {
    const defaultModel = description.value
      ? DefaultImageDescriptionModel
      : DefaultImageSimilarityModel
    new Navigation(proxy).updateQueryParametersWithHistory({
      p: 1,
      similarityModel: model === defaultModel ? null : model
    })
  }
})

const similarityModelOptions = computed(() =>
  (description.value ? ImageDescriptionModels : ImageSimilarityModels).map(value => ({
    value,
    text: proxy.$t(`similarity_model_${value}`)
  }))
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

const orderByOptions = ['-date', 'date'] as const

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
  description: description.value,
  // Load the results after logging in on a page with a description.
  canDescribe: !description.value || isLoggedIn.value,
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
  if (description.value) {
    query.description = null
    query.similarityModel = null
  }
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

/**
 * Keyword searches are caption searches, which is the `title` filter here (see
 * `keyword-types`). A new caption search replaces the previous one.
 */
function onSuggestion(filter: Filter | Filter[]) {
  const added = [filter].flat()
  const hasNewTitle = added.some(({ type }) => type === 'title')
  const kept = hasNewTitle
    ? availableFiltersWithItems.value.filter(({ type }) => type !== 'title')
    : availableFiltersWithItems.value
  handleFiltersChanged(kept.concat(added))
}

function onSemanticSearch(text: string) {
  if (text) description.value = text
}

async function loadRandomPage() {
  if (!canLoadRandomPage.value) return
  const totalPages = Math.ceil(paginationTotalRows.value / paginationPerPage.value)
  const page = Math.floor(Math.random() * totalPages) + 1
  await fetchSearchResults(page)
}

let latestRequestId = 0
let synchronizedQuery = ''

/** Returns the filter for the description, or the key of the message that says why there is none. */
async function getDescriptionFilter(
  text: string
): Promise<Filter | 'description_failed' | 'description_login'> {
  if (!isLoggedIn.value) return 'description_login'
  try {
    return await fetchImageDescriptionFilter({
      text,
      model: toImageDescriptionModel(similarityModel.value)
    })
  } catch (error) {
    console.warn('[SearchImages] Could not get the embedding of the description:', error)
    return 'description_failed'
  }
}

async function fetchSearchResults(page = paginationCurrentPage.value) {
  const requestId = ++latestRequestId
  isLoading.value = true
  descriptionErrorKey.value = null
  try {
    const q = { ...serviceQuery.value, page }
    const query: Record<string, unknown> = {
      filters: serializeFilters(q.filters),
      limit: q.limit,
      offset: (q.page - 1) * q.limit
    }
    // Without an explicit order the API sorts similar images by similarity.
    if (q.description) {
      const filter = await getDescriptionFilter(q.description)
      if (requestId !== latestRequestId) return
      if (typeof filter === 'string') {
        descriptionErrorKey.value = filter
        paginationTotalRows.value = 0
        searchResults.value = []
        return
      }
      query.filters = serializeFilters([...q.filters, filter])
    } else if (!q.similarTo) query.order_by = q.orderBy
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

    const [imagesRes] = await Promise.all([
      imagesService.find({ query }),
      fetchImageFacets(q.filters)
    ])

    // A newer search may have started while these requests were pending.
    if (requestId !== latestRequestId) return

    paginationTotalRows.value = imagesRes.pagination.total
    searchResults.value = imagesRes.data
    const resolvedPage = Math.floor(imagesRes.pagination.offset / imagesRes.pagination.limit) + 1
    // Updating the URL must not fetch the results we have just received again.
    synchronizedQuery = JSON.stringify({ ...q, page: resolvedPage })
    await new Navigation(proxy).updateQueryParametersWithHistory({ p: resolvedPage })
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
    autocompleteRef.value?.focus()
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
    "searchImages": "Search Images"
  }
}
</i18n>
