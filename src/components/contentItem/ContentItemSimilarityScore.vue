<template>
  <WithTooltip
    v-if="hasScore"
    :content="$t('explanation')"
    placement="top"
    :offset-options="{ mainAxis: 4, crossAxis: 0 }"
    :shift-options="{ padding: 20 }"
    strategy="fixed"
  >
    <div class="ContentItemSimilarityScore very-small cursor-pointer">
      {{ $t('similarity') }}
      <span class="font-weight-bold">{{
        $n(props.score, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
      }}</span>
    </div>
  </WithTooltip>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import WithTooltip from '@/components/base/WithTooltip.vue'

export interface ContentItemSimilarityScoreProps {
  /**
   * `relevanceScore` of a content item found with an `embedding` filter.
   * Solr scales the dot product of the two embeddings to (1 + similarity) / 2,
   * and even unrelated texts score around 0.7, so it must not be read as a
   * percentage. Shown as is, to match the Datalab.
   */
  score?: number
}

const props = defineProps<ContentItemSimilarityScoreProps>()

const hasScore = computed(() => Number.isFinite(props.score))
</script>

<i18n lang="json">
{
  "en": {
    "similarity": "Similarity",
    "explanation": "How close this content item is in meaning to the text or content item you are looking for. 1 is the closest match. Even unrelated texts often score around 0.7, so compare the scores within one search."
  }
}
</i18n>
