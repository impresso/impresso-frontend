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
      {{ $d(new Date(item.date), 'short') }}
      <template v-if="item.pageNumbers.length">
        &ndash; {{ $t('pp', { pages: item.pageNumbers.join(',') }, item.pageNumbers.length) }}
      </template>
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useMediaSourceName } from '@/composables/useMediaSourceName'
import { getShortArticleId } from '@/logic/ids'
import { Routes } from '@/router/routes'
import { CommonQueryParameters } from '@/router/util'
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

const newspaperName = useMediaSourceName(newspaperId, () => props.item.newspaper?.name)

const contentItemRoute = computed(() => ({
  name: Routes.issuePage.children.viewer.name,
  params: { issue_id: props.item.issue.id },
  query: {
    [CommonQueryParameters.ContentItemId]: getShortArticleId(props.item.article.id),
    [CommonQueryParameters.PageNumber]: props.item.pageNumbers[0]
  }
}))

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
