<template>
  <button
    type="button"
    class="btn btn-outline-primary btn-sm px-2"
    :title="comparisonSide ? undefined : $t('actions.addFilter')"
    data-testid="add-filter-button"
    v-bind="$attrs"
    @click="openExplorer()"
  >
    <template v-if="comparisonSide">{{ $t('add') }}</template>
    <Icon v-else name="filter" :stroke-width="2" :scale="1" :width="16" :height="16" />
  </button>
  <Teleport to="body">
    <Explorer
      :model-value="corpus ? [] : filters"
      :title="comparisonSide ? $t('heading', { side: comparisonSide }) : undefined"
      :is-visible="isExplorerVisible"
      :initial-q="explorerInitialQ"
      :initial-type="explorerInitialType"
      :included-types="corpus ? explorerIncludedTypes : currentTypes"
      :searching-enabled="corpus"
      @update:modelValue="handleExplorerFiltersChanged"
      @onHide="isExplorerVisible = false"
    >
      <template v-if="comparisonSide" #scope>
        <fieldset class="mb-2">
          <legend class="sr-only">{{ $t('scope') }}</legend>
          <label class="d-block">
            <input
              v-model="corpus"
              type="radio"
              :name="'scope-' + comparisonSide"
              :value="false"
              :disabled="!hasResultsScope"
            />
            <strong>{{ $t('current') }}</strong>
            <small class="ml-1">{{
              $t(hasResultsScope ? 'currentHint' : 'emptyHint', { side: comparisonSide })
            }}</small>
          </label>
          <label class="d-block">
            <input v-model="corpus" type="radio" :name="'scope-' + comparisonSide" :value="true" />
            <strong>{{ $t('all') }}</strong>
            <small class="ml-1">{{ $t('allHint') }}</small>
          </label>
        </fieldset>
      </template>
    </Explorer>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref, Teleport } from 'vue'
import Icon from '@/components/base/Icon.vue'
import Explorer from '@/components/Explorer.vue'
import type { FacetType, Filter } from '@/models'

export interface RefineFiltersButtonProps {
  filters?: Filter[]
  comparisonSide?: 'A' | 'B'
  resultTypes?: string[]
}

const props = withDefaults(defineProps<RefineFiltersButtonProps>(), {
  filters: () => []
})

defineOptions({
  inheritAttrs: false
})

const emit = defineEmits<{
  (e: 'filtersChanged', filters: Filter[]): void
}>()

const explorerIncludedTypes: FacetType[] = [
  'mediaSource',
  'topic',
  'location',
  'person',
  'organisation',
  'nag',
  'collection'
]
const corpus = ref(true)
const currentTypes = computed(() => props.resultTypes as FacetType[] | undefined)
const hasResultsScope = computed(() =>
  props.filters.some(filter => filter.type !== 'hasTextContents')
)
const isExplorerVisible = ref(false)
const explorerInitialQ = ref('')
const explorerInitialType = ref<FacetType>('mediaSource')

const openExplorer = (options: { initialQ?: string; initialType?: FacetType } = {}) => {
  corpus.value = !props.comparisonSide || !hasResultsScope.value || !!options.initialQ
  explorerInitialQ.value = options.initialQ ?? ''
  explorerInitialType.value = explorerIncludedTypes.includes(options.initialType as FacetType)
    ? (options.initialType as FacetType)
    : 'mediaSource'
  isExplorerVisible.value = true
}

const handleExplorerFiltersChanged = (filters: Filter[]) => {
  if (!corpus.value) {
    emit('filtersChanged', filters)
    return
  }
  const filter = filters[0]
  if (filter) {
    emit('filtersChanged', [...props.filters, filter])
  }
}

defineExpose({ openExplorer })
</script>

<i18n lang="json">
{
  "en": {
    "add": "Add filter ...",
    "heading": "Add a filter to {side}",
    "scope": "Where to look",
    "current": "Current results",
    "currentHint": "Only show options found in {side}.",
    "emptyHint": "Add a filter to {side} first.",
    "all": "Entire corpus",
    "allHint": "Search all options. Combining filters may leave you with no results."
  }
}
</i18n>
