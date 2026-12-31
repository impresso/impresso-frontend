<template>
  <div class="d-flex align-items-center gap-2">
    <span class="small-caps text-nowrap">{{ $t('label_order') }}</span>
    <Dropdown
      :model-value="modelValue"
      :options="options"
      size="sm"
      variant="outline-secondary"
      right
      data-testid="sources-order"
      @update:model-value="emit('update:modelValue', $event)"
    />
  </div>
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
    "label_order": "Order by",
    "order_firstDate": "First date (oldest first)",
    "order_-firstDate": "First date (newest first)",
    "order_lastDate": "Last date (oldest first)",
    "order_-lastDate": "Last date (newest first)",
    "order_title": "Title (A–Z)",
    "order_-title": "Title (Z–A)",
    "order_-contentItems": "Number of content items"
  }
}
</i18n>
