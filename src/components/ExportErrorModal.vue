<template>
  <InfoModal
    :key="modalKey"
    :modalTitle="$t(`export_error_${shownKind}_title`)"
    :isVisible="errorKind != null"
    @dismiss="emit('dismiss')"
    dialogClass="modal-dialog-centered"
    hideFooter
  >
    <div class="pb-3" data-testid="export-error-message">
      <p class="mb-0">{{ $t(`export_error_${shownKind}_message`) }}</p>
      <!-- FAQ link goes here -->
    </div>
  </InfoModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import InfoModal from '@/components/InfoModal.vue'
import type { ExportErrorKind } from '@/composables/useCsvExport'

export interface ExportErrorModalProps {
  /** Why the export could not be started. The dialog is hidden when it is `null`. */
  errorKind: ExportErrorKind | null
}

const props = defineProps<ExportErrorModalProps>()
const emit = defineEmits<{ dismiss: [] }>()

// Keeps the text in place while the dialog fades out.
const shownKind = ref<ExportErrorKind>('generic')
// The modal ignores a new error while it still fades out: each error gets a new modal.
const modalKey = ref(0)
watch(
  () => props.errorKind,
  kind => {
    if (!kind) return
    shownKind.value = kind
    modalKey.value++
  },
  { immediate: true }
)
</script>

<i18n lang="json">
{
  "en": {
    "export_error_inProgress_title": "An export is already running",
    "export_error_inProgress_message": "You already have an export in progress, so this new one was not started. You can follow the current one in Tasks. Once it has finished, please request your export again.",
    "export_error_busy_title": "The export service is busy",
    "export_error_busy_message": "Your export was not started because there are too many requests right now. Please wait a few minutes and try again.",
    "export_error_generic_title": "The export could not be started",
    "export_error_generic_message": "Something went wrong while requesting your export. Please try again later."
  }
}
</i18n>
