<template>
  <span
    v-if="filter.type !== 'embedding'"
    v-html="$t(contextTranslationKey, contextTranslationOptions)"
  />
  <template v-if="contentItemId">
    {{ ' '
    }}<RouterLink
      :to="{ name: Routes.contentItem.name, params: { content_item_id: contentItemId } }"
      class="text-decoration-underline"
      data-testid="content-item-id-link"
      >{{ contentItemId }}</RouterLink
    >
  </template>
  <template v-else-if="embeddingLabel">{{ ' ' }}{{ embeddingLabel }}</template>
  <template v-if="filter.type !== 'embedding' && visibleItems.length"
    >{{ ' ' }}
    <template v-for="(item, index) in visibleItems" :key="item.id ?? index">
      <RouterLink
        v-if="filter.type === 'issue'"
        :to="{ name: Routes.issuePage.children.viewer.name, params: { issue_id: item.id } }"
      >
        {{ item.name ?? item.label ?? item.id }}
      </RouterLink>
      <span v-else-if="filter.type === 'year'">{{ item.id }}</span>
      <span v-else-if="filter.type === 'month'">{{ $t(`buckets.month.${item.id}`) }}</span>
      <span
        v-else-if="filter.type === 'daterange' && isEntityWithDateRange(item)"
        v-html="
          $t('dates.fromTo', {
            from: $d(toDate(item.start), 'short'),
            to: $d(toDate(item.end), 'short')
          })
        "
      />
      <RouterLink
        class="collection"
        v-else-if="filter.type === 'collection'"
        :to="`/collections/${item.id}`"
      >
        {{ item.name }}
      </RouterLink>
      <ItemSelector
        v-else-if="hasId(item)"
        hideIcon
        :id="
          String(item.id) // @warning: permissionExplore and permissionGetTranscript are special cases as the ID in solr is different from the ID in the db, ID change is implemented in ItemSelector
        "
        :item="item"
        :type="filter.type"
        class="position-relative"
      >
        <span
          v-if="showType && filter.type !== 'string'"
          class="position-absolute sans very-small-caps text-muted"
          :style="{ top: '-4px', fontSize: '7px' }"
          >{{ filter.type }}</span
        >
        <span v-if="filter.type === 'string'" :class="['highlight', `precision-${item.precision}`]">
          {{ item.id }}
        </span>
        <span
          class="small-caps"
          v-else-if="
            ['type', 'language', 'country', 'copyright', 'sourceType', 'sourceMedium'].includes(
              filter.type
            )
          "
          >{{ $t(`buckets.${filter.type}.${item.id}`) }}</span
        >
        <span
          class="small-caps"
          v-else-if="['imageContentType', 'imageVisualContent'].includes(filter.type)"
          ><ImageTypeLabel :label="item.label ?? String(item.id)"
        /></span>
        <template v-else-if="filter.type === 'topic'">
          <span class="small-caps" v-if="item.label">{{ item.label }}</span>
          <span class="small-caps" v-else-if="Array.isArray(item.excerpt) && item.excerpt.length">
            {{ item.excerpt.map(d => d.w).join(' · ') }}
          </span>
          <span v-else>{{ item.id }}</span>
        </template>
        <span v-else-if="filter.type === 'partner'">{{ getDataProviderLabel(item) }}</span>
        <span
          v-else-if="
            ['permissionExplore', 'permissionGetTranscript', 'permissionGetImage'].includes(
              filter.type
            )
          "
          >{{ item.title }}</span
        >
        <span v-else>{{ item.name ?? item.id }}</span>
      </ItemSelector>
      <span v-else>{{ item.name ?? item.label ?? item.id }}</span>

      <template v-if="index < visibleItems.length - 1">
        <span class="separator small-caps m-1"
          >{{ ' ' }}{{ $t(operatorTranslationKey) }}{{ ' ' }}</span
        >
      </template>
    </template>
    <span v-if="hiddenCount > 0" class="small-caps text-muted">
      {{ ' ' }}{{ $t('more', { count: hiddenCount }) }}
    </span>
  </template>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ImageTypeLabel from '@/components/ImageTypeLabel.vue'
import ItemSelector from '../ItemSelector.vue'
import type { Entity, FilterWithItems } from '@/models'
import { isEntityWithDateRange } from '@/models/typeGuards'
import { RouterLink } from 'vue-router'
import { Routes } from '@/router/routes'
import { getDataProviderLabel } from '@/services/local/dataProviders'
import { NumericRangeFacets } from '@/logic/facets'
import { toMonths } from '@/logic/months'
import { includes } from '@/util/fn.js'

type FilterLabelItem = Entity & {
  name?: string
  title?: string
  label?: string
  excerpt?: { w: string }[]
  start?: string | number | Date
  end?: string | number | Date
  precision?: string
  y?: number
}

const isFilterItem = (value: unknown): value is FilterLabelItem =>
  value != null && typeof value === 'object'

const hasId = (item: FilterLabelItem) => item.id != null && String(item.id) !== 'undefined'
const toDate = (value?: string | number | Date) => new Date(value ?? 0)

export interface FilterAsLabelProps {
  filter: FilterWithItems<FilterLabelItem>
  showType?: boolean
  limitNumberOfFilterItems?: number
}

const props = withDefaults(defineProps<FilterAsLabelProps>(), {
  limitNumberOfFilterItems: 5
})

const contentItemLabelPrefix = 'content-item/'
const contentItemId = computed(() => {
  const label = props.filter.label
  if (props.filter.type !== 'embedding' || !label?.startsWith(contentItemLabelPrefix)) return null
  return label.slice(contentItemLabelPrefix.length)
})
const embeddingLabel = computed(() => {
  const label = props.filter.label
  if (props.filter.type !== 'embedding' || !label || label.startsWith(contentItemLabelPrefix))
    return null
  return label
})

const contextTranslationKey = computed(
  () => `${props.filter.context ?? 'include'}.${props.filter.type}`
)

const contextTranslationOptions = computed(() => {
  const options: { [key: string]: any } = {}
  if (includes(NumericRangeFacets, props.filter.type)) {
    options.min = props.filter.q[0]
    options.max = props.filter.q[1]
  }
  return options
})

const operatorTranslationKey = computed(() => `op.${(props.filter.op ?? 'OR').toLowerCase()}`)

const filterItems = computed<FilterLabelItem[]>(() => {
  if (props.filter.type === 'month') return toMonths(props.filter.q).map(id => ({ id, label: id }))
  const itemsFromFilter = Array.isArray(props.filter?.items)
    ? props.filter.items.filter(isFilterItem)
    : []
  if (itemsFromFilter.length > 0) return itemsFromFilter
  if (Array.isArray(props.filter.q)) {
    return props.filter.q
      .filter(value => value != null && value !== '')
      .map(q => ({ id: String(q), label: String(q), name: String(q) }))
  }
  return []
})

const visibleItems = computed(() => filterItems.value.slice(0, props.limitNumberOfFilterItems))
const hiddenCount = computed(() => filterItems.value.length - visibleItems.value.length)
</script>
<i18n lang="json">
{
  "en": {
    "include": {
      "sourceType": "in",
      "sourceMedium": "medium is",
      "contentLength": "textual content <span class='number'>{min}</span> to <span class='number'>{max}</span> tokens long",
      "ocrQuality": "with OCR quality between <span class='number'>{min}</span> and <span class='number'>{max}</span>",
      "copyright": "©",
      "topic": "tagged with topic",
      "isFront": "appearing on the <em>front page</em>",
      "pub": {
        "newspaper": "published in",
        "textReuseCluster": "appearing in clusters"
      },
      "pubof": {
        "newspaper": "in",
        "textReuseCluster": "clustered in"
      },
      "nag": "released by",
      "newspaper": "published in",
      "mention": "mentioning",
      "mediaSource": "published in",
      "partner": "from",
      "person": "mentioning",
      "location": "mentioning",
      "organisation": "mentioning",
      "newsagency": "mentioning",
      "string": "containing",
      "title": "where title includes",
      "daterange": "published",
      "year": "published in",
      "month": "published in the month of",
      "collection": "saved in",
      "language": "written in",
      "country": "printed in",
      "issue": "in issue",
      "type": "- tagged as",
      "page": "on page <span class='number'>{page}</span>",
      "textReuseCluster": "showing up in clusters",
      "textReuseClusterSize": "in clusters of size <span class='number'>{min}</span> to <span class='number'>{max}</span>",
      "textReuseClusterLexicalOverlap": "where lexical overlap spans from <span class='number'>{min}%</span> to <span class='number'>{max}%</span>",
      "textReuseClusterDayDelta": "where time spans <span class='number'>{min}</span> to <span class='number'>{max}</span> days",
      "permissionExplore": "with explore access:",
      "permissionGetTranscript": "with transcript access:",
      "permissionGetImage": "with facsimile access:",
      "imageContentType": "with content type:",
      "imageVisualContent": "being:"
    },
    "exclude": {
      "sourceMedium": "not",
      "sourceType": "not in",
      "contentLength": "textual content not <span class='number'>{min}</span> to <span class='number'>{max}</span> tokens long",
      "ocrQuality": "with OCR quality not between <span class='number'>{min}</span> and <span class='number'>{max}</span>",
      "isFront": "not appearing on the <em>front page</em>",
      "copyright": "not available as",
      "topic": "not tagged with topic",
      "pub": {
        "newspaper": "not published in",
        "textReuseCluster": "not in clusters"
      },
      "pubof": {
        "newspaper": "not published in"
      },
      "nag": "not released by",
      "newspaper": "not published in",
      "mediaSource": "not published in",
      "mention": "not mentioning",
      "partner": "not from",
      "person": "not mentioning",
      "location": "not mentioning",
      "organisation": "not mentioning",
      "newsagency": "not mentioning",
      "string": "not containing",
      "title": "where title does not include",
      "daterange": "not published",
      "year": "not published in",
      "month": "not published in the month of",
      "collection": "not saved in",
      "language": "not written in",
      "country": "not printed in",
      "issue": "not in issue",
      "type": "- not tagged as",
      "page": "not on page <span class='number'>{page}</span>",
      "textReuseCluster": "not in clusters",
      "textReuseClusterSize": "not in clusters of size <span class='number'>{min}</span> to <span class='number'>{max}</span>",
      "textReuseClusterLexicalOverlap": "where lexical overlap does not span from <span class='number'>{min}</span> to <span class='number'>{max}</span>",
      "textReuseClusterDayDelta": "where time does not span <span class='number'>{min}</span> to <span class='number'>{max}</span> days",
      "permissionExplore": "without WebApp access:",
      "permissionGetTranscript": "without transcript access:",
      "permissionGetImage": "without facsimile access:",
      "imageContentType": "without content type:",
      "imageVisualContent": "not being:"
    }
  }
}
</i18n>
<style scoped>
a.collection {
  --impresso-text-decoration-color: currentColor;
  font-family: var(--bs-font-sans-serif);

  background-color: var(--impresso-color-pastel-blue-alpha-50);

  padding: 2px 7px 4px;
  border-radius: 3px;
  white-space: nowrap;
}
</style>
