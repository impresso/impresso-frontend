<template>
  <article :class="{ reference: asReference, ArticleItem: true }">
    <slot name="title">
      <h2 v-if="item.title" class="mb-0 font-weight-bold" data-testid="article-title">
        <router-link v-if="showLink" :to="routerLinkUrl" v-html="item.title"></router-link>
        <a v-else-if="showHref" v-on:click.prevent="onClick" v-html="item.title"></a>
        <span v-else v-html="item.title"></span>
      </h2>
      <div v-else>
        <router-link v-if="showLink" :to="routerLinkUrl" v-html="$t('untitled')"></router-link>
        <a v-else-if="showHref" v-on:click.prevent="onClick">{{ $t('untitled') }}</a>
        <span v-else>{{ $t('untitled') }}</span>
      </div>
    </slot>
    <div v-if="showMeta" class="article-meta">
      <MediaSourceLabel :item="item.mediaSource" lass="d-inline-block" />
      <span data-testid="article-date">{{ item.date ? $d(item.date, 'long') : '' }}</span>
      <span data-testid="article-pages-count"> – {{ pages }}</span>

      <div
        data-testid="article-access-rights"
        v-if="item.dataProvider != null && item.dataProvider.length"
      >
        <DataProviderLabel
          :item="{ id: item.dataProvider, name: item.dataProvider }"
          show-link
          as-label
          class="d-inline"
        ></DataProviderLabel>
        <template v-if="item.accessRight">
          {{ ' ' }}
          &mdash; <RightsLabel :copyright="item.accessRight" />
        </template>
      </div>
    </div>
    <div class="article-meta">
      <span v-if="showType && !showMeta && item.type !== 'no-type'">{{
        $t(`buckets.type.${item.type}`)
      }}</span>
      <span v-if="showPages && !showMeta"> – {{ pages }} </span>
    </div>
    <div
      v-if="showExcerpt && !item?.matches?.length && item.type !== 'image'"
      class="article-excerpt mt-2"
    >
      <blockquote class="text-muted">{{ item.excerpt }}</blockquote>
      <b-badge v-if="showSize" variant="light" class="mr-1 pt-1">
        <span v-if="item.size > 1200">{{ $t('readingTime', { min: item.size / 1200 }) }}</span>
        <span v-else>{{ $t('reducedReadingTime') }}</span>
      </b-badge>
    </div>

    <slot name="actions"></slot>

    <div v-if="showEntities" class="article-extras article-entities mt-2">
      <div v-for="entityType in ['person', 'location', 'organisation']" :key="entityType">
        <div v-if="item[`${entityType}s`]?.length" data-testid="article-locations">
          <Ellipsis :initialHeight="100" :maxHeight="200">
            <b-badge variant="light" class="mr-1 very-small-caps">{{
              $t(`${entityType}s`)
            }}</b-badge>
            <div
              v-for="(entity, idx) in item[`${entityType}s`]"
              v-bind:key="idx"
              class="d-inline small"
            >
              <item-selector
                hide-icon
                :id="entity.id"
                :label="entity.name || entity.label || entity.id"
                :item="entity"
                :type="entityType"
              />
              <span v-if="idx !== item[`${entityType}s`].length - 1">, </span>
            </div>
          </Ellipsis>
        </div>
      </div>
    </div>

    <div
      v-if="showTopics && item.topics?.length"
      class="small article-extras article-topics my-2"
      data-testid="article-topics"
    >
      <b-badge variant="light" class="mr-1 small-caps bg-medium">topics</b-badge>
      <b-row>
        <b-col
          lg="6"
          xl="4"
          class="my-1"
          v-for="(rel, idx) in computedRelevantTopics"
          v-bind:key="idx"
        >
          <viz-bar
            show-border
            show-percent
            :percent="rel.relevance * 100"
            :id="rel.topic.id"
            :item="rel.topic"
            type="topic"
          />
        </b-col>
      </b-row>
    </div>
    <div v-if="showMatches">
      <ul v-if="item.matches?.length" class="article-matches d-flex flex-wrap mt-1 p-0">
        <li
          class="p-1 mb-2 mr-2 me-2 rounded"
          v-for="(match, i) in item.matches"
          v-bind:key="i"
          v-html="match.fragment"
          v-show="match.fragment.trim().length > 0"
        />
      </ul>
    </div>
    <slot name="footer"></slot>
  </article>
</template>

<script lang="ts">
import ItemSelector from '../ItemSelector.vue'
import VizBar from '../../base/VizBar.vue'
import { getShortArticleId } from '@/logic/ids'
import MediaSourceLabel from './MediaSourceLabel.vue'
import Ellipsis from '../Ellipsis.vue'
import { defineComponent, PropType } from 'vue'
import { ArticleInterface } from '@/models/Article'
import { RouterLink } from 'vue-router'
import RightsLabel from '@/components/contentItem/RightsLabel.vue'
import DataProviderLabel from './DataProviderLabel.vue'

export interface LinkParams {
  article_id: string
  page_id: string
  issue_id: string
}

export default defineComponent({
  props: {
    item: {
      type: Object as PropType<ArticleInterface>,
      required: true
    },
    showExcerpt: {
      type: Boolean,
      default: false
    },
    showMatches: {
      type: Boolean,
      default: false
    },
    showPages: {
      type: Boolean,
      default: false
    },
    showSize: {
      type: Boolean,
      default: false
    },
    showLink: {
      type: Boolean,
      default: false
    },
    showHref: {
      type: Boolean,
      default: false
    },
    showMeta: {
      type: Boolean,
      default: false
    },
    showType: {
      type: Boolean,
      default: false
    },
    showEntities: {
      type: Boolean,
      default: false
    },
    showTopics: {
      type: Boolean,
      default: false
    },
    asReference: {
      type: Boolean,
      default: false,
      description: 'Render as reference style'
    },
    minTopicRelevance: {
      type: Number,
      default: 0,
      description: 'Minimum topic relevance to show topics'
    }
  },
  emits: ['click:title'],
  computed: {
    pages() {
      return this.$t(
        'pp',
        {
          pages: this.item.pages?.map(d => d.num)?.join(',')
        },
        this.item.nbPages
      )
    },
    computedRelevantTopics() {
      if (isNaN(this.minTopicRelevance)) return this.item.topics || []
      return (this.item.topics || []).filter(t => t.relevance > this.minTopicRelevance)
    },
    routerLinkUrl() {
      const issueId = this.item.issue ? this.item.issue.id : this.item?.id?.match(/(^.+)-i/)?.[1]
      return {
        name: 'issue-viewer',
        params: {
          issue_id: issueId
        },
        query: {
          ...this.$route.query,
          articleId: this.item.id ? getShortArticleId(this.item.id) : undefined,
          p: this.item.pages?.[0]?.num
        }
      }
    },
    routerLinkParams(): LinkParams {
      return {
        article_id: this.item.id,
        page_id: this.item.pages[0]?.id,
        issue_id: this.item.issue?.id ?? this.item.id.match(/(^.+)-i/)[1]
      }
    }
  },
  methods: {
    onClick() {
      this.$emit('click:title', {
        name: 'article',
        params: this.routerLinkParams
      })
    }
  },
  components: {
    ItemSelector,
    VizBar,
    MediaSourceLabel,
    Ellipsis,
    RouterLink,
    DataProviderLabel,
    RightsLabel
  }
})
</script>

<style lang="scss">
.ArticleItem .article-newspaper {
  font-weight: bold;
}

.ArticleItem .date {
  text-transform: lowercase;
  font-variant: small-caps;
}

.ArticleItem {
  h2 {
    font-size: 1.2em;
  }
}

.ArticleItem.reference {
  display: flex;
  flex-direction: column;

  h2,
  .article-meta {
    font-size: inherit;
    display: inline-block;
  }

  h2::after {
    content: ', ';
  }

  .date {
    text-transform: none;
    font-variant: normal;
  }

  .article-newspaper {
    font-weight: normal;
  }

  .article-excerpt {
    margin-top: auto !important;
    font-size: inherit;
  }
}

.ArticleItem .article-topics > div {
  columns: 4 270px;

  div {
    break-inside: avoid-column;
  }
}

.ArticleItem .article-topics div.flex-grow-1 {
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
}

.ArticleItem ul.article-matches {
  list-style-type: none;
  font-size: smaller;
}

.ArticleItem ul.article-matches li {
  border-left-width: 0 !important;
  background: var(--impresso-color-yellow-alpha-30);
  margin: 0.1rem 0.5rem 0.25rem 0rem !important;
}
</style>
