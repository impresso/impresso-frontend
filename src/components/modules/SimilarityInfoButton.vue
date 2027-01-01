<template>
  <InfoButton
    class="SimilarityInfoButton"
    :name="$t('title')"
    :default-content="$t('explanation')"
    related-faq-id="how-do-search-modes-work"
    teleport
  />
</template>

<script setup lang="ts">
/**
 * Explains next to the number of results how a similarity search chooses them,
 * with a link to the FAQ.
 */
import InfoButton from '@/components/base/InfoButton.vue'
</script>

<i18n lang="json">
{
  "en": {
    "title": "How are similar results chosen?",
    "explanation": "Keywords and filters are applied first. Impresso then retrieves the results using approximate similarity search and ranks them by similarity."
  }
}
</i18n>
