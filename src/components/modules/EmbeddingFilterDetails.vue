<template>
  <div class="EmbeddingFilterDetails small">
    <div v-if="description.contentItemId" class="bg-white rounded border shadow-sm p-2">
      <p v-if="isLoading" class="text-muted mb-1">{{ $t('loading') }}</p>
      <ContentItemCommon
        v-else-if="contentItem"
        :contentItem="contentItem"
        showTitle
        showLink
        showMediaSource
        showDate
        showMeta
        data-testid="embedding-content-item"
      />
      <RouterLink
        v-else
        :to="{
          name: Routes.contentItem.name,
          params: { content_item_id: description.contentItemId }
        }"
        class="d-block mb-1"
        data-testid="embedding-content-item-link"
        >{{ $t('openContentItem') }}</RouterLink
      >
      <ContentItemIdLabel :id="description.contentItemId" />
    </div>
    <blockquote
      v-else-if="description.text"
      class="bg-white rounded border shadow-sm p-2 m-0"
      data-testid="embedding-text"
    >
      “{{ description.text }}”
    </blockquote>
    <p v-else class="text-muted m-0" data-testid="embedding-unnamed">{{ $t('unnamed') }}</p>

    <button
      type="button"
      class="btn btn-sm btn-link px-0 mt-2"
      :aria-expanded="isVectorVisible"
      @click="isVectorVisible = !isVectorVisible"
    >
      {{ $t(isVectorVisible ? 'hideVector' : 'showVector') }}
    </button>
    <div v-if="isVectorVisible" data-testid="embedding-vector">
      <p v-if="description.model" class="mb-1">
        {{
          $t('vectorDescription', {
            model: description.model.toUpperCase(),
            dimensions: description.dimensions
          })
        }}
      </p>
      <pre
        class="EmbeddingFilterDetails__vector bg-light rounded border p-1 mb-2 very-small"
        tabindex="0"
        >{{ description.vector }}</pre>
      <button type="button" class="btn btn-sm btn-outline-primary" @click="copyVector">
        {{ $t(copyState) }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import ContentItemCommon from '@/components/contentItem/ContentItemCommon.vue'
import ContentItemIdLabel from '@/components/ContentItemIdLabel.vue'
import { useContentItem } from '@/composables/useContentItem'
import { describeEmbeddingFilter } from '@/logic/embeddingFilter'
import type { Filter } from '@/models'
import { Routes } from '@/router/routes'

/** Shows what an `embedding` filter is based on: a content item, a text, or only a vector. */
export interface EmbeddingFilterDetailsProps {
  filter: Pick<Filter, 'label' | 'q'>
}

const props = defineProps<EmbeddingFilterDetailsProps>()

const description = computed(() => describeEmbeddingFilter(props.filter))

const { contentItem, isLoading, fetchContentItem } = useContentItem()
const isVectorVisible = ref(false)
const copyState = ref<'copyVector' | 'copied' | 'copyFailed'>('copyVector')
let copyTimeout: ReturnType<typeof setTimeout> | undefined

const loadContentItem = async (id?: string) => {
  if (id == null) return
  try {
    await fetchContentItem(id)
  } catch (error) {
    // The link to the content item is shown instead.
    console.warn(`Could not load the content item "${id}" of the embedding filter:`, error)
  }
}

watch(() => description.value.contentItemId, loadContentItem, { immediate: true })

const copyVector = async () => {
  try {
    await navigator.clipboard.writeText(description.value.vector)
    copyState.value = 'copied'
  } catch (error) {
    console.warn('Could not copy the vector:', error)
    copyState.value = 'copyFailed'
  }
  clearTimeout(copyTimeout)
  copyTimeout = setTimeout(() => (copyState.value = 'copyVector'), 2000)
}

onBeforeUnmount(() => clearTimeout(copyTimeout))
</script>

<style scoped>
.EmbeddingFilterDetails {
  overflow-wrap: anywhere;
}
.EmbeddingFilterDetails__vector {
  max-height: 100px;
  overflow-y: auto;
  white-space: normal;
  word-break: break-all;
}
</style>

<i18n lang="json">
{
  "en": {
    "loading": "Loading the content item…",
    "openContentItem": "Open the content item",
    "unnamed": "A vector without a description. It is not known which text or content item it comes from.",
    "showVector": "Show vector",
    "hideVector": "Hide vector",
    "vectorDescription": "{model} embedding with {dimensions} dimensions",
    "copyVector": "Copy vector",
    "copied": "Copied!",
    "copyFailed": "Could not copy"
  }
}
</i18n>
