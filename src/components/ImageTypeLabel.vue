<template>
  <span :title="$te(descriptionKey) ? $t(descriptionKey) : undefined">{{ label }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export interface ImageTypeLabelProps {
  /** Image type label as returned by the API, which takes it from impresso-schemas. */
  label: string
}

const props = defineProps<ImageTypeLabelProps>()

const descriptionKey = computed(() => `imageTypeDescriptions.${props.label}`)
</script>
