<template>
  <b-navbar class="pt-3 pb-1 d-block">
    <section class="py-1">
      <div class="label small-caps">
        <slot name="label"></slot>
      </div>
      <slot name="title">
        <h3 class="mb-1" v-if="isLoading">... (loading)</h3>
        <h3 v-else class="mb-1">
          <span v-if="mediaSource"
            ><MediaSourceLabel
              v-if="mediaSource"
              class="d-inline-block"
              titleClass=""
              :item="mediaSource"
              showLink
          /></span>

          <span class="date" v-if="issue">&nbsp;&mdash;&nbsp;{{ $d(issue.date, 'long') }}</span>
          <span class="pages" v-if="article?.pages"
            >&nbsp;&mdash;
            {{
              $t(
                'pp',
                {
                  pages: article.pages.map(p => p.num).join(', '),
                  n: article.pages.length
                },
                article.pages.length
              )
            }}</span
          >
          <span class="pages" v-else-if="page"
            >&nbsp;&mdash; {{ $t('page', { num: page.num }) }}</span
          >
          <br />
          <b v-if="article"> {{ article.title }}</b>
        </h3>
        <InfoButton v-if="infoButtonRef" :name="infoButtonRef" />
        <div class="d-flex align-items-center">
          <div class="d-flex align-items-center gap-2 flex-wrap">
            <div v-if="article && article.type !== 'no-type'" class="small-caps">
              {{ $t('buckets.type.' + article.type) }}
            </div>
            <div
              v-else-if="issue && !article"
              v-html="
                $t('label_stats', {
                  countArticles: issue.countArticles,
                  countPages: issue.countPages
                })
              "
            ></div>
            <DataProviderLabel v-if="dataProvider" :item="dataProvider" as-label />
            <ContentItemIdLabel v-if="contentItem" :id="contentItem.id" class="mt-1" />
            <RightsLabel v-if="article && article.copyright" :copyright="article.copyright" />
            <ContentItemAccess v-if="contentItem" :item="contentItem" class="mt-1" />
          </div>
          <div class="ml-auto" style="min-width: 200px">
            <slot name="actions"></slot>
          </div>
        </div>
      </slot>
    </section>
  </b-navbar>
</template>
<i18n lang="json">
{
  "en": {
    "page": "p.{num}",
    "label_stats": "Browse <b class='number'>{countArticles}</b> articles in <b class='number'>{countPages}</b> pages"
  }
}
</i18n>
<script setup lang="ts">
import InfoButton from '@/components/base/InfoButton.vue'
import type { Filter, MediaSource, Issue, DataProvider, Page } from '@/models'
import MediaSourceLabel from '@/components/modules/lists/MediaSourceLabel.vue'
import { computed } from 'vue'
import RightsLabel from '@/components/contentItem/RightsLabel.vue'
import DataProviderLabel from './modules/lists/DataProviderLabel.vue'
import ContentItemAccess from './ContentItemAccess.vue'
import ContentItemIdLabel from './ContentItemIdLabel.vue'

export interface IssueViewerPageHeadingProps {
  issue?: Issue
  mediaSource?: MediaSource
  dataProvider?: DataProvider
  page?: Page
  infoButtonRef?: string
  isLoading?: boolean
  article?: any
  contentItem?: any
  showCurrentSearchFilters?: boolean
  filtersWithItems?: Filter[]
}

const props = withDefaults(defineProps<IssueViewerPageHeadingProps>(), {
  filtersWithItems: () => [],
  isLoading: false
})

const MediaSourceId = computed(() => props.issue?.id.split('-')[0])
</script>
