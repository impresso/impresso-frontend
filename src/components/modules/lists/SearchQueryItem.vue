<template>
  <div class="SearchQueryItem">
    <div class="d-flex align-items-center gap-2 mb-0">
      <Icon v-if="showIcon" name="bookmark" :stroke-width="2" :width="16" :height="16" />
      <h3 class="m-0 font-size-inherit font-weight-bold line-height-inherit">
        <RouterLink v-if="showLink" :to="routerLinkUrl">{{ title }}</RouterLink>
        <span v-else>{{ title }}</span>
        <label v-if="item.countItems != null" class="badge badge-light ml-2">
          {{ $n(item.countItems) }}
        </label>
      </h3>
    </div>

    <div v-if="item.lastModifiedDate">
      <label class="text-muted small-caps">{{ $t('lastModifiedDate') }}</label>
      {{ ' ' }}
      <TimeAgo class="small" :date="item.lastModifiedDate" />
    </div>

    <blockquote class="text-muted" v-if="showDescription && item.description">
      {{ item.description }}
    </blockquote>
    <ContentItemIdLabel v-if="showId" :id="item.id"></ContentItemIdLabel>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Icon from '@/components/base/Icon.vue'
import TimeAgo from '@/components/TimeAgo.vue'
import ContentItemIdLabel from '@/components/ContentItemIdLabel.vue'
import { Routes } from '@/router/routes'

export interface SearchQueryItemData {
  id: string
  name?: string
  description?: string
  creationDate?: string
  lastModifiedDate?: string
  countItems?: number
}

export interface SearchQueryItemProps {
  item: SearchQueryItemData
  showIcon?: boolean
  showId?: boolean
  showDescription?: boolean
  showLink?: boolean
}

const props = defineProps<SearchQueryItemProps>()

const MaxTitleLength = 30

const title = computed(() => {
  const text = props.item.description || props.item.id
  return text.length > MaxTitleLength ? `${text.slice(0, MaxTitleLength)}…` : text
})

const routerLinkUrl = computed(() => ({
  name: Routes.searchQueries.children.query.name,
  params: { query_id: props.item.id }
}))
</script>

<i18n lang="json">
{
  "en": {
    "lastModifiedDate": "Last modified"
  }
}
</i18n>
