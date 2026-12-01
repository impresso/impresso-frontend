<template>
  <div class="SearchQueriesQueryPage">
    <LoadingBlock v-if="isLoading" />
    <Alert v-else-if="error" type="warning" :closable="false">{{ $t('errorLoading') }}</Alert>
    <template v-else-if="searchQuery">
      <div class="label small-caps">{{ $t('searchQuery') }}</div>
      <h3 class="mb-2">{{ searchQuery.name || searchQuery.id }}</h3>
      <div class="d-flex align-items-start gap-2 mb-3">
        <blockquote class="text-muted m-0">{{ searchQuery.description }}</blockquote>
        <button type="button" class="btn btn-sm btn-outline-secondary" @click="openEditModal">
          {{ $t('editDescription') }}
        </button>
      </div>
      <pre class="small">{{ JSON.stringify(searchQuery, null, 2) }}</pre>
    </template>

    <InfoModal
      :is-visible="isEditModalVisible"
      :modal-title="$t('editDescription')"
      hide-footer
      @dismiss="isEditModalVisible = false"
    >
      <form @submit.prevent="saveDescription">
        <div class="mb-3">
          <label for="searchQueryDescription" class="form-label">{{ $t('description') }}</label>
          <textarea
            id="searchQueryDescription"
            v-model="descriptionDraft"
            class="form-control"
            rows="4"
            minlength="2"
            maxlength="1000"
            required
          ></textarea>
        </div>
        <Alert v-if="saveError" type="warning" :closable="false" class="mb-3">
          {{ saveError }}
        </Alert>
        <div class="d-flex justify-content-end gap-2">
          <button
            type="button"
            class="btn btn-sm btn-outline-secondary"
            @click="isEditModalVisible = false"
          >
            {{ $t('cancel') }}
          </button>
          <button type="submit" class="btn btn-sm btn-primary" :disabled="isSaving">
            {{ $t('save') }}
          </button>
        </div>
      </form>
    </InfoModal>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Alert from 'impresso-ui-components/components/Alert.vue'
import LoadingBlock from '@/components/LoadingBlock.vue'
import InfoModal from '@/components/InfoModal.vue'
import { searchQueries as searchQueriesService } from '@/services'

const route = useRoute()
const isLoading = ref(false)
const error = ref(false)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const searchQuery = ref<any>(null)

const isEditModalVisible = ref(false)
const descriptionDraft = ref('')
const isSaving = ref(false)
const saveError = ref('')

const openEditModal = () => {
  descriptionDraft.value = searchQuery.value?.description ?? ''
  saveError.value = ''
  isEditModalVisible.value = true
}

const saveDescription = async () => {
  if (!searchQuery.value) return
  isSaving.value = true
  saveError.value = ''
  try {
    const updated = await searchQueriesService.patch(searchQuery.value.id, {
      description: descriptionDraft.value.trim()
    })
    searchQuery.value = { ...searchQuery.value, ...updated }
    isEditModalVisible.value = false
  } catch (e) {
    console.error('[SearchQueriesQueryPage]', e)
    saveError.value = (e as Error).message
  } finally {
    isSaving.value = false
  }
}

watch(
  () => route.params.query_id as string,
  async id => {
    if (!id) return
    isLoading.value = true
    error.value = false
    try {
      searchQuery.value = await searchQueriesService.get(id)
    } catch (e) {
      console.error('[SearchQueriesQueryPage]', e)
      error.value = true
      searchQuery.value = null
    } finally {
      isLoading.value = false
    }
  },
  { immediate: true }
)
</script>

<i18n lang="json">
{
  "en": {
    "searchQuery": "Search query",
    "errorLoading": "Error loading the search query",
    "editDescription": "Edit description",
    "description": "Description",
    "cancel": "Cancel",
    "save": "Save"
  }
}
</i18n>
