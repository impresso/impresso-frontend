<template>
  <i-layout id="IssuePageViewer" ref="issuePageViewer">
    <IssueViewerSidebar
      :issue="issue"
      :content-items="tableOfContents?.articles || []"
      :selected-content-item-id="contentItemId"
      :allowed-filters="allowedFilters"
      :ignored-filters="ignoredFilters"
      :current-filters="props.filtersWithItems"
      @content-item-selected="handleContentItemSelected"
      @filters-changed="$emit('filters-changed', $event)"
    />
    <i-layout-section main>
      <template v-slot:header>
        <IssueViewerPageHeading
          :isLoading="isLoading"
          :filtersWithItems="filtersWithItems"
          :issue="issue"
          :article="contentItem"
          :contentItem="contentItemOriginal"
          :mediaSource="mediaSource"
          :dataProvider="dataProvider"
          :page="page"
        >
          <template v-slot:actions>
            <div class="d-flex justify-content-end align-items-center gap-2" v-if="contentItem">
              <CollectionAddTo
                right
                :items="contentItemAsCollectableItems"
                :text="$t('add_to_collection')"
                @change="onCollectionChange"
              />
            </div>
          </template>
        </IssueViewerPageHeading>
        <b-navbar-nav class="IssueViewerPage_tabs px-3 border-bottom pb-2">
          <b-tabs pills>
            <template v-slot:tabs-end>
              <b-nav-item
                class="pl-2"
                v-for="mode in AvailableViewModes"
                :key="mode"
                @click="changeViewMode(mode)"
                :class="{ active: mode === viewMode }"
              >
                <button size="sm" class="btn btn-transparent small-caps">
                  {{ $t('viewModes.' + mode) }}
                </button>
              </b-nav-item>
            </template>
          </b-tabs>
        </b-navbar-nav>
      </template>
      <div v-if="issue" class="d-flex h-100 justify-content-center position-relative">
        <OpenSeadragonArticleViewer
          v-if="isViewerReady && viewMode === FacsimileMode"
          :pages="pagesIIIFUrls"
          :regions="pageRegions"
          :defaultCurrentPageIndex="pageIndex"
          :article="{ id: contentItemId }"
          :marginaliaSections="[]"
          @page-changed="changePageFromViewer"
          @article-selected="handleContentItemUidSelected"
        />
        <ThumbnailNavigator
          v-if="viewMode === FacsimileMode"
          class="position-absolute"
          style="bottom: 1rem"
          :pages="issue.pages"
          :current-page-id="page?.id"
          @update:current-page-id="changePageFromNavigator"
        />
        <IssueViewerText
          v-if="viewMode === IIIFViewerTranscriptMode"
          :article_id="contentItemId"
          :content-item="contentItemOriginal"
          withIIIFViewer
        />
        <IssueViewerText v-if="viewMode === RegionTranscriptMode" :article_id="contentItemId" />

        <IssueViewerBookmarker
          :article="contentItem"
          :visible="viewMode === FacsimileMode"
          @click-full-text="changeViewMode(RegionTranscriptMode)"
        />
        <ListOfTextReusePassages
          v-if="contentItem && viewMode === TextReuseMode"
          :contentItem="contentItemOriginal"
        />
        <ListOfSimilarContentItems
          class="p-3 container-xxl ml-0"
          v-if="contentItemOriginal && viewMode === SimilarArticlesMode"
          :contentItem="contentItemOriginal"
          :load-on-mount="true"
        >
          <template #default="{ items }">
            <div class="row py-3">
              <div class="col-md-6 col-lg-6 col-xxl-6" v-for="item in items" :key="item.id">
                <ContentItem
                  :contentItem="item"
                  class="p-3 rounded-md border shadow mb-4"
                  showDate
                  showMediaSource
                  showProvider
                  showLink
                  showIcon
                  showMeta
                  showSpecs
                  showSnippet
                  showSemanticEnrichments
                  showSimilarityScore
                />
              </div>
            </div>
          </template>
        </ListOfSimilarContentItems>
        <ContentItemCard
          class="px-3 bg-light w-100"
          v-if="contentItemOriginal && viewMode === ContentItemCardMode"
          :contentItem="contentItemOriginal"
          :show-metadata="isStaff"
        />
      </div>
    </i-layout-section>
  </i-layout>
</template>

<script setup lang="ts">
import { CommonQueryParameters } from '@/router/util'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import Issue from '@/models/Issue'
import TableOfContents from '@/models/TableOfContents'
import type { DataProvider, Filter, MediaSource, User } from '@/models'
import {
  issues as issuesService,
  contentItems as contentItemsService,
  tableOfContents as tableOfContentsService
} from '@/services'
import type ArticleBase from '@/models/ArticleBase'
import IssueViewerPageHeading from '@/components/IssueViewerPageHeading.vue'
import IssueViewerText from '@/components/modules/IssueViewerText.vue'
import OpenSeadragonArticleViewer from '@/components/modules/OpenSeadragonArticleViewer.vue'
import { PageRegion } from '@/components/osviewer/OSViewer.vue'
import ThumbnailNavigator from '@/components/thumbnailNavigator/ThumbnailNavigator.vue'
import Page from '@/models/Page'
import Article from '@/models/Article'
import IssueViewerSidebar from '@/components/IssueViewerSidebar.vue'
import { SupportedFiltersByContext } from '@/logic/filters'
import { getShortArticleId } from '@/logic/ids'
import IssueViewerBookmarker from '@/components/IssueViewerBookmarker.vue'
import CollectionAddTo from '@/components/modules/CollectionAddTo.vue'
import ListOfTextReusePassages from '@/components/ListOfContentItemTextReusePassages.vue'
import ListOfSimilarContentItems from '@/components/ListOfSimilarContentItems.vue'
import { applyCollectionChange, type CollectionChange } from '@/logic/contentItemCollections'
import ContentItem from '@/components/modules/lists/ContentItem.vue'
import ContentItemCard from '@/components/contentItem/ContentItemCard.vue'
import { useUserStore } from '@/stores/user'
import { includes } from '@/util/fn'

// Viewer modes
const FacsimileMode = '0'
const RegionTranscriptMode = '1'
const IIIFViewerTranscriptMode = '2'
const TextReuseMode = '3'
const SimilarArticlesMode = '4'
const ContentItemCardMode = '5'
const AvailableViewModes = [
  FacsimileMode,
  // RegionTranscriptMode,
  IIIFViewerTranscriptMode,
  TextReuseMode,
  SimilarArticlesMode,
  ContentItemCardMode
]
// user plans and access level
const userStore = useUserStore()
const isStaff = computed(() => (userStore.userData as User)?.isStaff)
// Route parameters
const RouteParams = Object.freeze({ IssueId: 'issue_id' })
const QueryParams = Object.freeze({
  ViewMode: 'text'
})
const route = useRoute()
const router = useRouter()

const pageNumber = computed<number>(() => {
  const page = route.query[CommonQueryParameters.PageNumber]
  if (typeof page === 'string') {
    return parseInt(page, 10)
  } else if (typeof page === 'number') {
    return page
  } else {
    return 1
  }
})

const pageRegions = ref<PageRegion[]>([])

const viewMode = computed(() => {
  if (!contentItemId.value) {
    console.warn('[IssueViewerPage] No content item ID available to determine view mode.')
    return FacsimileMode
  }
  const textMode = route.query[QueryParams.ViewMode] as string
  if (AvailableViewModes.includes(textMode)) {
    return textMode
  }
  return IIIFViewerTranscriptMode
})
const isTranscriptMode = computed(() =>
  [IIIFViewerTranscriptMode, RegionTranscriptMode].includes(viewMode.value)
)

const contentItemId = computed(() => {
  const id =
    route.query[CommonQueryParameters.ContentItemId] ||
    route.query[CommonQueryParameters.LegacyArticleId]

  const issueId = route.params[RouteParams.IssueId]
  if (!issueId) {
    console.warn('[IssueViewerPage] No issue ID provided in route parameters.')
    return null
  }
  if (!id) {
    console.warn('[IssueViewerPage] No content item ID provided in route query parameters.')
    return null
  }
  return `${issueId}-${id}`
})

const isLoading = ref(false)
const issue = ref<Issue | null>()
const tableOfContents = ref<TableOfContents | null>(null)
const pageIndex = ref(0)
const page = ref<Page | null>(null)
const pagesIIIFUrls = ref<string[]>([])
const mediaSource = ref(null)
const dataProvider = ref(null)
const contentItem = ref<ArticleBase | null>(null)
const contentItemOriginal = ref<any>(null)
const isViewerReady = computed(() => {
  return pagesIIIFUrls.value.length > 0 && tableOfContents.value
})

// the sidebar always adds the filter for the issue being viewed
const AllowedFilterTypes = SupportedFiltersByContext.search.filter(type => type !== 'issue')
const ignoredFilters = computed<Filter[]>(() => {
  return props.filtersWithItems.filter(({ type }) => !includes(AllowedFilterTypes, type))
})
const allowedFilters = computed<Filter[]>(() => {
  return props.filtersWithItems.filter(({ type }) => includes(AllowedFilterTypes, type))
})

const contentItemAsCollectableItems = computed(() => {
  if (!contentItem.value) return []
  return [
    {
      itemId: contentItem.value.id,
      collectionIds: contentItem.value.collections?.map(c => c.id)
    }
  ]
})

function onCollectionChange(change: CollectionChange) {
  if (!contentItemOriginal.value) return
  contentItemOriginal.value = applyCollectionChange(contentItemOriginal.value, change)
  contentItem.value = Article.fromContentItem(contentItemOriginal.value)
}

export interface IssueViewerPageProps {
  filtersWithItems: Filter[]
}

const props = withDefaults(defineProps<IssueViewerPageProps>(), {
  filtersWithItems: () => []
})

defineEmits<{
  'filters-changed': [filters: Filter[]]
}>()
/**
 * Fetches issue details and its table of contents from the server.
 *
 * This asynchronous function retrieves the issue data and its associated table of contents
 * based on the provided parameters. It handles API requests and returns the combined result.
 *
 * @param {string} id - The unique identifier of the issue to fetch.
 * @param {Object} [options] - Optional parameters for the fetch operation.
 * @param {boolean} [options.includeComments=false] - Whether to include comments in the response.
 * @returns {Promise<{ issue: Object, tableOfContents: Array }>} A promise that resolves to an object containing the issue details and its table of contents.
 * @throws {Error} Throws an error if the fetch operation fails.
 */
async function fetchIssueAndTableOfContents(id: string): Promise<void> {
  isLoading.value = true
  console.debug('[IssueViewerPage] fetchIssueAndTableOfContents arg:', id)
  await issuesService
    .get(id, {
      ignoreErrors: true
    })
    .then(data => {
      console.debug('[IssueViewerPage] fetchIssueAndTableOfContents issue OK', data)
      issue.value = new Issue(data)
    })
    .catch(err => {
      console.error(err)
    })

  await tableOfContentsService
    .get(id, {
      ignoreErrors: true
    })
    .then(data => {
      console.debug('[IssueViewerPage] fetchIssueAndTableOfContents tableOfContents OK', data)
      tableOfContents.value = new TableOfContents(data)
    })
    .catch(err => {
      console.error(err)
    })

  isLoading.value = false

  if (!tableOfContents.value.newspaper) return

  mediaSource.value = {
    id: tableOfContents.value.newspaper.id,
    name: tableOfContents.value.newspaper.type,
    type: 'newspaper'
  } satisfies MediaSource
}

/**
 * Fetches a content item by its ID.
 *
 * This function attempts to find a partial content item from the table of contents,
 * then fetches the full content item data from the contentItemsService.
 * Updates the `contentItem` reactive reference with the fetched data or sets it to null on error.
 *
 * @param {string} id - The unique identifier of the content item to fetch.
 * @returns {Promise<void>} A promise that resolves when the content item has been fetched and updated.
 */
async function fetchContentItem(id: string): Promise<void> {
  console.debug('[IssueViewerPage] fetchContentItem id:', id)

  if (tableOfContents.value) {
    // partial content item
    contentItem.value = tableOfContents.value.articles.find(d => d.id === id)
  }

  await contentItemsService
    .get(id)
    .then(data => {
      console.debug('[IssueViewerPage] fetchContentItem contentItem OK', data)
      contentItemOriginal.value = data
      contentItem.value = Article.fromContentItem(data)
    })
    .catch(err => {
      console.error('[IssueViewerPage] fetchContentItem error:', err)
      contentItem.value = null
    })
  if (contentItem.value?.dataProvider) {
    dataProvider.value = {
      id: contentItem.value?.dataProvider
    } satisfies DataProvider
  } else {
    dataProvider.value = null
  }
  return
}

function fetchPage(pageNumber: number): void {
  console.debug('[IssueViewerPage] fetchPage():', pageNumber)
  if (!issue.value) {
    console.warn('[IssueViewerPage] No issue available to fetch page:', pageNumber)
    return
  }
  pageIndex.value = issue.value.pages.findIndex(d => d.num === pageNumber)
  if (pageIndex.value === -1) {
    console.warn('[IssueViewerPage] No page found for page number:', pageNumber)
    return
  }
  page.value = issue.value.pages[pageIndex.value]
}

async function fetchPageRegions() {
  console.debug('[IssueViewerPage] fetchPageRegions() ...')
  // Add artificial delay using setTimeout
  await new Promise(resolve => setTimeout(resolve, 500)) // 500ms delay

  const articles = await contentItemsService
    .find({
      query: {
        filters: [{ type: 'page', q: page.value.id }],
        limit: 500
      }
    })
    .then(response => {
      return response.data.map((d: any) => Article.fromContentItem(d))
    })
  const regions = articles.flatMap((article: Article) =>
    article.regions
      .filter(region => region.pageId === page.value.id)
      .map(region => ({
        articleId: article.id,
        pageId: page.value.id,
        coords: region.coords as PageRegion['coords']
      }))
  )
  console.debug('[IssueViewerPage] fetchPageRegions() success, regions:', regions)
  pageRegions.value = regions
}

function changeViewMode(mode: string): void {
  if (!AvailableViewModes.includes(mode)) {
    console.warn('[IssueViewerPage] changeViewMode: Invalid mode:', mode)
    return
  }

  const query = { ...route.query, [QueryParams.ViewMode]: mode }
  router.replace({ query })
}

function changePageFromViewer(idx: number) {
  if (!tableOfContents.value) return
  if (idx === pageIndex.value) return
  const pageNum = issue.value.pages[idx]?.num
  console.debug('[IssueViewerPage] changePageFromViewer idx:', pageIndex, 'num:', pageNum)
  const query = { ...route.query, [CommonQueryParameters.PageNumber]: pageNum }
  router.replace({ query })
}

function changePageFromNavigator(pageId: string) {
  // get page number
  const pageNum = issue.value.pages.find(d => d.id === pageId)?.num
  console.debug('[IssueViewerPage] changePageFromNavigator id:', pageId, 'num:', pageNum)
  const query = { ...route.query, [CommonQueryParameters.PageNumber]: pageNum }
  router.replace({ query })
}

function handleContentItemSelected(contentItem: ArticleBase): void {
  console.debug('[IssueViewerPage] handleContentItemSelected id:', contentItem.id)
  if (!issue.value) {
    console.warn('[IssueViewerPage] No issue available to handle content item selection.')
    return
  }

  const pageNum = contentItem.pages[0]?.num
  if (!pageNum) {
    console.warn('[IssueViewerPage] No page number found for content item:', contentItem.id)
    return
  }
  // get page number
  // const pageNum = issue.value.pages.find(d => d.id === contentItem.id)?.num
  const query = {
    ...route.query,
    [CommonQueryParameters.ContentItemId]: getShortArticleId(contentItem.id),
    [CommonQueryParameters.LegacyArticleId]: getShortArticleId(contentItem.id),
    [CommonQueryParameters.PageNumber]: pageNum
  }
  router.replace({ query })
}

function handleContentItemUidSelected(contentItemId: string): void {
  // get contentUId
  const contentItem = tableOfContents.value?.articles.find(d => d.id === contentItemId)
  if (!contentItem) {
    console.warn(
      '[IssueViewerPage] handleContentItemUidSelected No content item found for UID:',
      contentItemId
    )
    return
  }
  handleContentItemSelected(contentItem)
}

watch(
  () => route.params[RouteParams.IssueId],
  async v => {
    if (v) {
      // Handle the new suggestion query
      console.debug('[IssueViewerPage] @route.params[RouteParams.IssueId] v:', v)
      await fetchIssueAndTableOfContents(v as string)

      if (contentItemId.value) {
        fetchContentItem(contentItemId.value)
      }

      pagesIIIFUrls.value = issue.value.pages.map(p => p.iiif)
      if (pageNumber.value) {
        fetchPage(pageNumber.value as number)

        fetchPageRegions()
      }
    }
  },
  { immediate: true }
)

watch(contentItemId, newId => {
  fetchContentItem(newId)
})

watch(
  () => route.query[CommonQueryParameters.PageNumber],
  v => {
    if (!v) {
      return
    }
    const pageNum = parseInt(v as string, 10)

    fetchPage(pageNum)
    fetchPageRegions()
  }
)
</script>

<style lang="scss">
// @use '@/assets/legacy/bootstrap-impresso-theme-variables.scss' as *;
// .IssueViewerPage_matchingArticles .number {
//   font-weight: bold;
// }
// section.i-layout-section {
//   background-color: $clr-bg-secondary;
// }
// section.i-layout-section > div.header {
//   background-color: $clr-bg-primary;
// }
.IssueViewerPage_tabs .active > .small-caps {
  font-weight: var(--impresso-wght-smallcaps-bold);
  font-variation-settings: 'wght' var(--impresso-wght-smallcaps-bold);
  box-shadow:
    var(--impresso-color-black) 0 2px 0 0,
    var(--impresso-color-black) 0 2px 0 0;
  border-bottom: 1px solid var(--impresso-color-black);
}
</style>
<i18n lang="json">
{
  "en": {
    "viewModes": {
      "0": "Facsimile",
      "1": "Region Transcript",
      "2": "Content item transcript",
      "3": "Text Reuse",
      "4": "Similar Articles",
      "5": "Cite as..."
    },
    "add_to_collection": "Add to collection"
  }
}
</i18n>
