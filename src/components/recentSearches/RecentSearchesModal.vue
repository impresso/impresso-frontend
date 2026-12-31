<template>
  <InfoModal
    :isVisible="isVisible"
    :modalTitle="$t('modalTitle')"
    dialogClass="modal-dialog-scrollable modal-dialog-centered modal-lg"
    @dismiss="emit('dismiss')"
  >
    <p>{{ $t('description', { limit: SearchQueryHistoryLimit }) }}</p>
    <RecentSearchesList @select="emit('dismiss')" />
  </InfoModal>
</template>

<script setup lang="ts">
import InfoModal from '@/components/InfoModal.vue'
import RecentSearchesList from './RecentSearchesList.vue'
import { SearchQueryHistoryLimit } from '@/stores/searchQueries'

defineProps<{ isVisible?: boolean }>()

const emit = defineEmits<{
  dismiss: []
}>()
</script>

<i18n lang="json">
{
  "en": {
    "modalTitle": "Recent searches",
    "description": "Your last {limit} searches in Search Text, newest first. They are kept in this browser, not in your account."
  }
}
</i18n>
