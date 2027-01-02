<template>
  <InfoModal
    :key="modalKey"
    :modalTitle="$t(`refresh_page_${shownReason}_title`)"
    :isVisible="reason != null"
    dialogClass="modal-dialog-centered"
    @dismiss="emit('dismiss')"
  >
    <p class="mb-0">{{ $t(`refresh_page_${shownReason}_message`) }}</p>
    <template v-slot:modal-footer="{ dismiss }">
      <button type="button" class="btn btn-sm btn-outline-secondary" @click="dismiss">
        {{ $t('refresh_page_later') }}
      </button>
      <button type="button" class="btn btn-sm btn-primary" @click="emit('refresh')">
        {{ $t('refresh_page_action') }}
      </button>
    </template>
  </InfoModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import InfoModal from '@/components/InfoModal.vue'
import type { PageLoadFailureReason } from '@/composables/usePageLoadFailure'

export interface RefreshPageModalProps {
  /** Why a part of the app could not be loaded. The dialog is hidden when it is `null`. */
  reason: PageLoadFailureReason | null
}

const props = defineProps<RefreshPageModalProps>()
const emit = defineEmits<{ dismiss: []; refresh: [] }>()

// Keeps the text in place while the dialog fades out.
const shownReason = ref<PageLoadFailureReason>('newVersion')
// The modal ignores a new failure while it still fades out: each failure gets a new modal.
const modalKey = ref(0)
watch(
  () => props.reason,
  reason => {
    if (!reason) return
    shownReason.value = reason
    modalKey.value++
  },
  { immediate: true }
)
</script>

<i18n lang="json">
{
  "en": {
    "refresh_page_newVersion_title": "A new version of Impresso is available",
    "refresh_page_newVersion_message": "This window still uses the previous version and could not load what you asked for. Please refresh the page to continue.",
    "refresh_page_connection_title": "The page could not be loaded",
    "refresh_page_connection_message": "There may be a problem with your internet connection or with our server. Please check your connection and refresh the page.",
    "refresh_page_later": "Not now",
    "refresh_page_action": "Refresh the page"
  }
}
</i18n>
