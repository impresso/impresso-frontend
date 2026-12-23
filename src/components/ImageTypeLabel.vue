<template>
  <span :title="$te(descriptionKey) ? $t(descriptionKey) : undefined">{{
    $te(labelKey) ? $t(labelKey) : label
  }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export interface ImageTypeLabelProps {
  /** Image type label as returned by the API, or its ID when no label is available. */
  label: string
}

const props = defineProps<ImageTypeLabelProps>()

const labelKey = computed(() => `buckets.imageVisualContent.${props.label}`)
const descriptionKey = computed(() => `imageTypeDescriptions.${props.label}`)
</script>
