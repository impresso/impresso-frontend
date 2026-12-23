<template>
  <RouterLink :to="destination" class="small text-decoration-underline" @click.stop>
    {{ count ? $t('viewAll', { n: $n(count) }, count) : $t('showAll') }}
    <span aria-hidden="true"> →</span>
  </RouterLink>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { serializeFilters } from '@/logic/filters'
import { CommonQueryParameters } from '@/router/util'

const props = defineProps<{ clusterId: string; count?: number }>()

// Include passages outside the original search, even when navigating within Passages.
const destination = computed(() => ({
  name: 'textReusePassages',
  query: {
    [CommonQueryParameters.PageNumber]: 1,
    [CommonQueryParameters.SearchFilters]: serializeFilters([
      { type: 'textReuseCluster', context: 'include', q: props.clusterId }
    ])
  }
}))
</script>

<i18n lang="json">
{
  "en": {
    "showAll": "Show all passages in this cluster",
    "viewAll": "View 1 passage | View all {n} passages"
  }
}
</i18n>
