<template>
  <span class="RightsLabel d-inline-block">
    <span class="small-caps">{{ $t('label_rights') }}</span>
    {{ $t(`buckets.copyright.${props.copyright}`) }}
  </span>
</template>

<script setup lang="ts">
export interface RightsLabelProps {
  /** Copyright status of the content item. "unk" (unknown) is shown too: it matters for reuse. */
  copyright: string
}
const props = defineProps<RightsLabelProps>()
</script>
