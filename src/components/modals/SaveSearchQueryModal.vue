<template>
  <Modal
    :title="title"
    :show="show"
    @close="emit('dismiss')"
    hide-footer
    dialog-class="modal-dialog-centered"
  >
    <Alert type="info" :closable="false" class="mb-3 p-3 small border border-info">
      <p class="m-0 font-weight-bold">{{ $t('filtersOnlyTitle') }}</p>
      <p class="m-0 mt-1">{{ $t('filtersOnlyBody') }}</p>
      <p class="m-0 mt-1 text-muted">{{ $t('filtersOnlyCollectionsHint') }}</p>
    </Alert>
    <CreateCollectionForm
      @submit="saveSearchQuery"
      :autofocus="show"
      :initial-payload="initialPayload"
      :is-loading="isLoading"
      :submit-label="submitLabel"
    >
      <template #form-errors>
        <Alert v-if="error" type="warning" class="mb-3 p-3" role="alert">
          <p class="m-0">{{ error.message }} ({{ error.code }})</p>
        </Alert>
      </template>
    </CreateCollectionForm>
  </Modal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import CreateCollectionForm from 'impresso-ui-components/components/CreateCollectionForm.vue'
import Modal from 'impresso-ui-components/components/legacy/BModal.vue'
import Alert from 'impresso-ui-components/components/Alert.vue'
import type { FeathersError } from '@feathersjs/errors'
import { searchQueries as searchQueriesService } from '@/services'
import { toSerializedFilters } from '@/logic/filters'
import type { Filter } from '@/models'

export interface SaveSearchQueryModalProps {
  show?: boolean
  title?: string
  submitLabel?: string
  filters?: Filter[]
  countItems?: number
  initialPayload?: {
    name: string
    description: string
  }
}

const props = withDefaults(defineProps<SaveSearchQueryModalProps>(), {
  show: false,
  title: 'Save search query',
  submitLabel: 'Save',
  filters: () => [],
  countItems: 0
})

const emit = defineEmits<{
  dismiss: []
  success: [searchQuery: { id: string }]
}>()

const isLoading = ref(false)
const error = ref<FeathersError | null>(null)

async function saveSearchQuery({ name, description }: { name: string; description: string }) {
  isLoading.value = true
  error.value = null
  try {
    const searchQuery = await searchQueriesService.create({
      name,
      description,
      data: toSerializedFilters(props.filters),
      countItems: props.countItems
    })
    emit('success', searchQuery)
  } catch (err) {
    console.error('[SaveSearchQueryModal]', err)
    error.value = err as FeathersError
  } finally {
    isLoading.value = false
  }
}

watch(
  () => props.show,
  newValue => {
    if (newValue) {
      isLoading.value = false
      error.value = null
    }
  }
)
</script>

<i18n lang="json">
{
  "en": {
    "filtersOnlyTitle": "You are saving the search filters only",
    "filtersOnlyBody": "A saved search query is a checkpoint: it stores the filters you have set up, not the results. Running it again will return whatever matches those filters at that time, so the list of articles may change as the corpus grows.",
    "filtersOnlyCollectionsHint": "To keep individual content items, add them to one of your collections instead. Items in a collection are available as a filter facet in the search."
  }
}
</i18n>
