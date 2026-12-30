<template>
  <div
    class="SourcesOverviewDateValueItem position-absolute"
    :class="{ highlighted }"
    @click="onClick"
  >
    <div
      class="position-absolute right-0 text-right pr-2 d-flex flex-row align-items-center gap-2 text-no-wrap"
      :style="{
        height: height + 'px'
      }"
    >
      <div
        class="label font-weight-bold small position-relative line-height-1"
        :style="{ maxWidth: maxLabelWidth + 'px' }"
        :title="label"
      >
        {{ label }}
        <div class="font-weigh-normal very-small-caps">
          {{ $t(`buckets.sourceType.${dataValue.item?.type}`) }}
        </div>
      </div>
      <div class="d-flex flex-column align-items-end very-small line-height-1">
        <div v-if="counter" class="counter rounded-sm px-2 text-muted">{{ counter }}</div>
        <div :class="dataValue.dateRange ? 'date-range' : 'date'">
          {{ $d(dataValue.dateRange ? dataValue.dateRange[0] : dataValue.date, 'month') }}
        </div>
      </div>
    </div>
    <div
      class="position-absolute left-0"
      :style="{
        width: width + 'px',
        height: barHeight + 'px',
        top: height / 2 - barHeight / 2 + 'px',
        backgroundColor: 'var(--clr-grey-500)'
      }"
    />
    <div
      class="bar position-absolute left-0 top-0"
      :style="{
        width: width + 'px',
        height: height + 'px',
        backgroundColor: 'var(--clr-grey-100-rgba-10)'
      }"
    >
      <div
        v-for="nestedValue in nestedDataValues"
        :key="nestedValue.id"
        class="nested-value"
        :style="{
          position: 'absolute',
          left: xScale(nestedValue.date) + 'px',
          top: height / 2 - yScale(nestedValue.value) / 2 + 'px',
          width: xScale(nestedValue.dateRange[1]) - xScale(nestedValue.dateRange[0]) + 'px',
          height: yScale(nestedValue.value) + 'px',
          backgroundColor: colorScale(nestedValue.value)
        }"
      ></div>
    </div>

    <div
      class="position-absolute d-flex align-items-center justify-content-end pl-2 text-no-wrap very-small"
      :style="{
        left: width + 'px',
        height: height + 'px',
        top: 0
      }"
    >
      {{ $d(dataValue.dateRange[1], 'month') }}
    </div>
  </div>
</template>
<script lang="ts" setup>
import {
  interpolateGnBu,
  interpolateYlGn,
  max,
  min,
  scalePow,
  scaleSequential,
  scaleTime
} from 'd3'
import { computed } from 'vue'

export interface DataValue<T = any> {
  id: string
  date: Date
  startDate?: Date
  endDate?: Date
  dateRange: [Date, Date]
  value: number
  label?: string
  item?: T
  // nested data values for drilldown
  dataValues?: DataValue<T>[]
}

export interface SourcesOverviewDateValueItemProps {
  dataValue: DataValue<any>
  /* frame the bar, for example while its tooltip is shown */
  highlighted?: boolean
  /* maximum width of the title in pixels, longer titles are shortened */
  maxLabelWidth?: number
  /* position in the list, shown above the start date */
  counter?: string
  width?: number
  height?: number
  barHeight?: number
  minBarHeight?: number
  exponent?: number
  normalizeLocally?: boolean
  minValue?: number
  maxValue?: number
  backgroundColor?: string
  colorScaleFn?: (value: number) => string
}

const props = withDefaults(defineProps<SourcesOverviewDateValueItemProps>(), {
  highlighted: false,
  maxLabelWidth: 200,
  counter: undefined,
  width: 100,
  height: 30,
  barHeight: 1,
  minBarHeight: 4,
  exponent: 1,
  normalizeLocally: false,
  backgroundColor: 'purple',
  colorScaleFn: (value: number) => interpolateGnBu(0.5 + value * 0.5)
})

const emit = defineEmits<{
  (e: 'itemClick', payload: { event: MouseEvent; dataValue: DataValue<any> }): void
}>()

const nestedDataValues = computed(() => {
  return props.dataValue.dataValues || []
})

const maxValue = computed(() => {
  return props.normalizeLocally
    ? (max(nestedDataValues.value, d => d.value) as number)
    : !isNaN(props.maxValue)
      ? props.maxValue
      : props.dataValue.value
})
const minValue = computed(() => {
  return props.normalizeLocally
    ? (min(nestedDataValues.value, d => d.value) as number)
    : !isNaN(props.minValue)
      ? props.minValue
      : 0
})

const xScale = computed(() => {
  return scaleTime()
    .domain([props.dataValue.dateRange[0], props.dataValue.dateRange[1]])
    .range([0, props.width])
    .clamp(true)
})

const colorScale = computed(() => {
  return scaleSequential(props.colorScaleFn).domain([0, props.maxValue])
})

const yScale = computed(() => {
  return scalePow()
    .exponent(props.exponent)
    .domain([minValue.value, maxValue.value])
    .range([props.minBarHeight, props.height])
    .clamp(true)
})

const label = computed(() => {
  return props.dataValue.item?.name || props.dataValue.label || props.dataValue.id
})
const onClick = (event: MouseEvent) => {
  event.stopPropagation()
  emit('itemClick', { event, dataValue: props.dataValue })
}
</script>
<style>
.SourcesOverviewDateValueItem {
  cursor: pointer;
}
.SourcesOverviewDateValueItem.highlighted .bar,
.SourcesOverviewDateValueItem:hover .bar {
  outline: 1px solid var(--impresso-color-black);
}
.SourcesOverviewDateValueItem .label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.SourcesOverviewDateValueItem .counter {
  margin-bottom: 2px;
  padding-block: 1px;
  background-color: var(--clr-grey-100-rgba-10);
}
</style>
