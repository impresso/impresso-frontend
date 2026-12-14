<template>
  <i-layout-section main>
    <template #header>
      <div class="p-3 border-bottom">
        <RouterLink :to="{ name: Routes.collections.children.overview.name }"
          >&larr; {{ $t('collections') }}</RouterLink
        >
        <LoadingBlock v-if="isLoading" :height="100" />
        <div v-else-if="loadError" role="alert" class="alert alert-warning mt-2">
          {{ $t('loadError') }}
        </div>
        <template v-else-if="collection">
          <div class="d-flex flex-wrap justify-content-between gap-3 mt-2">
            <section>
              <h3>
                {{ collection.title }}
                <span
                  class="badge badge-pill border text-capitalize"
                  :class="isPublic ? 'badge-success' : 'badge-light text-muted'"
                  >{{
                    $t(isPublic ? 'collectionVisibility.public' : 'collectionVisibility.private')
                  }}</span
                >
              </h3>
              <ContentItemIdLabel :id="collection.id" />
              <blockquote class="m-2 pl-2 border-left border-dark">
                {{ collection.description }}
              </blockquote>
              <p class="small m-0">
                <template v-if="collection.updatedAt"
                  >{{ $t('modified') }} {{ $d(new Date(collection.updatedAt), 'long') }}.
                </template>
                <template v-if="collection.createdAt"
                  >{{ $t('created') }} {{ $d(new Date(collection.createdAt), 'long') }}.</template
                >
              </p>
            </section>
            <section class="d-flex flex-wrap align-items-start gap-2">
              <CopyToDatalabButton
                :base64-filters="serializedFilters"
                resource="search"
                function-name="find"
                :public-api-url="DatalabPublicApiUrl"
              />
              <RouterLink
                class="btn btn-outline-info btn-sm"
                :to="{ name: 'compare', query: { left: `c:${collection.id}` } }"
                >{{ $t('compare') }}</RouterLink
              >
              <button
                v-if="isPublic"
                type="button"
                class="btn btn-outline-primary btn-sm"
                @click="copyShareLink"
              >
                {{ $t(shareLinkCopied ? 'copied' : 'share') }}
              </button>
              <button
                v-if="isOwner"
                type="button"
                class="btn btn-outline-secondary btn-sm"
                :disabled="isSaving"
                @click="changeAccessLevel"
              >
                {{
                  $t(
                    isPublic
                      ? 'collectionVisibility.makePrivate'
                      : 'collectionVisibility.makePublic'
                  )
                }}
              </button>
              <BDropdown
                v-if="isOwner"
                ref="editDropdown"
                size="sm"
                variant="outline-primary"
                contains-form
                :text="$t('edit')"
              >
                <div class="p-3 collection-edit">
                  <label for="collection-name">{{ $t('name') }}</label>
                  <input id="collection-name" v-model="editName" class="form-control mb-2" />
                  <label for="collection-description">{{ $t('description') }}</label>
                  <textarea
                    id="collection-description"
                    v-model="editDescription"
                    class="form-control mb-2"
                  />
                  <button
                    type="button"
                    class="btn btn-outline-primary btn-sm w-100 mb-2"
                    :disabled="isSaving"
                    @click="saveCollection"
                  >
                    {{ $t('save') }}
                  </button>
                  <button
                    type="button"
                    class="btn btn-outline-danger btn-sm w-100"
                    :disabled="isSaving"
                    @click.alt="removeCollection"
                    @click.exact="showDelete = true"
                  >
                    {{ $t('delete') }}
                  </button>
                </div>
              </BDropdown>
            </section>
          </div>
          <ul class="nav nav-pills mt-3">
            <li class="nav-item">
              <RouterLink class="nav-link" :class="{ active: !isList }" :to="tabLink(false)">{{
                $t('tabs.overview')
              }}</RouterLink>
            </li>
            <li class="nav-item">
              <RouterLink class="nav-link" :class="{ active: isList }" :to="tabLink(true)">{{
                $t('contentItems')
              }}</RouterLink>
            </li>
          </ul>
          <div class="d-flex align-items-center gap-2 mt-3">
            <RouterLink class="btn btn-outline-primary btn-sm" :to="searchPageLink">{{
              $t('actions.searchMore')
            }}</RouterLink>
            <button
              class="btn btn-outline-primary btn-sm"
              type="button"
              :disabled="isExporting"
              @click="handleExportCollection"
            >
              {{ $t('export') }}
            </button>
            <InfoButton
              name="am-i-allowed-to-automatically-mass-download-newspaper-images-and-texts"
            />
          </div>
        </template>
      </div>
    </template>
    <template v-if="collection && !isLoading && !loadError">
      <SearchFacetTimeline
        v-if="!isList"
        facet-type="year"
        search-index="search"
        :filters="filters"
        :limit="100000"
        :domain="yearDomain"
        :title="$t('timeline')"
      />
      <RouterView v-slot="{ Component }">
        <component
          v-if="!isList"
          :is="Component"
          :item="collection"
          :list-filters="filters"
          :facet-types="facetTypes"
        />
        <component
          v-else
          :is="Component"
          :key="collection.id"
          :list-filters="filters"
          :page-size="10"
          :current-page="currentPage"
          :list-is-empty-message="$t('empty')"
          @page-changed="onPageChanged"
        >
          <template #default="{ items }">
            <div class="container-fluid">
              <ContentItem
                v-for="item in items"
                :key="item.id"
                :content-item="item"
                class="p-3 border rounded my-2 shadow-sm"
                show-collections
                show-provider
                show-specs
                show-meta
                show-icon
                show-link
                show-title
                show-media-source
                show-date
                show-topics
                show-type
                show-snippet
                show-matches
                show-content-item-access
                show-ocr-quality
                :showIIIFThumbnail="true"
                show-semantic-enrichments
                enable-add-to-collection
              />
            </div>
          </template>
        </component>
      </RouterView>
    </template>
    <Modal
      :show="showDelete"
      :title="$t('delete')"
      centered
      @ok="removeCollection"
      @close="showDelete = false"
      >{{ $t('confirmDelete', [collection?.title]) }}</Modal
    >
  </i-layout-section>
</template>

<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Collection } from '@/models/generated/canonical'
import type { FacetType, Filter } from '@/models'
import { collections as collectionsService, exporter as exporterService } from '@/services'
import { useCollectionsStore } from '@/stores/collections'
import { useNotificationsStore } from '@/stores/notifications'
import { useUserStore } from '@/stores/user'
import { serializeFilters } from '@/logic/filters'
import { buildExportSignature, isDuplicateExport } from '@/logic/exportGuard'
import { CommonQueryParameters } from '@/router/util'
import { Routes } from '@/router/routes'
import { DatalabPublicApiUrl } from '@/constants'
import LoadingBlock from '@/components/LoadingBlock.vue'
import ContentItemIdLabel from '@/components/ContentItemIdLabel.vue'
import ContentItem from '@/components/modules/lists/ContentItem.vue'
import CopyToDatalabButton from '@/components/modules/datalab/CopyToDatalabButton.vue'
import InfoButton from '@/components/base/InfoButton.vue'
import SearchFacetTimeline from '@/components/SearchFacetTimeline.vue'
import BDropdown from '@/components/legacy/bootstrap/BDropdown.vue'
import Modal from 'impresso-ui-components/components/legacy/BModal.vue'

type CollectionWithCreator = Collection & { creator?: { username?: string } }
const route = useRoute()
const router = useRouter()
const collectionsStore = useCollectionsStore()
const notifications = useNotificationsStore()
const userStore = useUserStore()
const updateSidebar = inject<(id: string, patch: Record<string, unknown>) => void>(
  'updateCollectionsListItem',
  () => {}
)
const refreshSidebar = inject<() => Promise<void>>('refreshCollectionsList', async () => {})
const collection = ref<CollectionWithCreator>()
const isLoading = ref(false)
const loadError = ref(false)
const isSaving = ref(false)
const isExporting = ref(false)
const showDelete = ref(false)
const shareLinkCopied = ref(false)
const editName = ref('')
const editDescription = ref('')
const editDropdown = ref<{ hide: () => void } | null>(null)
const collectionId = computed(() => String(route.params.collection_id || ''))
const filters = computed<Filter[]>(() => [{ type: 'collection', q: collectionId.value }])
const serializedFilters = computed(() => serializeFilters(filters.value))
const searchPageLink = computed(() => ({
  name: 'search',
  query: { [CommonQueryParameters.SearchFilters]: serializedFilters.value }
}))
const isList = computed(
  () => route.name === Routes.collections.children.collection.children.contentItems.name
)
const isPublic = computed(() => collection.value?.accessLevel === 'public')
const isOwner = computed(() => {
  const user = userStore.user
  if (!user || !collection.value) return false
  if (collection.value.creator?.username) return collection.value.creator.username === user.username
  return !!user.uid && collection.value.id.startsWith(`${user.uid}-`)
})
const currentPage = computed(() => {
  const value = Number(route.query.p)
  return Number.isSafeInteger(value) && value > 0 ? value : 1
})
const facetTypes: FacetType[] = [
  'newspaper',
  'country',
  'type',
  'language',
  'person',
  'location',
  'topic',
  'partner',
  'copyright'
]
const yearDomain = computed(() => {
  const span = (
    window as Window & { impressoDocumentsYearSpan?: { firstYear: number; lastYear: number } }
  ).impressoDocumentsYearSpan
  return span ? [span.firstYear, span.lastYear] : undefined
})
const tabLink = (list: boolean) => {
  const { p, tab, ...query } = route.query
  return {
    name: list
      ? Routes.collections.children.collection.children.contentItems.name
      : Routes.collections.children.collection.name,
    params: { collection_id: collectionId.value },
    query,
    hash: route.hash
  }
}
const onPageChanged = (page: number) => {
  if (page === currentPage.value) return
  router.push({
    query: { ...route.query, p: page > 1 ? String(page) : undefined },
    hash: route.hash
  })
}
function updateStoredCollection(id: string, patch: Record<string, unknown>) {
  const item = collectionsStore.collectionsValue.find(value => 'id' in value && value.id === id)
  if (item) Object.assign(item, patch)
}
function notifyFailure(message: string, error: unknown) {
  console.error('[CollectionDetailPage]', message, error)
  notifications.addNotification({ type: 'error', title: 'Collection', message })
}
let loadId = 0
watch(
  collectionId,
  async id => {
    const request = ++loadId
    collection.value = undefined
    loadError.value = false
    if (!id) return
    isLoading.value = true
    try {
      const result = (await collectionsService.get(id)) as CollectionWithCreator
      if (request !== loadId) return
      collection.value = result
      editName.value = result.title ?? ''
      editDescription.value = result.description ?? ''
    } catch {
      if (request === loadId) loadError.value = true
    } finally {
      if (request === loadId) isLoading.value = false
    }
  },
  { immediate: true }
)

async function copyShareLink() {
  if (!collection.value) return
  const { href } = router.resolve({
    name: Routes.collections.children.collection.name,
    params: { collection_id: collection.value.id }
  })
  const url = new URL(href, window.location.origin).toString()
  try {
    await navigator.clipboard.writeText(url)
    shareLinkCopied.value = true
    setTimeout(() => {
      shareLinkCopied.value = false
    }, 1500)
  } catch {
    notifications.addNotification({ type: 'error', title: 'Share link', message: url })
  }
}

async function saveCollection() {
  if (!collection.value || !isOwner.value || isSaving.value) return
  const id = collection.value.id
  const name = editName.value
  const description = editDescription.value
  isSaving.value = true
  try {
    await collectionsStore.editCollection({ id, name, description })
    if (collection.value?.id === id)
      collection.value = {
        ...collection.value,
        title: name,
        description
      }
    if (collection.value?.id === id) editDropdown.value?.hide()
    updateSidebar(id, { title: name, description })
    updateStoredCollection(id, {
      name,
      title: name,
      description
    })
  } catch (error) {
    notifyFailure('Unable to update the collection.', error)
  } finally {
    isSaving.value = false
  }
}
async function changeAccessLevel() {
  if (!collection.value || !isOwner.value || isSaving.value) return
  const id = collection.value.id
  const accessLevel = isPublic.value ? 'private' : 'public'
  isSaving.value = true
  try {
    await collectionsStore.updateCollectionAccessLevel({ id, accessLevel })
    if (collection.value?.id === id) collection.value = { ...collection.value, accessLevel }
    updateSidebar(id, { accessLevel })
    updateStoredCollection(id, { status: accessLevel, accessLevel })
    notifications.addNotification({
      type: 'success',
      title: 'Collection visibility',
      message: `Collection is now ${accessLevel}.`
    })
  } catch (error) {
    notifyFailure('Unable to change collection visibility.', error)
  } finally {
    isSaving.value = false
  }
}
async function removeCollection() {
  if (!collection.value || !isOwner.value || isSaving.value) return
  const id = collection.value.id
  isSaving.value = true
  showDelete.value = false
  try {
    await collectionsStore.deleteCollection(id)
    collectionsStore.collectionsValue = collectionsStore.collectionsValue.filter(
      value => !('id' in value) || value.id !== id
    )
    await refreshSidebar()
    if (collectionId.value === id)
      await router.push({ name: Routes.collections.children.overview.name })
  } catch (error) {
    notifyFailure('Unable to delete the collection.', error)
  } finally {
    isSaving.value = false
  }
}
async function handleExportCollection() {
  if (!collection.value || isExporting.value) return
  const id = collection.value.id
  const payload = {
    description: `Export of collection "${collection.value.title || id}" (${id})`.slice(0, 1000)
  }
  const params = {
    query: { group_by: 'articles', filters: [{ type: 'collection', q: [id] }], format: 'csv' }
  }
  if (isDuplicateExport(buildExportSignature(payload, params))) return
  isExporting.value = true
  try {
    const result = await exporterService.create(payload, params)
    if (!(result as { skipped?: boolean })?.skipped)
      notifications.addNotification({
        type: 'success',
        title: 'Export is being prepared',
        message: 'You can track its progress in Tasks.'
      })
  } catch (error) {
    notifyFailure('Unable to start the export.', error)
  } finally {
    isExporting.value = false
  }
}
</script>

<style scoped>
.collection-edit {
  min-width: 300px;
}
</style>
<i18n lang="json">
{
  "en": {
    "collections": "Collections",
    "loadError": "Unable to load this collection.",
    "modified": "Last modified on",
    "created": "Created on",
    "compare": "Compare with ...",
    "share": "Share link",
    "copied": "Link copied!",
    "edit": "Edit collection",
    "name": "Name",
    "description": "Description",
    "save": "Update collection",
    "delete": "Delete collection",
    "confirmDelete": "Are you sure you want to delete collection '{0}'?",
    "contentItems": "Content Items",
    "export": "Export collection...",
    "timeline": "Content items over time",
    "empty": "No items in collection yet."
  }
}
</i18n>
