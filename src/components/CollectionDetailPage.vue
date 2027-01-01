<template>
  <i-layout-section main>
    <template v-slot:header>
      <b-navbar v-if="$route.params.collection_id" type="light" variant="light">
        <section>
          <span class="label small-caps">
            <router-link
              v-bind:to="
                updateCurrentRoute({
                  name: 'collections',
                  query: {
                    tab: 'overview'
                  }
                })
              "
              >&larr; {{ $t('Collections') }}</router-link
            >
          </span>

          <h3 v-if="isCollectionNotFound">{{ $t('collection_not_found') }}</h3>
          <h3 v-else>
            {{ collection.name }}
            <span
              v-if="collection.id"
              class="badge badge-pill ml-1 text-capitalize align-middle border"
              :class="isPublic ? 'badge-success' : 'badge-light text-muted'"
            >
              {{ $t(isPublic ? 'collectionVisibility.public' : 'collectionVisibility.private') }}
            </span>
          </h3>
          <ContentItemIdLabel v-if="collection.id" :id="collection.id" class="mt-1" />
          <blockquote v-if="!isCollectionNotFound" class="m-2 pl-2 border-left border-dark">
            {{ collection.description }}
          </blockquote>
          <p v-if="collection.id" class="m-0 small">
            Last modified on {{ $d(collection.lastModifiedDate, 'long') }}. Created on
            {{ $d(collection.creationDate, 'long') }}.
          </p>
        </section>

        <section v-if="!isCollectionNotFound" class="ml-auto py-3 text-right">
          <CopyToDatalabButton
            v-if="collection.id"
            class="m-1 d-inline-block text-left"
            :base64Filters="base64Filters"
            resource="search"
            functionName="find"
            :public-api-url="publicApiUrl"
          />
          <router-link
            :to="
              updateCurrentRoute({
                name: 'compare',
                query: { left: `c:${$route.params.collection_id}` }
              })
            "
            class="m-1"
          >
            <button type="button" class="btn btn-outline-info btn-sm">
              {{ $t('compare_collection') }}
            </button>
          </router-link>
          <b-button
            v-if="collection.id && isPublic"
            class="m-1"
            size="sm"
            variant="outline-primary"
            :title="$t('share_link_title')"
            @click="copyShareLink"
          >
            {{ $t(shareLinkCopied ? 'share_link_copied' : 'share_link') }}
          </b-button>
          <b-button
            v-if="isCollectionOwner"
            class="m-1"
            size="sm"
            :variant="isPublic ? 'outline-success' : 'outline-secondary'"
            @click="changeAccessLevel(isPublic ? 'private' : 'public')"
          >
            {{
              $t(isPublic ? 'collectionVisibility.makePrivate' : 'collectionVisibility.makePublic')
            }}
          </b-button>
          <b-dropdown
            v-if="isCollectionOwner"
            class="m-1"
            size="sm"
            variant="outline-primary"
            :text="$t('edit_collection')"
            right
            ref="edit_collection"
          >
            <div class="modal-edit pt-2 px-3 background-light">
              <label for="collectionName">Name</label>
              <input
                type="text"
                name="collectionName"
                class="form-control mb-3"
                v-on:keyup.enter="save(collection)"
                v-model="collection.name"
              />
              <label for="collectionDesc">Description</label>
              <textarea
                type="text"
                name="collectionDesc"
                class="form-control"
                v-on:keyup.enter="save(collection)"
                v-model="collection.description"
              />
              <button
                type="button"
                class="btn btn-outline-primary btn-sm form-control my-3"
                v-on:click="save(collection)"
              >
                {{ $t('update_collection') }}
              </button>
              <button
                type="button"
                class="btn btn-outline-danger btn-sm form-control mb-3"
                v-on:click.alt="remove(collection)"
                v-on:click.exact="showConfirmDeleteModal"
              >
                {{ $t('delete_collection') }}
              </button>
            </div>
          </b-dropdown>
        </section>

        <Modal
          id="confirmDelete"
          :title="$t('delete_collection')"
          centered
          :show="isConfirmDeleteModalVisible"
          @ok="
            () => {
              console.info('[CollectionDetailPage] remove: ', collection)
              hideConfirmDeleteModal()
              remove(collection)
            }
          "
          @close="hideConfirmDeleteModal"
        >
          {{ $t('confirm_delete', [collection.name]) }}
        </Modal>
      </b-navbar>

      <b-navbar v-else>
        <section class="pt-2 pb-1">
          <span class="label small-caps">{{ $t('collections') }}</span>
          <h3 class="mb-1">{{ $t('all_collections_title') }}</h3>
        </section>
      </b-navbar>

      <b-tabs v-if="!isCollectionNotFound" pills class="mx-3">
        <template v-slot:tabs-end>
          <b-nav-item
            v-for="(tabItem, i) in tabs"
            :key="i"
            class="pl-2"
            :class="{ active: tabItem.name === tab.name }"
            active-class="none"
            :to="updateCurrentRoute({ query: { tab: tabItem.name } })"
          >
            <span v-html="tabItem.label"></span>
          </b-nav-item>
        </template>
      </b-tabs>

      <b-navbar
        class="px-0 py-2 border-bottom"
        v-if="
          !isCollectionNotFound &&
          tab.name !== TAB_RECOMMENDATIONS &&
          (tab.name !== TAB_OVERVIEW || $route.params.collection_id)
        "
      >
        <b-navbar-nav v-if="$route.params.collection_id" class="ml-3">
          <form class="form-inline">
            <router-link class="btn btn-outline-primary btn-sm" :to="searchPageLink">
              {{ $t('actions.searchMore') }}
            </router-link>
          </form>
        </b-navbar-nav>
        <b-navbar-nav v-if="$route.params.collection_id" class="ml-3">
          <b-button
            @click="handleExportCollection"
            size="sm"
            variant="outline-primary"
            class="d-flex align-items-center"
          >
            <div>{{ $t('label_export_csv') }}</div>
            <div class="dripicons-export ml-1"></div>
          </b-button>
          <info-button
            name="am-i-allowed-to-automatically-mass-download-newspaper-images-and-texts"
            class="float-right ml-2"
          />
        </b-navbar-nav>
      </b-navbar>
    </template>

    <div v-if="isCollectionNotFound" class="p-4 text-center" role="alert">
      <p class="pt-4">
        <b>{{ $t('collection_not_found_reason') }}</b>
      </p>
      <p>{{ $t('collection_not_found_hint') }}</p>
    </div>

    <div v-else-if="tab.name === TAB_ARTICLES" class="collection-group">
      <div v-if="fetching">
        <i-spinner class="text-center m-5 p-5" />
      </div>

      <b-container v-else-if="paginationTotalRows > 0" fluid>
        <b-row>
          <b-col
            cols="12"
            v-for="(contentItem, index) in contentItems"
            v-bind:key="`${index}-${contentItem.id}`"
          >
            <div class="p-3 border rounded my-2 shadow-sm">
              <ContentItemListItem
                :contentItem="contentItem"
                showCollections
                showProvider
                showSpecs
                showMeta
                showIcon
                showLink
                showTitle
                showMediaSource
                showDate
                showTopics
                compactTopics
                showType
                showSnippet
                showMatches
                showContentItemAccess
                showOcrQuality
                showIIIFThumbnail
                showSemanticEnrichments
                enableAddToCollection
                contentItemTopicClasses="col-12 col-xxl-6"
              />
            </div>
          </b-col>
        </b-row>
      </b-container>

      <div v-else class="p-4">
        <p class="text-center pt-4">
          <b>{{ $t('no_articles_in_collection') }}</b>
        </p>
        <p class="text-center">{{ $t('no_articles_in_collection_long') }}</p>
      </div>

      <div class="my-5"></div>
      <div
        v-if="!fetching && paginationTotalRows > paginationPerPage"
        class="fixed-pagination-footer p-1 m-0"
      >
        <pagination
          size="sm"
          v-bind:perPage="paginationPerPage"
          v-bind:currentPage="paginationCurrentPage"
          v-bind:totalRows="paginationTotalRows"
          v-on:change="onInputPagination"
          class="float-left small-caps"
        />
      </div>
    </div>

    <div v-else-if="tab.name === TAB_OVERVIEW" class="p-3">
      <div class="mx-3">
        <div class="tb-title label small-caps font-weight-bold">
          {{ $t('label.year.optionsTitle') }}
          <InfoButton
            class="ml-1"
            :name="$t('label.year.optionsTitle')"
            :default-content="$t('timeline_help')"
            related-faq-id="what-does-the-timeline-of-a-collection-show"
            placement="bottom"
            teleport
          />
        </div>
        <div class="small">{{ $t('label.year.optionsDescription') }}</div>
        <div v-if="dateRangeLabel" class="small" data-testid="collection-date-range">
          {{ dateRangeLabel }}
        </div>
      </div>

      <timeline
        :class="{ loading: isTimelineLoading }"
        :domain="[startYear, endYear]"
        :values="timelineValues"
      >
        <template v-slot="tooltipScope">
          <div v-if="tooltipScope.tooltip.item">
            {{ $d(tooltipScope.tooltip.item.t ?? 0, 'year') }} &middot;
            <b>{{ tooltipScope.tooltip.item.w ?? 0 }}</b>
          </div>
        </template>
      </timeline>

      <b-container fluid class="my-3">
        <b-row>
          <b-col
            sm="12"
            md="12"
            lg="6"
            xl="4"
            class="mb-3"
            v-for="facet in facets"
            v-bind:key="facet.type"
          >
            <stacked-bars-panel
              class=""
              :label="facet.type"
              :buckets="facet.buckets"
              :facet-type="facet.type"
            />
          </b-col>
        </b-row>
      </b-container>
    </div>

    <div v-else-if="tab.name === TAB_RECOMMENDATIONS" class="collection-recommendations h-100">
      <collection-recommendations-panel
        :collection-id="$route.params.collection_id"
        :collection="collection"
        :collection-recommenders-settings="recommendersSettings"
        @settings-updated="handleRecommendersSettingsUpdated"
      >
      </collection-recommendations-panel>
    </div>
  </i-layout-section>
</template>

<script lang="ts">
import { mapStores } from 'pinia'
import { Filter, Facet, FacetType } from '@/models'
import FacetModel from '@/models/Facet'

import Collection from '@/models/Collection'
import ContentItemListItem from '@/components/modules/lists/ContentItem.vue'
// import SearchResultsImageItem from '@/components/modules/SearchResultsImageItem.vue'
// import Article from '@/models/Article'
import Pagination from '@/components/modules/Pagination.vue'
import SearchQuery from '@/models/SearchQuery'
import Timeline from '@/components/modules/Timeline.vue'
import StackedBarsPanel from '@/components/modules/vis/StackedBarsPanel.vue'
import { mapFilters } from '@/logic/queryParams'
import { containsFilter, serializeFilters } from '@/logic/filters'
import CollectionRecommendationsPanel from '@/components/modules/collections/CollectionRecommendationsPanel.vue'
import InfoButton from '@/components/base/InfoButton.vue'
import ContentItemIdLabel from '@/components/ContentItemIdLabel.vue'
import CopyToDatalabButton from '@/components/modules/datalab/CopyToDatalabButton.vue'
import { DatalabPublicApiUrl } from '@/constants'
import { CommonQueryParameters, getQueryParameter } from '../router/util'
import {
  exporter as exporterService,
  collections as collectionsService,
  searchFacets as searchFacetsService,
  contentItems as contentItemsService
} from '@/services'
import Modal from 'impresso-ui-components/components/legacy/BModal.vue'
import { useCollectionsStore } from '@/stores/collections'
import { useSettingsStore } from '@/stores/settings'
import { useNotificationsStore } from '@/stores/notifications'
import { useUserStore } from '@/stores/user'
import { buildExportSignature, isDuplicateExport } from '@/logic/exportGuard'
import { Navigation } from '@/plugins/Navigation'
import { defineComponent } from 'vue'
import { ContentItem } from '@/models/generated/canonical/contentItem'
import Bucket from '@/models/Bucket'
import Helpers from '@/plugins/Helpers'

const QueryParameters = Object.freeze({
  RecommendersSettings: 'rs',
  PaginationCurrentPage: 'p'
})

const TAB_ARTICLES = 'articles'
const TAB_OVERVIEW = 'overview'
const TAB_RECOMMENDATIONS = 'recommendations'

export interface ITab {
  name: string
}

export interface IData {
  tab?: ITab
  contentItems: ContentItem[]
  collection: Collection
  fetching: boolean
  isTimelineLoading: boolean
  isCollectionNotFound: boolean
  paginationPerPage: number
  paginationTotalRows: number
  timevalues: any[]
  facets: Facet[]
  isConfirmDeleteModalVisible: boolean
  shareLinkCopied: boolean
  facetTypes: FacetType[]
  TAB_ARTICLES: string
  TAB_OVERVIEW: string
  TAB_RECOMMENDATIONS: string
}

export default defineComponent({
  inject: ['updateCollectionsListItem'],
  data: () =>
    ({
      tab: undefined,
      contentItems: [],
      collection: new Collection(),
      fetching: false,
      isTimelineLoading: false,
      isCollectionNotFound: false,
      paginationPerPage: 10,
      paginationTotalRows: 0,
      TAB_ARTICLES,
      TAB_OVERVIEW,
      TAB_RECOMMENDATIONS,
      timevalues: [],
      facets: [],
      facetTypes: [
        'newspaper',
        'country',
        'type',
        'language',
        'person',
        'location',
        'topic',
        'partner',
        'copyright'
      ],
      isConfirmDeleteModalVisible: false,
      shareLinkCopied: false
    }) as IData,
  components: {
    ContentItemListItem,
    // SearchResultsImageItem,
    Pagination,
    Timeline,
    StackedBarsPanel,
    CollectionRecommendationsPanel,
    InfoButton,
    ContentItemIdLabel,
    CopyToDatalabButton,
    Modal
  },
  computed: {
    ...mapStores(useCollectionsStore, useSettingsStore, useNotificationsStore, useUserStore),
    $navigation() {
      return new Navigation(this)
    },
    publicApiUrl() {
      return DatalabPublicApiUrl
    },
    isPublic() {
      return this.collection?.status === 'public'
    },
    isCollectionOwner() {
      const user = this.userStore.user
      if (!user || !this.collection?.id) return false
      // explicit creator info, when the API provides it
      if (this.collection.creator?.username) {
        return this.collection.creator.username === user.username
      }
      // fallback: collection ids are prefixed with the creator's uid ("<uid>-<random>")
      return !!user.uid && this.collection.id.startsWith(`${user.uid}-`)
    },
    base64Filters() {
      if (!this.collection?.id) return ''
      return new SearchQuery({
        filters: [{ type: 'collection', q: this.collection.id }]
      }).getSerialized({ serializer: 'protobuf' }) as string
    },
    collectionId() {
      return this.$route.params.collection_id as string
    },
    paginationCurrentPage() {
      return parseInt(this.$route.query[QueryParameters.PaginationCurrentPage] as string, 10) || 1
    },
    startYear() {
      return (window as any).impressoDocumentsYearSpan.firstYear
    },
    endYear() {
      return (window as any).impressoDocumentsYearSpan.lastYear
    },
    /** Zeros up to both ends of the axis, so that the tooltip follows the pointer everywhere. */
    timelineValues() {
      if (!this.timevalues.length) return []
      return Helpers.timeline.addEmptyYearsWithRange(this.timevalues, [
        this.startYear,
        this.endYear
      ])
    },
    dateRangeLabel(): string {
      if (this.isTimelineLoading) return ''
      const values = this.timevalues.filter(({ w }) => w > 0)
      if (!values.length) return ''
      const first = values[0].t
      const last = values[values.length - 1].t
      const count = values.reduce((sum, { w }) => sum + w, 0)
      return this.$t(
        first === last ? 'published_in_year' : 'published_between_years',
        { n: this.$n(count), first, last },
        count
      )
    },
    filters: mapFilters(),
    searchPageLink() {
      return {
        name: 'search',
        query: {
          [CommonQueryParameters.SearchFilters]: serializeFilters([
            { type: 'collection', q: this.collectionId }
          ])
        }
      }
    },
    collections() {
      return this.collectionsStore.collections
    },
    tabs() {
      const mainTabs = [
        {
          label: this.$t('tabs.overview'),
          name: TAB_OVERVIEW
        },
        {
          label: this.$t(
            'numbers.contentItems',
            { n: this.$n(this.paginationTotalRows) },
            this.paginationTotalRows
          ),
          name: TAB_ARTICLES
        }
      ]
      return mainTabs

      // recommendations are hidden for now
      // https://github.com/impresso/impresso-frontend/issues/1669
      // const recommendationsTab = {
      //   label: this.$t('tabs.recommendations'),
      //   name: TAB_RECOMMENDATIONS
      // }
      // return this.$route.params.collection_id != null
      //   ? mainTabs.concat([recommendationsTab])
      //   : mainTabs
    },
    recommendersSettings: {
      /** @returns {import('impresso-jscommons').CollectionRecommendersSettings|undefined} */
      get() {
        const settingsString = getQueryParameter(this, QueryParameters.RecommendersSettings)
        // return protobuf.collectionRecommendersSettings.deserialize(settingsString || '')
        return ''
      },
      /** @param {import('impresso-jscommons').CollectionRecommendersSettings} val */
      set(val) {
        // const settingsString = protobuf.collectionRecommendersSettings.serialize(val)
        const settingsString = ''
        this.$navigation.updateQueryParameters({
          [QueryParameters.RecommendersSettings]: settingsString
        })
      }
    }
  },
  watch: {
    $route: {
      immediate: true,
      async handler({ query, params }) {
        // set active tab
        const tabIdx = this.tabs.findIndex(d => d.name === query.tab)
        this.tab = tabIdx !== -1 ? this.tabs[tabIdx] : this.tabs[0]
        this.isCollectionNotFound = false
        // load collection
        if (params.collection_id) {
          this.fetching = true
          try {
            this.collection = await collectionsService.get(this.collectionId).then(collection => {
              return new Collection({
                name: collection.title,
                description: collection.description,
                id: collection.id,
                lastModifiedDate: collection.updatedAt,
                creationDate: collection.createdAt,
                countItems: collection.totalItems,
                status: collection.accessLevel,
                creator: collection.creator
              })
            })
          } catch (err) {
            // The API gives the same answer for private collections of other users.
            if ((err as { code?: number })?.code !== 404) throw err
            if (params.collection_id === this.collectionId) {
              this.collection = new Collection()
              this.isCollectionNotFound = true
            }
            return
          } finally {
            this.fetching = false
          }
        }
        this.loadCollectionItems()
        if (this.tab.name === TAB_OVERVIEW) {
          await this.loadTimeline()
          await this.loadFacets()
        }
      }
    }
  },
  methods: {
    async copyShareLink() {
      const { href } = this.$router.resolve({
        name: 'collection',
        params: { collection_id: this.collection.id }
      })
      const url = new URL(href, window.location.origin).toString()
      try {
        await navigator.clipboard.writeText(url)
        this.shareLinkCopied = true
        setTimeout(() => {
          this.shareLinkCopied = false
        }, 1500)
      } catch (err) {
        console.warn('[CollectionDetailPage] copyShareLink', err)
        this.notificationsStore.addNotification({
          type: 'error',
          title: this.$t('share_link'),
          message: url
        })
      }
    },
    showConfirmDeleteModal() {
      this.isConfirmDeleteModalVisible = true
    },
    hideConfirmDeleteModal() {
      this.isConfirmDeleteModalVisible = false
    },
    handleExportCollection() {
      const collectionName =
        (this.collection && (this.collection.name as string)) || this.collectionId
      const description = `Export of collection "${collectionName}" (${this.collectionId})`
      const payload = { description: description.slice(0, 1000) }
      const params = {
        query: {
          group_by: 'articles',
          filters: [
            {
              type: 'collection',
              q: [this.collectionId]
            }
          ],
          format: 'csv'
        }
      }
      if (isDuplicateExport(buildExportSignature(payload, params))) return

      exporterService.create(payload, params)
      this.notificationsStore.addNotification({
        type: 'success',
        title: 'Export is being prepared',
        message: 'You can track its progress in Tasks.'
      })
    },
    handleRecommendersSettingsUpdated(settings) {
      this.recommendersSettings = settings
    },
    updateCurrentRoute(route) {
      return {
        ...route,
        query: {
          ...this.$route.query,
          ...route.query
        }
      }
    },
    async loadCollectionItems() {
      if (!this.collectionId) return

      this.fetching = true

      try {
        const response = await contentItemsService.find({
          query: {
            filters: [
              {
                type: 'collection',
                q: this.collectionId
              }
            ],
            limit: this.paginationPerPage,
            offset: (this.paginationCurrentPage - 1) * this.paginationPerPage
          }
        })

        this.paginationTotalRows = response.pagination.total
        this.contentItems = response.data
      } finally {
        this.fetching = false
      }
    },
    gotoArticle(article) {
      if (
        article?.issue == null ||
        [null, '', undefined].includes(article?.issue?.id) ||
        [null, '', undefined].includes(article?.id)
      ) {
        console.error('No issue to go to page')
        return
      }
      this.$router.push({
        name: 'article',
        params: {
          issue_id: article.issue.id,
          page_number: article.pages[0]?.num,
          page_id: article.pages[0]?.id,
          article_id: article.id
        }
      })
    },
    changeAccessLevel(accessLevel: 'public' | 'private') {
      if (!this.collection.id || this.collection.status === accessLevel) return
      this.collectionsStore
        .updateCollectionAccessLevel({
          id: this.collection.id,
          accessLevel
        })
        .then(() => {
          this.collection.status = accessLevel
          // keep the collections list (sidebar) in sync
          const idx = this.collections.findIndex(c => c.id === this.collection.id)
          if (idx >= 0 && this.collections[idx]) {
            this.collections[idx].status = accessLevel
          }
          // update the sidebar item rendered by ListOfFindResponseItems in place,
          // so its visibility badge doesn't go stale
          if (typeof this.updateCollectionsListItem === 'function') {
            this.updateCollectionsListItem(String(this.collection.id), { accessLevel })
          }
          this.notificationsStore.addNotification({
            type: 'success',
            title: this.$t('collectionVisibility.label'),
            message: this.$t(
              accessLevel === 'public'
                ? 'collectionVisibility.notifications.updatedPublic'
                : 'collectionVisibility.notifications.updatedPrivate',
              { title: this.collection.name }
            )
          })
        })
        .catch(err => {
          console.error('[CollectionDetailPage] changeAccessLevel', err)
          this.notificationsStore.addNotification({
            type: 'error',
            title: this.$t('collectionVisibility.label'),
            message: this.$t('collectionVisibility.notifications.updateError', {
              title: this.collection.name
            })
          })
        })
    },
    remove(collection) {
      this.collectionsStore
        .deleteCollection(collection.id)
        .then(() => this.collectionsStore.loadCollections())
        .then(() => this.$router.push({ name: 'collections' }))
    },
    save(collection) {
      if (collection.id) {
        this.collectionsStore
          .editCollection({
            id: collection.id,
            name: collection.name,
            description: collection.description
          })
          .then(res => {
            const idx = this.collections.findIndex(c => c.id === res.id)
            if (idx >= 0 && this.collections[idx]) {
              this.collections[idx].name = res.name
              this.collections[idx].description = res.description
            }
          })
      } else {
        this.collectionsStore
          .addCollection({
            name: collection.name,
            description: collection.description
          })
          .then(res => {
            // TODO: what is this? `fetch` is not defined in this context
            // this.fetch().then(() => {
            //   this.select(new Collection(res.data)) // select the newly created item
            // })
          })
      }
      ;(this.$refs.edit_collection as any).hide(true)
    },
    sortBy(data, field) {
      data.sort((a, b) => {
        if (a[field] < b[field]) {
          return 1
        } else if (a[field] > b[field]) {
          return -1
        }
        return 0
      })
      return data
    },
    onInputPagination(p = 1) {
      this.$navigation.updateQueryParametersWithHistory({
        [QueryParameters.PaginationCurrentPage]: p
      })
    },
    applyFilter() {
      const newFilter = {
        type: 'collection',
        q: this.collection.id
      } satisfies Filter
      this.filters = this.filters.filter(f => !containsFilter(newFilter)(f)).concat([newFilter])
    },
    async loadTimeline() {
      this.isTimelineLoading = true
      return this.collectionsStore
        .loadTimeline(this.collectionId)
        .then(values => {
          this.timevalues = values
        })
        .finally(() => {
          this.isTimelineLoading = false
        })
    },
    async loadFacets() {
      this.facets = []
      const response = await searchFacetsService.find({
        query: {
          facets: this.facetTypes,
          filters: [
            {
              type: 'collection',
              q: this.collectionId
            }
          ]
          // group_by: 'articles',
        }
      })
      this.facets = response.data.map(f => new FacetModel(f as any))
    }
  }
})
</script>

<style lang="scss">
.modal-edit {
  min-width: 400px;
}
.collection-recommendation {
  overflow: hidden;
}
.loading {
  opacity: 0.5;
}
</style>

<i18n lang="json">
{
  "en": {
    "collections": "collections",
    "all_collections_title": "All items in my collections",
    "label_order": "Order By",
    "label_export_csv": "export collection...",
    "sort_date": "Item Date",
    "sort_dateAdded": "Date Added",
    "sort_asc": "Ascending",
    "sort_desc": "Descending",
    "edit_collection": "Edit collection",
    "update_collection": "Update Collection Description",
    "delete_collection": "Delete Collection",
    "compare_collection": "Compare with ...",
    "share_link": "Share link",
    "share_link_copied": "Link copied!",
    "share_link_title": "Copy a link to this public collection",
    "confirm_delete": "Are you sure you want to delete collection '{0}'?",
    "no_articles_in_collection": "No items in collection yet.",
    "no_articles_in_collection_long": "Articles you add to collection will be listed here.",
    "collection_not_found": "Collection not available",
    "collection_not_found_reason": "This collection does not exist or is private.",
    "collection_not_found_hint": "Check the link, or ask the owner to make the collection public.",
    "timeline_help": "The timeline shows the publication years of the items in this collection. All collections use the same time scale so you can compare their coverage.",
    "published_in_year": "no content items | {n} content item published in {first} | {n} content items published in {first}",
    "published_between_years": "no content items | {n} content item published between {first} and {last} | {n} content items published between {first} and {last}"
  },
  "nl": {
    "collections": "Sammelingen",
    "confirm_delete": "Weet je zeker dat je wilt verwijderen?"
  }
}
</i18n>
