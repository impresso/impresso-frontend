<template>
  <div class="ComparisonToolbar d-flex flex-wrap justify-content-center gap-2 p-4">
    <div class="d-flex align-items-center gap-1">
      <BDropdown size="sm" variant="outline-primary">
        <template v-slot:button-content>
          <span>{{ $t('scale') }}: {{ $t(`scales.${scale}`) }}</span>
        </template>
        <BDropdownItem
          v-for="s in scales"
          :key="s"
          :active="s === scale"
          @click="emit('scale-change', s)"
        >
          {{ $t(`scales.${s}`) }}
        </BDropdownItem>
      </BDropdown>
      <InfoButton
        :name="$t('scaleHelpTitle')"
        :default-content="$t('scaleHelp')"
        related-faq-id="how-inspect-compare"
        teleport
      />
    </div>

    <div class="d-flex align-items-center gap-1">
      <BDropdown size="sm" variant="outline-primary">
        <template v-slot:button-content>
          <span>{{ $t('sortBy') }} {{ $t(`sortingMethods.${sortingMethod}`) }}</span>
        </template>
        <BDropdownItem
          v-for="method in sortingMethods"
          :key="method"
          :active="method === sortingMethod"
          @click="emit('sorting-method-change', method)"
        >
          {{ $t(`sortingMethods.${method}`) }}
        </BDropdownItem>
      </BDropdown>
      <InfoButton
        :name="$t('sortingHelpTitle')"
        :default-content="$t('sortingHelp')"
        related-faq-id="what-is-the-intersection-in-inspect-and-compare"
        teleport
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import InfoButton from '@/components/base/InfoButton.vue'
import BDropdown from '@/components/legacy/bootstrap/BDropdown.vue'
import BDropdownItem from '@/components/legacy/bootstrap/BDropdownItem.vue'
import {
  Scales,
  SortingMethodNames,
  type Scale,
  type SortingMethodName
} from '@/logic/searchQueriesComparison'

defineProps<{
  scale: Scale
  sortingMethod: SortingMethodName
}>()

const emit = defineEmits<{
  (e: 'scale-change', scale: Scale): void
  (e: 'sorting-method-change', method: SortingMethodName): void
}>()

const scales = Scales
const sortingMethods = SortingMethodNames
</script>

<i18n lang="json">
{
  "en": {
    "sortingMethods": {
      "HighestTotalIntersectionInPercents": "Sum of overlap percentages",
      "HighestAbsoluteIntersection": "Number of shared items"
    },
    "scale": "Scale",
    "scales": {
      "linear": "Linear",
      "sqrt": "Square root"
    },
    "scaleHelpTitle": "About the scale",
    "scaleHelp": "<b>Linear</b> makes bar lengths proportional to the counts. <b>Square root</b> makes smaller values easier to see. Both show the same counts.",
    "sortingHelpTitle": "About the order",
    "sortingHelp": "<b>Number of shared items</b> ranks each value by the number of items in both queries.<br><br><b>Sum of overlap percentages</b> adds the share of A’s items that also match B to the share of B’s items that also match A. It can exceed 100.<br><br>Only the order changes. The bars still show counts."
  }
}
</i18n>
