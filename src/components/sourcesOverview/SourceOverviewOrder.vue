<template>
  <Dropdown
    :model-value="modelValue"
    :options="options"
    size="sm"
    variant="outline-secondary"
    right
    data-testid="sources-order"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Dropdown from '@/components/layout/Dropdown.vue'
import { SourcesOrders, type SourcesOrder } from '@/logic/sourcesOrder'

defineProps<{ modelValue: SourcesOrder }>()

const emit = defineEmits<{ (e: 'update:modelValue', order: SourcesOrder): void }>()

const { t } = useI18n()
const options = computed(() => SourcesOrders.map(value => ({ value, text: t(`order_${value}`) })))
</script>

<i18n lang="json">
{
  "en": {
    "order_firstDate": "Order by first date ↑",
    "order_-firstDate": "Order by first date ↓",
    "order_lastDate": "Order by last date ↑",
    "order_-lastDate": "Order by last date ↓",
    "order_title": "Order by title, A–Z",
    "order_-title": "Order by title, Z–A",
    "order_-contentItems": "Order by content items ↓"
  }
}
</i18n>
