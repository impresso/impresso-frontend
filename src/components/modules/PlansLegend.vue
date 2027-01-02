<template>
  <ul
    v-if="props.kind === 'requirements'"
    class="PlansLegend small py-2 list-unstyled d-flex flex-wrap m-0"
  >
    <li class="d-flex align-items-center mr-4">
      <Icon name="warningCircle" class="mr-1" :stroke-width="1.5" />{{ $t('required') }}
    </li>
    <li class="d-flex align-items-center mr-4">
      <Icon name="check" class="mr-1" :stroke-width="1.5" />{{ $t('done') }}
    </li>
    <li class="d-flex align-items-center">&mdash;&nbsp;{{ $t('notRequired') }}</li>
  </ul>
  <div v-else class="PlansLegend PlansLegend--access small py-2">
    <ul class="list-unstyled d-flex flex-wrap m-0">
      <li class="d-flex align-items-center mr-4">
        <Icon name="check" class="mr-1" />{{ $t('available') }}
      </li>
      <li class="d-flex align-items-center mr-4">
        <Icon name="warningCircle" class="mr-1" />
        <i18n-t keypath="restricted" tag="span">
          <template #corpusOverview>
            <LinkToModal class="text-decoration-underline d-inline" :view="ViewCorpusOverview">{{
              $t('corpusOverview')
            }}</LinkToModal>
          </template>
        </i18n-t>
      </li>
      <li class="d-flex align-items-center">
        <Icon name="cross" class="mr-1" />{{ $t('notAvailable') }}
      </li>
    </ul>
    <p class="m-0 mt-1">{{ $t('facsimiles') }}</p>
  </div>
</template>

<script setup lang="ts">
import Icon from '../base/Icon.vue'
import LinkToModal from '../LinkToModal.vue'
import { ViewCorpusOverview } from '@/constants'

export interface PlansLegendProps {
  /** The part of the plans table that the legend explains. The same icons mean different things. */
  kind?: 'access' | 'requirements'
}
const props = withDefaults(defineProps<PlansLegendProps>(), { kind: 'access' })
</script>

<style>
.PlansLegend svg.Icon {
  flex-shrink: 0;
}
.PlansLegend--access svg.Icon {
  stroke: var(--impresso-color-black);
}
</style>

<i18n lang="json">
{
  "en": {
    "required": "Required",
    "done": "Done",
    "notRequired": "Not required",
    "available": "Available",
    "restricted": "Depends on the collection: the partner sets the conditions, see the {corpusOverview}",
    "corpusOverview": "Impresso Corpus Catalogue",
    "notAvailable": "Not available",
    "facsimiles": "Facsimiles and audio records can be viewed or played in Impresso, but not downloaded. Exports contain no page scans or recordings."
  }
}
</i18n>
