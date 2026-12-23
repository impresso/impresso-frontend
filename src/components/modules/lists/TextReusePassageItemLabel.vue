<template>
  <div class="TextReusePassageItemLabel">
    <h3 class="font-size-inherit m-0">
      <span class="small sans">Passage in:&nbsp;</span>
      <RouterLink class="font-weight-bold text-decoration-underline" :to="contentItemRoute">{{
        item.title
      }}</RouterLink>
    </h3>

    <RouterLink
      v-if="newspaperRoute"
      class="font-weight-bold text-decoration-underline small"
      :to="newspaperRoute"
    >
      {{ newspaperName }}
    </RouterLink>

    <ItemSelector
      v-if="newspaperId"
      :id="newspaperId"
      :item="{
        ...item.newspaper,
        id: newspaperId
      }"
      type="newspaper"
    />
    <span class="small ml-2">
      {{ $d(new Date(item.date), 'short') }} &ndash;
      {{ $t('pp', { pages: item.pageNumbers.join(',') }, item.pageNumbers.length) }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Routes } from '@/router/routes'
import ItemSelector from '../ItemSelector.vue'

export interface Props {
  item: any
}

const props = withDefaults(defineProps<Props>(), {
  item: null
})

// Some passages come without the newspaper id: take it from the content item id.
const newspaperId = computed<string | undefined>(
  () => props.item.newspaper?.id || props.item.article?.id?.match(/^([^-]+)/)?.[1]
)

const newspaperName = computed<string | undefined>(
  () =>
    props.item.newspaper?.name ||
    (window as any).impressoNewspapers?.[newspaperId.value ?? '']?.name ||
    newspaperId.value
)

const contentItemRoute = computed(() => {
  const p = props.item.pageNumbers[0]
  const articleId = props.item.article.id.match(/-([i0-9]+$)/)[1]

  return {
    name: 'issue-viewer',
    params: {
      issue_id: props.item.issue.id
    },
    query: {
      p,
      articleId,
      text: 1
    }
  }
})

const newspaperRoute = computed(() =>
  newspaperId.value
    ? {
        name: Routes.mediaSource.children.metadata.name,
        params: { media_source_id: newspaperId.value }
      }
    : null
)
</script>
<style>
.bg-dark .TextReusePassageItemLabel h3,
.bg-dark .TextReusePassageItemLabel span,
.bg-dark .TextReusePassageItemLabel a {
  color: var(--clr-white);
}
</style>
