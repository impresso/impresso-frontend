<template>
  <div class="ContentItemTopics">
    <div class="d-flex align-items-center gap-2">
      <b-badge variant="light" class="very-small-caps d-inline-block">{{ $t('topics') }}</b-badge>
      <button
        v-if="hiddenCount > 0"
        type="button"
        class="ContentItemTopics__toggle btn btn-link p-0 small"
        :aria-expanded="isExpanded"
        @click.prevent.stop="isExpanded = !isExpanded"
      >
        {{ isExpanded ? $t('showFewerTopics') : $t('showMoreTopics', { n: hiddenCount }) }}
      </button>
    </div>
    <div class="fluid-container">
      <div class="row">
        <div v-for="topic in visibleTopics" :key="topic.id" :class="props.topicClasses">
          <ContentItemTopicItem :item="topic" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ContentItemTopic } from '@/models/generated/canonical/contentItem'
import ContentItemTopicItem from '../modules/lists/ContentItemTopicItem.vue'

/** How many topics the compact version shows at most, and how relevant they have to be. */
const MaxCompactTopics = 2
const MinCompactRelevance = 0.1

export interface ContentItemTopicsProps {
  topics: ContentItemTopic[]
  /** Column classes of each topic. */
  topicClasses?: string
  /**
   * Show the two strongest topics of at least 10% (or the strongest one, if all are below),
   * and a button for the others. For lists of content items.
   */
  compact?: boolean
}

const props = withDefaults(defineProps<ContentItemTopicsProps>(), {
  topicClasses: 'col-12 col-lg-6 col-xl-4',
  compact: false
})

const isExpanded = ref(false)

const sortedTopics = computed(() =>
  [...props.topics].sort((a, b) => (b.relevance ?? 0) - (a.relevance ?? 0))
)
const compactTopics = computed(() => {
  const relevant = sortedTopics.value.filter(t => (t.relevance ?? 0) >= MinCompactRelevance)
  return relevant.length ? relevant.slice(0, MaxCompactTopics) : sortedTopics.value.slice(0, 1)
})
const hiddenCount = computed(() =>
  props.compact ? props.topics.length - compactTopics.value.length : 0
)
const visibleTopics = computed(() => {
  if (!props.compact) return props.topics
  return isExpanded.value ? sortedTopics.value : compactTopics.value
})
</script>

<i18n lang="json">
{
  "en": {
    "showMoreTopics": "+{n} more",
    "showFewerTopics": "show less"
  }
}
</i18n>
