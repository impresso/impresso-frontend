<template>
  <span :class="props.class">
    <template v-if="asLabel"
      ><span class="small-caps">{{ $t('label_provider') }}</span
      >{{ ' ' }}</template
    >
    <span v-else v-html="$t(withDash ? 'label_provided_by_dash_before' : 'label_providedBy')" />
    <ItemSelector
      v-if="showLink"
      :id="item.id"
      :label="displayedTitle"
      :item="{ id: item.id, name: title }"
      type="partner"
      :class="titleClass"
      v-bind="asLabel ? { title } : {}"
      hideIcon
    />
    <span v-else :class="titleClass" v-bind="asLabel ? { title } : {}">{{ displayedTitle }}</span>
  </span>
</template>

<i18n lang="json">
{
  "en": {
    "label_provider": "Provider",
    "label_provided_by_dash_before": "&mdash; provided by ",
    "label_providedBy": "Provided by "
  }
}
</i18n>

<script setup lang="ts">
import type { DataProvider } from '@/models'
import ItemSelector from '../ItemSelector.vue'
import { computed } from 'vue'
import { getDataProviderLabel, withoutAbbreviation } from '@/services/local/dataProviders'

export interface DataProviderLabelProps {
  item: DataProvider
  showLink?: boolean
  titleClass?: string
  class?: string
  withDash?: boolean
  /**
   * Show "Provider" as a label instead of the words "provided by". The name then has no
   * abbreviation: it is in the tooltip.
   */
  asLabel?: boolean
}

const props = withDefaults(defineProps<DataProviderLabelProps>(), {
  showLink: true,
  titleClass: '',
  class: '',
  withDash: true
})

const title = computed(() => {
  return getDataProviderLabel(props.item)
})
const displayedTitle = computed(() =>
  props.asLabel ? withoutAbbreviation(title.value) : title.value
)
</script>
