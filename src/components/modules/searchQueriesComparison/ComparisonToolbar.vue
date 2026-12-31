<template>
  <div class="ComparisonToolbar d-flex flex-wrap justify-content-center gap-2 p-4">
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
  </div>
</template>

<script setup lang="ts">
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
    "sortBy": "Sort by",
    "sortingMethods": {
      "HighestTotalIntersectionInPercents": "Total intersection span in %",
      "HighestAbsoluteIntersection": "Absolute intersection"
    },
    "scale": "Scale",
    "scales": {
      "linear": "Linear",
      "sqrt": "Square root"
    }
  }
}
</i18n>
