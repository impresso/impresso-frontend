<template>
  <WithTooltip
    class="ContentItemOcrQuality d-inline-block"
    :disabled="level === 'unknown'"
    :content="$t(`${recognitionType}.${level}`)"
  >
    <span class="small">
      {{ $t(`${recognitionType}.label`) }}
      {{
        level === 'unknown' ? $t('unknown') : `${$n(rating * 100, { maximumFractionDigits: 0 })}%`
      }}
    </span>
  </WithTooltip>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ContentItem } from '@/models/generated/canonical/contentItem'
import WithTooltip from '@/components/base/WithTooltip.vue'

export interface ContentItemOcrQualityProps {
  contentItem: ContentItem
  goodThreshold?: number // The tooltip says "good" from here (default 0.8)
  mediumThreshold?: number // The tooltip says "medium" from here (default 0.4)
}

const props = withDefaults(defineProps<ContentItemOcrQualityProps>(), {
  goodThreshold: 0.8,
  mediumThreshold: 0.4
})

const recognitionType = computed(() =>
  props.contentItem.meta?.sourceMedium === 'audio' ? 'asr' : 'ocr'
)

const rating = computed(() => props.contentItem.semanticEnrichments?.ocrQuality ?? 0)

const level = computed(() => {
  // As before, 0 is treated like a missing value.
  if (rating.value === 0) return 'unknown'
  if (rating.value >= props.goodThreshold) return 'good'
  return rating.value >= props.mediumThreshold ? 'medium' : 'bad'
})
</script>

<i18n lang="json">
{
  "en": {
    "unknown": "unknown",
    "ocr": {
      "label": "OCR quality:",
      "good": "Good OCR quality",
      "medium": "Medium OCR quality",
      "bad": "Bad OCR quality"
    },
    "asr": {
      "label": "ASR quality:",
      "good": "Good ASR quality",
      "medium": "Medium ASR quality",
      "bad": "Bad ASR quality"
    }
  }
}
</i18n>
