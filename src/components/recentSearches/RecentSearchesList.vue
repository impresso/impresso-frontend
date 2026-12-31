<template>
  <p v-if="!entries.length" class="text-muted mb-0">{{ $t('noRecentSearches') }}</p>
  <ul v-else class="list-unstyled mb-0">
    <li
      v-for="entry in entries"
      :key="entry.hash"
      class="mb-2 bg-light p-3 rounded border d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2"
    >
      <div>
        {{ entry.summary || entry.hash }}
        <span class="small text-muted ml-2">
          {{ $t('lastUsed') }} <TimeAgo :date="new Date(entry.timestamp)" />
        </span>
      </div>
      <div class="d-flex gap-3 text-nowrap">
        <RouterLink
          v-for="{ name, label } in targets"
          :key="name"
          class="small text-decoration-underline"
          :to="{ name, query: { sq: entry.hash } }"
          @click="emit('select')"
        >
          {{ $t(label) }}
        </RouterLink>
      </div>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import TimeAgo from '@/components/TimeAgo.vue'
import { useSearchQueriesStore } from '@/stores/searchQueries'

const emit = defineEmits<{
  /** The user opens one of the searches. */
  select: []
}>()

const targets = [
  { name: 'search', label: 'searchText' },
  { name: 'sources', label: 'corpusOverview' }
]

const searchQueriesStore = useSearchQueriesStore()
/** The store keeps the most recently used search first. */
const entries = computed(() => searchQueriesStore.all)
</script>

<i18n lang="json">
{
  "en": {
    "noRecentSearches": "Your recent searches will appear here.",
    "lastUsed": "last used",
    "searchText": "Search Text",
    "corpusOverview": "Corpus overview"
  }
}
</i18n>
