<template>
  <InfoModal
    :isVisible="isVisible"
    :modalTitle="modalTitle"
    dialogClass="modal-dialog-scrollable modal-dialog-centered modal-lg"
    @dismiss="emit('dismiss')"
  >
    <h5 class="mb-3">{{ title }}</h5>
    <p>{{ $t('introduction') }}</p>
    <ul class="pl-3 mb-4">
      <li v-for="tip in tips" :key="tip" class="mb-2">{{ $t(tip) }}</li>
    </ul>
    <div v-if="visibleFilters.length" class="bg-light p-3 rounded border mb-3">
      {{ $t('currentSearch') }}{{ ' ' }}
      <SearchQuerySummary :searchQuery="{ filters: visibleFilters }" />
    </div>
    <p class="mb-0">
      <LinkToModal
        class="text-decoration-underline"
        :view="ViewRecentSearches"
        @click="emit('dismiss')"
        >{{ $t('openRecentSearches') }}</LinkToModal
      >
    </p>
    <template #modal-footer="{ dismiss }">
      <div class="w-100 d-flex align-items-center justify-content-between gap-3">
        <span class="small text-muted ml-2">{{ $t('openAgain') }}</span>
        <button type="button" class="btn btn-sm btn-outline-secondary" @click="dismiss">
          {{ $t('actions.dismiss') }}
        </button>
      </div>
    </template>
  </InfoModal>
</template>
<script lang="ts" setup>
import { computed } from 'vue'
import InfoModal from '../InfoModal.vue'
import LinkToModal from '../LinkToModal.vue'
import SearchQuerySummary from '../modules/SearchQuerySummary.vue'
import { ViewRecentSearches } from '@/constants'
import type { Filter } from '@/models'

export type SourcesOverviewModalProps = {
  title?: string
  modalTitle?: string
  isVisible?: boolean
  /** The filters applied to the page. */
  filters?: Filter[]
}
const props = withDefaults(defineProps<SourcesOverviewModalProps>(), {
  title: "Corpus overview: explore Impresso's newspaper and radio collection",
  modalTitle: 'Getting started guide',
  filters: () => []
})
const emit = defineEmits<{
  dismiss: []
}>()

const tips = ['tipFilter', 'tipDetails', 'tipNavigator', 'tipSettings']

/** Search adds `hasTextContents` to every query, users never see it as a filter. */
const visibleFilters = computed(() =>
  props.filters.filter(({ type }) => type !== 'hasTextContents')
)
</script>
<i18n lang="json">
{
  "en": {
    "introduction": "Each row is a media source, a newspaper or a radio station. The bars show how many content items it has over time.",
    "tipFilter": "Filter: search by keyword or add filters on the left.",
    "tipDetails": "Look closer: click a bar to see details of the media source.",
    "tipNavigator": "Move around: drag in the Navigator, the small map of the whole timeline.",
    "tipSettings": "Adjust: change the scale and the size of the bars in the visualisation settings.",
    "currentSearch": "Your current search is applied: content items",
    "openRecentSearches": "Start from one of your recent searches",
    "openAgain": "You can open this guide again with the button next to \"Visualisation Settings\"."
  }
}
</i18n>
