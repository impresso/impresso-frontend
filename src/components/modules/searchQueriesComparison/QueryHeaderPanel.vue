<template>
  <div class="query-header-panel">
    <div
      class="inner"
      :class="{
        left,
        right: !left && !containsComparison,
        middle: containsComparison
      }"
    >
      <div class="p-2 container">
        <div v-if="comparable.type !== 'intersection'">
          <ul class="nav nav-pills" :class="`justify-content-${alignment}`">
            <!-- A -->
            <li v-if="left" class="nav-item">
              <div class="nav-link no-hover">
                <div class="side left">A</div>
              </div>
            </li>
            <li class="nav-item">
              <div class="nav-link active">
                <span v-if="comparable.type === 'query'">{{
                  $t('tabs.query.active', { count: $n(total ?? 0) }, total ?? 0)
                }}</span>
                <span v-else>{{ $t('tabs.query.pick') }}</span>
              </div>
            </li>
            <!-- B -->
            <li v-if="!left" class="nav-item">
              <div class="nav-link no-hover">
                <div class="side right">B</div>
              </div>
            </li>
          </ul>

          <div class="tab-content mt-3">
            <div class="px-1 pb-2">
              <SearchPills
                :includedFilterTypes="supportedFilterTypes"
                :filters="filters"
                @changed="handleFiltersChanged"
              />
              <InfoIgnoredFilters
                :ignored-filter-types="comparable.ignoredFilterTypes ?? []"
                show-inline
              />
              <Autocomplete
                :filters="queryFilters"
                @submit="onSuggestion"
                @open-explorer="refineFiltersButtonRef?.openExplorer($event)"
              >
                <template #extra-actions>
                  <RefineFiltersButton
                    ref="refineFiltersButtonRef"
                    :comparison-side="left ? 'A' : 'B'"
                    :result-types="supportedFilterTypes"
                    :filters="queryFilters"
                    @filters-changed="handleFiltersChanged"
                  />
                </template>
              </Autocomplete>
              <BFormCheckbox v-model="isFront" class="mt-2" switch data-testid="is-frontpage-toggle">
                {{ $t('label.isFront') }}
              </BFormCheckbox>
            </div>
          </div>
        </div>

        <!-- intersection -->
        <div class="row justify-content-between" v-if="containsComparison">
          <div class="col-auto w-100">
            <div>
              <ul class="nav nav-pills justify-content-center">
                <li v-for="(option, i) in modeOptions" :key="i" class="nav-item">
                  <a
                    class="nav-link"
                    :class="{ active: option === mode }"
                    @click="emit('mode-changed', option)"
                  >
                    <div v-html="$t(`comparison.labels.${option}`)"></div>
                  </a>
                </li>
              </ul>

              <div class="tab-content mt-3">
                <section class="px-1 text-center">
                  <h3 class="d-flex align-items-end justify-content-center gap-1">
                    <span
                      class="textbox-fancy"
                      v-if="hasTotal"
                      v-html="
                        $t(`comparison.titles.${comparable.type}`, {
                          n: $n(total ?? 0)
                        }, total)
                      "
                    ></span>
                    <span v-else>{{ $t(`comparison.titles.${mode}`) }}</span>
                    <InfoButton :name="helpId" :offset-options="helpOffset" teleport>
                      <template #trigger>
                        <span class="icon-link dripicons-information" aria-hidden="true"></span>
                        <span class="sr-only">{{ $t(showsIntersectionCount ? 'intersectionHelp' : 'overviewHelp') }}</span>
                      </template>
                    </InfoButton>
                  </h3>
                  <div
                    v-if="mode === 'inspect'"
                    v-html="$t(`comparison.descriptions.${comparable.type}.inspect`)"
                  />
                  <div
                    v-else-if="mode === 'compare'"
                    v-html="$t(`comparison.descriptions.${comparable.type}.compare`)"
                  />
                </section>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="search-button-wrapper">
        <router-link
          class="btn btn-outline-primary btn-sm"
          :to="searchPageLink"
        >
          {{ $t('actions.searchMore') }}
          {{
            $t('numbers.resultsParenthesis', {
              n: $n(total ?? 0)
            }, total ?? 0)
          }}
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, type RouteLocationRaw } from 'vue-router'
import SearchPills from '@/components/SearchPills.vue'
import InfoButton, { type InfoButtonProps } from '@/components/base/InfoButton.vue'
import Autocomplete from '@/components/Autocomplete.vue'
import RefineFiltersButton from '@/components/RefineFiltersButton.vue'
import InfoIgnoredFilters from '@/components/base/InfoIgnoredFilters.vue'
import { ComparableTypes, comparableToQuery, type Comparable } from '@/logic/queryComparison'
import { serializeFilters, SupportedFiltersByContext } from '@/logic/filters'
import type { FacetType, Filter } from '@/models'
import FilterFactory from '@/models/FilterFactory'

const props = withDefaults(
  defineProps<{
    comparable: Comparable
    title?: string
    left?: boolean
    mode?: string
    total?: number
    collections?: { name: string; id: string }[]
    comparisonOptions?: string[]
    modeOptions?: string[]
  }>(),
  {
    left: false,
    collections: () => [],
    comparisonOptions: () => ['intersection', 'diffA', 'diffB'],
    modeOptions: () => ['inspect', 'compare']
  }
)

const emit = defineEmits<{
  (e: 'mode-changed', mode: string): void
  (e: 'comparable-changed', comparable: Comparable): void
}>()

const route = useRoute()
const refineFiltersButtonRef = ref<{
  openExplorer(options?: { initialQ?: string; initialType?: FacetType }): void
} | null>(null)
// SearchPills shows the front page filter in a pill of its own.
const supportedFilterTypes: string[] = SupportedFiltersByContext.search.filter(
  type => type !== 'isFront'
)
const alignment = computed(() => (props.left ? 'start' : 'end'))
const containsComparison = computed(() => props.comparisonOptions.includes(props.comparable.type))
const hasTotal = computed(() => props.total != null && !Number.isNaN(props.total))
const showsIntersectionCount = computed(
  () => props.comparable.type === ComparableTypes.Intersection && hasTotal.value
)
const helpId = computed(() =>
  showsIntersectionCount.value ? 'what-is-the-intersection-in-inspect-and-compare' : 'what-compare-and-inspect'
)
// Keep the panel inside the viewport when the count ends near the right edge.
const helpOffset: InfoButtonProps['offsetOptions'] = ({ rects, placement, x }) => {
  if (placement === 'left' || placement === 'right') return 4
  const rightEdge = document.documentElement.clientWidth - rects.floating.width - 12
  return { mainAxis: 4, crossAxis: Math.max(4, Math.min(x, rightEdge)) - x }
}
const queryFilters = computed(() => props.comparable.query?.filters ?? [])
const filters = computed(() =>
  queryFilters.value.filter(filter => filter.type !== 'hasTextContents')
)

const searchPageLink = computed<RouteLocationRaw>(() => {
  const searchQuery = comparableToQuery(props.comparable)
  if (searchQuery == null) return { query: undefined }
  return {
    name: 'search',
    query: { ...route.query, sq: serializeFilters(searchQuery.filters) }
  }
})

const handleFiltersChanged = (filters: Filter[]) => {
  emit('comparable-changed', {
    ...props.comparable,
    query: { filters },
    type: ComparableTypes.Query,
    id: undefined
  })
}

const isFront = computed({
  get: () => queryFilters.value.some(({ type }) => type === 'isFront'),
  set: (value: boolean) =>
    handleFiltersChanged(
      queryFilters.value
        .filter(({ type }) => type !== 'isFront')
        .concat(value ? [FilterFactory.create({ type: 'isFront' })] : [])
    )
})

const onSuggestion = (filter: Filter | Filter[]) => {
  handleFiltersChanged(queryFilters.value.concat(filter))
}
</script>

<style lang="scss">
@use '@/assets/legacy/bootstrap-impresso-theme-variables.scss' as *;
@use '@/styles/variables.sass' as *;
// multiply A + B
// $inspect-compare-middle-panel-color: #fdafdb;// dodge A B

.query-header-panel {
  position: relative;
  width: 100%;
  height: 100%;
  margin-bottom: 2rem;
  .type {
    .small-caps {
      height: 17px;
      vertical-align: top;
    }
  }
  .inner {
    position: relative;
    margin-bottom: 2rem;
    height: 100%;
  }
  & > .left {
    border-bottom: 1px solid $inspect-compare-left-panel-color;
    ul.nav.nav-pills {
      border-bottom-color: $inspect-compare-left-panel-color;
      .nav-item .nav-link.active {
        color: $inspect-compare-left-panel-color;
        border-top-color: $inspect-compare-left-panel-color;
        border-left-color: $inspect-compare-left-panel-color;
        border-right-color: $inspect-compare-left-panel-color;
      }
      .nav-item:hover .nav-link.no-hover {
        box-shadow: none;
      }
    }
    .viz-bar {
      background-color: $inspect-compare-left-panel-color;
    }
  }

  & > .right {
    border-bottom: 1px solid $inspect-compare-right-panel-color;
    ul.nav.nav-pills {
      border-bottom-color: $inspect-compare-right-panel-color;
      .nav-item .nav-link.active {
        color: $inspect-compare-right-panel-color;
        border-top-color: $inspect-compare-right-panel-color;
        border-left-color: $inspect-compare-right-panel-color;
        border-right-color: $inspect-compare-right-panel-color;
      }
      .nav-item:hover .nav-link.no-hover {
        box-shadow: none;
      }
    }
  }

  & > .middle {
    border: 1px solid $inspect-compare-middle-panel-color;
    border-top: 0px;
    border-bottom-width: 2px;
    ul.nav.nav-pills {
      border-bottom-color: $inspect-compare-middle-panel-color;
      .nav-item .nav-link.active {
        color: $inspect-compare-middle-panel-color;
        border-top-color: $inspect-compare-middle-panel-color;
        border-left-color: $inspect-compare-middle-panel-color;
        border-right-color: $inspect-compare-middle-panel-color;
      }
    }
  }

  span.number {
    font-weight: bold;
  }

  div.side {
    text-transform: lowercase;
    font-variant: small-caps;
    width: 1.25em;
    height: 1.25em;
    line-height: 1em;
    text-align: center;
    border-radius: 1.25em;
    border: 1px solid;
    display: inline-block;

    &.left {
      color: $inspect-compare-left-panel-color;
    }

    &.right {
      color: $inspect-compare-right-panel-color;
    }
  }
  div.search-button-wrapper {
    position: absolute;
    bottom: 0.5rem;
    text-align: center;
    width: 100%;
  }
}
</style>

<i18n lang="json">
{
  "en": {
    "intersectionHelp": "About results in common",
    "overviewHelp": "About Inspect & Compare",
    "comparison": {
      "labels": {
        "intersection": "inspect <div class='side left'>A</div> &amp; <div class='side right'>B</div>",
        "diffA": "<div class='side left'>A</div> not in <div class='side right'>B</div>",
        "diffB": "<div class='side right'>B</div> not in <div class='side left'>A</div>",
        "inspect": "inspect <div class='side left'>A</div> + <div class='side right'>B</div>",
        "compare": "compare <div class='side left'>A</div> &amp; <div class='side right'>B</div>"
      },
      "titles": {
        "intersection": "no results in common | Only 1 result in common | <span class='number'>{n}</span> results in common",
        "inspect": "Inspect search queries",
        "compare": "Compare search queries"
      },
      "descriptions": {
        "intersection": {
          "inspect": "Lists of newspapers, named entities and topics for results for <div class='side left'>A</div>, <div class='side right'>B</div> and in both <div class='side left'>A</div> and <div class='side right'>B</div>",
          "compare": "Distribution of newspapers, named entities and topics for articles which appear both in <div class='side left'>A</div> and <div class='side right'>B</div>."
        }
      }
    },
    "tabs": {
      "collection": {
        "active": "collection *",
        "pick": "collection"
      },
      "query": {
        "active": "query *",
        "pick": "query"
      }
    }
  }
}
</i18n>
