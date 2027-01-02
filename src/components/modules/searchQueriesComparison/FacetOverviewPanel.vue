<template>
  <div class="facet-overview-panel">
    <!-- timeline type -->
    <div v-if="type === 'timeline'">
      <div class="d-flex mb-3 ml-0 justify-content-between">
        <div class="col p-0 mr-auto">
          <div class="tb-title m-0 mt-2 label small-caps font-weight-bold">
            {{ $t(`label.${facet}.optionsTitle`) }}
          </div>
          <span class="small">
            {{ $t(`label.${facet}.optionsDescription`) }}
          </span>
        </div>
        <div class="col p-0 align-self-end">
          <li v-if="maxValues.length > 0" class="form-inline display-style">
            <form class="form-inline">
              <radio-group
                :modelValue="displayStyle"
                @update:modelValue="displayStyle = $event"
                :options="displayStyleOptions"
                type="button"
              />
              <info-button name="relative-vs-absolute-year-graph" class="ml-2" />
            </form>
          </li>
        </div>
      </div>
      <div class="row mb-3">
        <timeline
          :contrast="false"
          :values="timelineValues"
          :percentage="displayStyle === 'percent'"
          :percentage-translation-fn="formatPercent"
          @highlight="onHighlight"
          @highlight-off="onHighlightOff"
          :highlight="timelineHighlightValue"
          :highlight-enabled-state="timelineHighlightEnabled"
          :brushable="false"
        >
          <template v-slot="tooltipScope">
            <div v-if="tooltipScope.tooltip.item">
              {{ $d(tooltipScope.tooltip.item.t ?? 0, 'year', 'en') }} &middot;
              <div
                v-if="tooltipScope.tooltip.item.w != null"
                v-html="
                  $t(
                    displayStyle == 'percent' ? 'numbers.resultsPercent' : 'numbers.results',
                    {
                      n:
                        displayStyle == 'percent'
                          ? $n((tooltipScope.tooltip.item.p ?? 0) * 100, {
                              maximumSignificantDigits: 3
                            })
                          : $n(tooltipScope.tooltip.item.w)
                    },
                    tooltipScope.tooltip.item.w
                  )
                "
              />
            </div>
          </template>
        </timeline>
      </div>
    </div>

    <!-- bar type -->
    <div v-if="type === 'bars'">
      <stacked-bars-panel
        :hover-id="hoverId"
        class="row"
        :label="$t(`label.${facet}.title`, 1)"
        :buckets="values"
        :facet-type="facet"
        :default-click-action-disabled="true"
        @hovered="onHoverBar"
        @barItemClick="param => $emit('facetItemClick', param)"
      />
    </div>

    <b-button
      v-if="type === 'bars' && numberOfAvailableBucketsToLoad > 0"
      size="sm"
      variant="outline-secondary"
      class="mt-2 mr-1"
      @click="handleLoadMore"
    >
      <span v-if="isLoading" v-html="$t('actions.loading')" />
      <span v-else>
        {{ $t('actions.more') }}
        <span
          v-html="
            $t(
              'numbers.moreOptions',
              {
                n: $n(numberOfAvailableBucketsToLoad)
              },
              numberOfAvailableBucketsToLoad
            )
          "
        />
      </span>
    </b-button>

    <hr />
  </div>
</template>

<script lang="ts">
import InfoButton from '@/components/base/InfoButton.vue'
import RadioGroup from '@/components/layout/RadioGroup.vue'
import Timeline from '@/components/modules/Timeline.vue'
import StackedBarsPanel from '@/components/modules/vis/StackedBarsPanel.vue'
import { Bucket, FacetType } from '@/models'
import { isBucket } from '@/models/typeGuards'
import { PropType } from 'vue'

type DisplayStyle = 'percent' | 'sum'
const DisplayStyles: DisplayStyle[] = ['percent', 'sum']

export interface TimelineValue {
  /** Number of results in the year. */
  w: number
  /** Their share of all content items of the year, from 0 to 1. */
  p: number
  t: number
}

const timelineValuesSorter = (a: TimelineValue, b: TimelineValue) => a.t - b.t

function bucketsToTimelineValues(buckets: Bucket[], maxBuckets?: Bucket[]): TimelineValue[] {
  if (!buckets.length) return []

  const maxBucketsLookup = maxBuckets
    ? maxBuckets.reduce(
        (acc, bucket) => {
          acc[bucket.value] = bucket.count
          return acc
        },
        {} as { [key: string]: number }
      )
    : null

  const timelineValues = buckets
    .map(({ value, count }) => {
      const maxValue = maxBucketsLookup?.[value]
      return {
        t: typeof value === 'string' ? parseInt(value, 10) : value,
        w: count,
        p: maxValue != undefined ? count / maxValue : 1
      }
    })
    .sort(timelineValuesSorter)

  return timelineValues
}

function fillEmptyYearsWithZeros(
  timelineValues: TimelineValue[],
  timelineRange?: [number, number]
) {
  if (!timelineRange) return timelineValues
  const [rangeMin, rangeMax] = timelineRange
  const presentYears = timelineValues.map(({ t }) => t)

  const rangeSize = rangeMax - rangeMin
  if (isNaN(rangeSize)) return timelineValues

  const range = [...Array(rangeSize).keys()].map(i => rangeMin + i)

  return range
    .reduce((values, year) => {
      if (presentYears.indexOf(year) === -1) {
        values.push({ t: year, w: 0, p: 0 })
      }
      return values
    }, timelineValues)
    .sort(timelineValuesSorter)
}

export interface IData {
  displayStyle: DisplayStyle
}

export default {
  data: (): IData => ({
    displayStyle: 'sum'
  }),
  props: {
    hoverId: {
      type: String
    },
    facet: {
      type: String as PropType<FacetType>
    }, // any of the common facet types: newspaper, language, etc.
    type: {
      type: String as PropType<'timeline' | 'bars'>, // type of the visualisation component
      validator: (t: string) => ['timeline', 'bars'].includes(t)
    },
    values: {
      type: Array as PropType<Bucket[]>,
      default: () => [],
      validator: (v: any[]) => v.map(isBucket).reduce((acc, v) => acc && v, true)
    },
    maxValues: {
      type: Array as PropType<Bucket[] | undefined>,
      default: () => [],
      validator: (v: any[]) => v.map(isBucket).reduce((acc, v) => acc && v, true)
    },
    timelineHighlightValue: {
      type: Object as PropType<{ w: number; t: number }>
    }, // a `{ w, t }` object (see Timeline.js)
    timelineHighlightEnabled: {
      type: Boolean
    },
    timelineDomain: {
      type: Array as PropType<number[]>,
      validator: (v: any[]) => v.length === 0 || v.length === 2
    },
    isLoading: {
      type: Boolean
    },
    numBuckets: {
      type: Number
    }
  },
  components: {
    StackedBarsPanel,
    Timeline,
    InfoButton,
    RadioGroup
  },
  computed: {
    title(): string {
      return this.$t(`label.${this.facet}.title`, this.values.length || 1)
    },
    timelineValues(): TimelineValue[] {
      const values = bucketsToTimelineValues(this.values, this.maxValues)
      return fillEmptyYearsWithZeros(values, this.timelineDomainRange)
    },
    timelineDomainRange(): [number, number] | undefined {
      if (this.timelineDomain.length === 2) {
        return this.timelineDomain as [number, number]
      }
      const keys = this.values
        .map(({ value }) => (typeof value === 'string' ? parseFloat(value) : value))
        .sort()
      return keys.length > 0 ? [keys[0], keys[keys.length - 1]] : undefined
    },
    numberOfAvailableBucketsToLoad(): number {
      return this.numBuckets - this.values.length
    },
    displayStyleOptions(): { text: string; value: DisplayStyle }[] {
      return DisplayStyles.map(value => ({
        text: this.$t(`label.display.${value}`),
        value
      }))
    }
  },
  methods: {
    formatPercent(share: number): string {
      return this.$n(share, { style: 'percent', maximumSignificantDigits: 3 })
    },
    onHighlight(data: any) {
      this.$emit('timeline-highlight', { facetId: this.facet, data })
    },
    onHighlightOff() {
      this.$emit('timeline-highlight-off', { facetId: this.facet })
    },
    onHoverBar(val: any) {
      this.$emit('hovered', String(val))
    },
    handleLoadMore() {
      this.$emit('load-more-items')
    }
  }
}
</script>

<style lang="scss">
@use '@/assets/legacy/bootstrap-impresso-theme-variables.scss' as *;
@use '@/styles/variables.sass' as *;

.facet-overview-panel {
  &.left {
    .viz-bar {
      background-color: $inspect-compare-left-panel-color;
    }
    .d3-timeline g.context path.curve {
      stroke: $inspect-compare-left-panel-color;
    }
  }
  &.right {
    .viz-bar {
      background-color: $inspect-compare-right-panel-color;
    }
    .d3-timeline g.context path.curve {
      stroke: $inspect-compare-right-panel-color;
    }
  }
  &.middle {
    .viz-bar {
      background-color: $inspect-compare-middle-panel-color;
    }
    .d3-timeline g.context path.curve {
      stroke: $inspect-compare-middle-panel-color;
    }
  }

  .display-style {
    float: right;
  }
}
</style>

<i18n lang="json">
{
  "en": {
    "label": {
      "display": {
        "sum": "sum",
        "percent": "%"
      }
    }
  }
}
</i18n>
