<template>
  <div class="SourcesOverviewTimeline position-relative">
    <slot v-if="hasDataValues" name="tooltip">
      <Tooltip :tooltip="tooltip" :style="{ zIndex: 10 }">
        <div v-if="tooltip.dataValue">
          <h4 class="text-white font-weight-bold font-size-inherit mb-0">
            {{ tooltip.dataValue.label }}
          </h4>
          <div class="small-caps my-1" v-if="tooltip.dataValue.item">
            {{
              getMediaTypeKeys(tooltip.dataValue.item)
                .map(key => $t(key))
                .join(' · ')
            }}
          </div>
          <div v-if="tooltip.currentDate">
            <div class="mb-2">
              {{ $d(tooltip.currentDate, 'year') }} &mdash;

              <span
                v-if="tooltip.exactDataValue?.value > 0"
                v-html="
                  $t(
                    'numbers.contentItems',
                    {
                      n: $n(tooltip.exactDataValue?.value || 0)
                    },
                    tooltip.exactDataValue?.value || 0
                  )
                "
              />
              <span v-else class="SourcesOverviewTimeline__empty">
                <span class="number">0</span> content items
              </span>
              &nbsp;
              <span
                v-if="tooltip.exactDataValue?.dateRange"
                v-html="
                  $t('dates.fromTo', {
                    from: $d(tooltip.exactDataValue.dateRange[0], 'short'),
                    to: $d(tooltip.exactDataValue.dateRange[1], 'short')
                  })
                "
              ></span>
            </div>
            <div class="small" v-if="tooltip.dataValue.dateRange">
              <span
                v-html="
                  $t(
                    'numbers.contentItems',
                    {
                      n: $n(tooltip.dataValue?.value || 0)
                    },
                    tooltip.dataValue?.value || 0
                  )
                "
              ></span
              >&nbsp;<span
                v-html="
                  $t('dates.fromTo', {
                    from: $d(tooltip.dataValue.dateRange[0], 'short'),
                    to: $d(tooltip.dataValue.dateRange[1], 'short')
                  })
                "
              ></span>
            </div>
          </div>
        </div>
      </Tooltip>
    </slot>
    <div
      v-if="hasDataValues"
      class="SourcesOverviewTimeline__pointer"
      :style="{
        opacity: currentDateRef.show ? 1 : 0,
        transform: 'translate3d(' + currentDateRef.x + 'px, 0, 0)'
      }"
    >
      <div class="SourcesOverviewTimeline__pointer__label">
        <span class="py-1 px-2 rounded">{{ currentDateRef.year }} </span>
      </div>
    </div>
    <div
      class="timeline-container position-relative"
      @mousemove="containerOnMousemove"
      @click="containerOnClick"
      @mouseleave="containerOnMouseleave"
      ref="containerRef"
      :style="{ height: '100%', overflow: 'auto' }"
    >
      <div v-if="hasDataValues" class="SourcesOverviewTimeline__xAxis">
        <svg :width="svgWidth" :height="svgHeight">
          <line
            :x1="margin.left"
            :y1="svgHeight - margin.bottom"
            :x2="svgWidth - margin.right"
            :y2="svgHeight - margin.bottom"
            stroke="#333"
            stroke-width="1"
          />

          <!-- Year ticks and labels -->
          <g v-for="year in years" :key="year">
            <!-- Tick mark -->
            <line
              :x1="xScale(new Date(year, 0, 1))"
              :y1="svgHeight - margin.bottom"
              :x2="xScale(new Date(year, 0, 1))"
              :y2="svgHeight - margin.bottom - tickHeight"
              stroke="#333"
              :stroke-width="year % 10 === 0 ? 3 : year % 5 === 0 ? 2 : 1"
            />

            <!-- Year label (only for decades and every 5 years) -->
            <text
              v-if="shouldShowLabel(year)"
              :x="xScale(new Date(year, 0, 1))"
              :y="svgHeight - margin.bottom - tickHeight - 8"
              text-anchor="middle"
              :font-weight="year % 10 === 0 ? 'bold' : 'normal'"
              fill="#333"
              class="very-small"
            >
              {{ year }}
            </text>
          </g>
        </svg>
      </div>
      <div
        v-if="hasDataValues"
        class="SourcesOverviewTimeline__grid position-absolute"
        :style="{ top: svgHeight + 'px' }"
      >
        <svg :width="svgWidth" :height="gridHeight">
          <g v-for="year in years" :key="year">
            <line
              :x1="xScale(new Date(year, 0, 1))"
              :y1="0"
              :x2="xScale(new Date(year, 0, 1))"
              :y2="gridHeight - margin.bottom"
              stroke="#333"
              :stroke-width="
                year % 10 === 0
                  ? decadeStrokeWidth
                  : year % 5 === 0
                    ? fiveYearStrokeWidth
                    : singleYearStrokeWidth
              "
            />
          </g>
          <rect
            class="SourcesOverviewTimeline__hovered"
            :transform="`translate(0 ${Math.max(0, tooltip.idx) * props.minimumVerticalGap})`"
            :x="0"
            :y="0"
            :width="svgWidth"
            :height="props.minimumVerticalGap"
            fill="rgba(128, 0, 128, 0.1)"
            :style="{
              transition: 'transform 0.1s ease-out',
              opacity: tooltip.isActive ? 1 : 0
            }"
            rx="4"
          />
          <rect
            v-if="props.selectedIdx != null && props.selectedIdx >= 0 && selectedRowColor"
            class="SourcesOverviewTimeline__selected"
            :transform="`translate(0 ${props.selectedIdx * props.minimumVerticalGap})`"
            :x="0"
            :y="0"
            :width="svgWidth"
            :height="props.minimumVerticalGap"
            :fill="selectedRowColor"
            fill-opacity="0.18"
            :stroke="selectedRowColor"
            stroke-width="1"
            rx="4"
          />
        </svg>
      </div>
      <div
        class="position-absolute left-0"
        :style="{
          top: svgHeight + 'px',
          zIndex: 'var(--z-index-data-values)'
        }"
      >
        <div
          v-for="(dataValue, idx) in dataValues"
          :key="dataValue.id"
          class="position-absolute"
          :style="{
            transform:
              'translate(' +
              xScale(dataValue.dateRange[0]) +
              'px, ' +
              (yScale(idx) - margin.top) +
              'px)'
          }"
        >
          <SourcesOverviewDateValueItem
            :highlighted="tooltip.isActive && tooltip.idx === idx"
            :normalizeLocally="props.normalizeLocally"
            :dataValue="dataValue"
            :min-value="dataValuesExtent.min"
            :max-value="dataValuesExtent.max"
            :minBarHeight="props.minimumVerticalHeight"
            :height="props.minimumVerticalGap"
            :maxLabelWidth="getMaxLabelWidth(dataValue)"
            :counter="
              props.minimumVerticalGap >= 40 ? `${idx + 1} of ${dataValues.length}` : undefined
            "
            :width="xScale(dataValue.dateRange[1]) - xScale(dataValue.dateRange[0])"
            :exponent="props.scaleExponent"
            @item-click="onDataValueItemClick"
            :colorScaleFn="getColorScaleFnBySourceType(dataValue.item?.type)"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted, watch } from 'vue'
import * as d3 from 'd3'
import SourcesOverviewDateValueItem, { DataValue } from './SourcesOverviewDateValueItem.vue'
import Tooltip from '../modules/tooltips/Tooltip.vue'
import { getColorScaleFnBySourceType } from './colors'
import type { MediaSource } from '@/models/generated/canonical'

const singleYearStrokeWidth = 0.25
const decadeStrokeWidth = 1
const fiveYearStrokeWidth = 0.5

export interface Props {
  startDate: Date
  endDate: Date
  dataValues?: DataValue<any>[]
  minimumGap?: number
  minimumVerticalGap?: number
  minimumVerticalHeight?: number
  normalizeLocally?: boolean
  maxTooltipHeight?: number
  timeResolution?: 'year' | 'month' | 'day'
  addExtraHorizontalSpace?: boolean
  fitToContainerWidth?: boolean
  scaleExponent?: number
  /* index of the currently selected row, kept highlighted */
  selectedIdx?: number | null
}

const props = withDefaults(defineProps<Props>(), {
  dataValues: () => [],
  minimumGap: 8,
  minimumVerticalGap: 20,
  minimumVerticalHeight: 4,
  normalizeLocally: false,
  maxTooltipHeight: 200,
  timeResolution: 'year',
  addExtraHorizontalSpace: true,
  fitToContainerWidth: true,
  scaleExponent: 2,
  selectedIdx: null
})

/* without data, for example while loading, there are no dates to draw an axis or a pointer for */
const hasDataValues = computed(() => props.dataValues.length > 0)

/* translation keys of the medium and type of a media source, e.g. for "audio · radio broadcast" */
const getMediaTypeKeys = (item?: Partial<MediaSource>): string[] => [
  ...(item?.medium ? [`buckets.sourceMedium.${item.medium}`] : []),
  ...(item?.type ? [`buckets.sourceType.${item.type}`] : [])
]

const selectedRowColor = computed(() => {
  const selectedDataValue =
    props.selectedIdx == null ? undefined : props.dataValues[props.selectedIdx]

  return selectedDataValue?.item
    ? getColorScaleFnBySourceType(selectedDataValue.item.type)(1)
    : undefined
})

/** Visible part of the timeline, for example to draw it on a small map. */
export interface TimelineViewport {
  scrollTop: number
  scrollWidth: number
  scrollHeight: number
  scrollLeft: number
  clientWidth: number
  clientHeight: number
}

export interface TooltipPosition extends TimelineViewport {
  date: Date
  x: number
  y: number
  /* idx corresponds to vertical position */
  idx: number
  value?: DataValue<any>
  otherValuesOnDate: DataValue<any>[]
}

const emit = defineEmits<{
  (e: 'tooltipMove', payload: TooltipPosition): void
  (e: 'tooltipClick', payload: TooltipPosition): void
  (e: 'tooltipOut'): void
  /** Sent when the timeline is ready, and when it is scrolled or its size changes. */
  (e: 'viewportChange', payload: TimelineViewport): void
}>()

const containerRef = ref<HTMLElement>()
const containerClientX = ref(0)
const containerClientY = ref(0)
const containerScrollTop = ref(0)
const containerScrollLeft = ref(0)
const containerWidth = ref(800)
const containerHeight = ref(600)

const svgHeight = computed(() => {
  return margin.top + margin.bottom + tickHeight + 20
})

const gridHeight = computed(() => {
  return Math.max(
    props.dataValues.length * props.minimumVerticalGap + margin.bottom + margin.top,
    svgHeight.value
  )
})

const margin = {
  top: 20,
  right: 40,
  bottom: 10,
  left: 40
}
/* room for the counter and start date between a title and its bar, paddings included */
const startDateWidth = 96
/* title width that also fits next to bars starting at the left edge */
const minimumLabelWidth = 200

/* x position of the start date: leaves room for the titles, but at most 40% of a narrow container */
const plotLeft = computed(() => {
  if (!props.addExtraHorizontalSpace) return margin.left
  return Math.max(
    margin.left * 3,
    Math.min(minimumLabelWidth + startDateWidth, containerWidth.value * 0.4)
  )
})
/* space added for the titles, so that the years keep their minimum gap */
const extraLabelSpace = computed(() =>
  props.addExtraHorizontalSpace ? plotLeft.value - margin.left * 3 : 0
)

/* a title can use all the space on the left of its bar */
const getMaxLabelWidth = (dataValue: DataValue<any>) =>
  Math.max(0, xScale.value(dataValue.dateRange[0]) - startDateWidth)

// Mouse position tracking for the follow line
const currentDateRef = ref<{
  x: number
  y: number
  show: boolean
  year: number
}>({
  x: 0,
  y: 0,
  show: false,
  year: 0
})
const tickHeight = 15
/* extra pixels on both sides of a bar, because bars of a single year are narrow */
const barTolerance = 3
const isMouseInside = ref(false)

const years = computed(() => {
  const yearsArray = []
  for (let year = props.startDate.getFullYear(); year <= props.endDate.getFullYear(); year++) {
    yearsArray.push(year)
  }
  return yearsArray
})

const svgWidth = computed(() => {
  if (props.fitToContainerWidth) {
    return containerWidth.value
  }
  // fill the container, or grow beyond it to keep the minimum gap between years
  return Math.max(
    containerWidth.value,
    years.value.length * props.minimumGap + margin.left + margin.right + extraLabelSpace.value
  )
})
// D3 scale for positioning
const xScale = computed(() => {
  const range = props.addExtraHorizontalSpace
    ? [plotLeft.value, svgWidth.value - margin.right * 3]
    : [margin.left, svgWidth.value - margin.right]

  return d3.scaleTime().domain([props.startDate, props.endDate]).range(range).clamp(true)
})

const tooltip = ref<{
  x: number
  y: number
  idx: number
  isActive: boolean
  dataValue?: DataValue<any>
  exactDataValue?: DataValue<any>
  currentDate?: Date
}>({
  x: 0,
  y: 0,
  idx: -1,
  isActive: false,
  dataValue: undefined,
  exactDataValue: undefined,
  currentDate: undefined
})

const dataValuesExtent = computed<{ min: number; max: number }>(() => {
  let min = Infinity
  let max = -Infinity
  props.dataValues!.forEach(dv => {
    if (Array.isArray(dv.dataValues) && dv.dataValues.length > 0) {
      dv.dataValues.forEach(nestedDv => {
        if (nestedDv.value < min) min = nestedDv.value
        if (nestedDv.value > max) max = nestedDv.value
      })
    } else {
      if (dv.value < min) min = dv.value
      if (dv.value > max) max = dv.value
    }
  })
  return { min, max }
})
// Y scale for positioning data values based on their index

const yScale = computed(() =>
  d3
    .scalePoint<number>()
    .domain(d3.range(props.dataValues.length))
    .range([margin.top, margin.top + (props.dataValues.length - 1) * props.minimumVerticalGap])
)

// Determine which years should show labels
const shouldShowLabel = (year: number): boolean => {
  // Always show decades (bold)
  // get available width in pixel per year
  const yearWidth =
    (svgWidth.value - margin.left - margin.right - extraLabelSpace.value) / years.value.length
  if (yearWidth < 5) {
    return year % 20 === 0
  }
  if (yearWidth < 8) {
    // if less than 20px per year, show only decades
    return year % 10 === 0
  }

  if (year % 10 === 0 || year % 5 === 0) return true

  return false
}

// Handle container resize
const updateContainerWidth = () => {
  if (containerRef.value) {
    containerWidth.value = containerRef.value.clientWidth
    containerHeight.value = containerRef.value.clientHeight
  }
}

/* keep the content and position, so that the tooltip fades out in place */
const hideTooltip = () => {
  tooltip.value = { ...tooltip.value, isActive: false }
}

/**
 * Emit tooltip event with current date and position
 * calculate the current item based on mouse position and d3 scales.
 * Called by mousemove event listener and scrollEvent listener
 */
const emitTooltipEvent = () => {
  if (!hasDataValues.value) return
  // get current scrollLeft too to calculate actual position on the graphics
  const visX = containerClientX.value + containerScrollLeft.value
  const visY = containerClientY.value + containerScrollTop.value
  const isOutOfContainer = visX < margin.left || visX > svgWidth.value - margin.right
  const date = xScale.value.invert(visX)
  // Update mouse position for the follow line
  currentDateRef.value = {
    x: containerClientX.value,
    y: containerClientY.value,
    show: !isOutOfContainer && isMouseInside.value,
    year: date.getFullYear()
  }
  const tooltipY =
    containerClientY.value + margin.top > containerHeight.value - props.maxTooltipHeight
      ? containerHeight.value - props.maxTooltipHeight
      : containerClientY.value + margin.top
  if (isOutOfContainer) {
    emit('tooltipOut')
    hideTooltip()
    return
  }

  const { dataValue, otherValuesOnDate, idx, dateOnBar } = getDataValuesAtPosition(visX, visY)
  // the timeline also scrolls without the mouse, for example with the navigator
  if (dataValue && isMouseInside.value) {
    tooltip.value = {
      x: containerClientX.value,
      y: tooltipY,
      idx,
      isActive: true,
      dataValue,
      exactDataValue: otherValuesOnDate[0],
      currentDate: dateOnBar
    }
  } else {
    hideTooltip()
  }
  emit('tooltipMove', {
    date,
    x: visX,
    y: visY,
    idx: idx,
    value: dataValue,
    otherValuesOnDate,
    scrollTop: containerRef.value!.scrollTop,
    scrollWidth: containerRef.value!.scrollWidth,
    scrollHeight: containerRef.value!.scrollHeight,
    scrollLeft: containerRef.value!.scrollLeft,
    clientWidth: containerWidth.value,
    clientHeight: containerHeight.value
  })
}

const emitViewportChange = () => {
  if (!containerRef.value) return
  const { scrollTop, scrollWidth, scrollHeight, scrollLeft, clientWidth, clientHeight } =
    containerRef.value
  emit('viewportChange', {
    scrollTop,
    scrollWidth,
    scrollHeight,
    scrollLeft,
    clientWidth,
    clientHeight
  })
}

// `post`: measure after the new size is drawn
watch([svgWidth, gridHeight, containerWidth, containerHeight], emitViewportChange, {
  flush: 'post'
})

/**
 * @param onItem - true if the click is on the title or dates of a row, next to its bar
 */
const emitClickEvent = (onItem = false) => {
  if (!hasDataValues.value) return
  // Reuse the same interaction payload shape as tooltipMove.
  const visX = containerClientX.value + containerScrollLeft.value
  const visY = containerClientY.value + containerScrollTop.value
  const isOutOfContainer = visX < margin.left || visX > svgWidth.value - margin.right
  if ((isOutOfContainer && !onItem) || !containerRef.value) {
    return
  }

  const date = xScale.value.invert(visX)
  const { dataValue, otherValuesOnDate, idx } = getDataValuesAtPosition(visX, visY, onItem)
  if (!dataValue) return
  emit('tooltipClick', {
    date,
    x: visX,
    y: visY,
    idx,
    value: dataValue,
    otherValuesOnDate,
    scrollTop: containerRef.value.scrollTop,
    scrollWidth: containerRef.value.scrollWidth,
    scrollHeight: containerRef.value.scrollHeight,
    scrollLeft: containerRef.value.scrollLeft,
    clientWidth: containerWidth.value,
    clientHeight: containerHeight.value
  })
}
/**
 * Finds the row at the given y coordinate.
 * @returns the index of the row, or -1 on the year axis and below the last row
 */
const getRowIndexAt = (y: number): number => {
  // the axis stays at the top when the rows are scrolled
  if (y - containerScrollTop.value < svgHeight.value) return -1
  const idx = Math.floor((y - svgHeight.value) / props.minimumVerticalGap)
  return idx < props.dataValues.length ? idx : -1
}

/**
 * Finds the data value whose bar is at the given position.
 *
 * @param x - The x coordinate position
 * @param y - The y coordinate position
 * @param anywhereInRow - Also accept positions in the row that are not on the bar
 * @returns The data value, if any, its nested values on that date, and the index of the row
 */
const getDataValuesAtPosition = (
  x: number,
  y: number,
  anywhereInRow = false
): {
  dataValue: DataValue<any> | undefined
  otherValuesOnDate: DataValue<any>[]
  idx: number
  /* date on the bar: next to its ends, the start or end date */
  dateOnBar?: Date
} => {
  const idx = getRowIndexAt(y)
  const dataValue = props.dataValues[idx]
  if (!dataValue) return { dataValue: undefined, otherValuesOnDate: [], idx }

  const [start, end] = dataValue.dateRange
  const [startX, endX] = [xScale.value(start), xScale.value(end)]
  const isOnBar = x >= startX - barTolerance && x <= endX + barTolerance
  if (!isOnBar && !anywhereInRow) return { dataValue: undefined, otherValuesOnDate: [], idx }

  const date = xScale.value.invert(Math.max(startX, Math.min(endX, x)))
  const otherValuesOnDate = (dataValue.dataValues ?? []).filter(
    value => value.dateRange && date >= value.dateRange[0] && date <= value.dateRange[1]
  )
  return { dataValue, otherValuesOnDate, idx, dateOnBar: date }
}

const containerOnScrollHandler = (event: Event) => {
  const target = event.target as HTMLElement
  containerScrollTop.value = target.scrollTop
  containerScrollLeft.value = target.scrollLeft
  emitViewportChange()
  emitTooltipEvent()
}

/* Mouse events */
const containerOnMousemove = ({ clientX, clientY }: MouseEvent) => {
  const x = clientX - containerRef.value!.getBoundingClientRect().left
  const y = clientY - containerRef.value!.getBoundingClientRect().top
  containerClientX.value = x
  containerClientY.value = y
  isMouseInside.value = true
  emitTooltipEvent()
}

const containerOnClick = ({ clientX, clientY }: MouseEvent) => {
  const x = clientX - containerRef.value!.getBoundingClientRect().left
  const y = clientY - containerRef.value!.getBoundingClientRect().top
  containerClientX.value = x
  containerClientY.value = y
  isMouseInside.value = true
  emitTooltipEvent()
  emitClickEvent()
  emit('tooltipOut')
}

const onDataValueItemClick = ({ event }: { event: MouseEvent; dataValue: DataValue<any> }) => {
  const x = event.clientX - containerRef.value!.getBoundingClientRect().left
  const y = event.clientY - containerRef.value!.getBoundingClientRect().top
  containerClientX.value = x
  containerClientY.value = y
  isMouseInside.value = true
  emitTooltipEvent()
  emitClickEvent(true)
}

const containerOnMouseleave = () => {
  isMouseInside.value = false
  currentDateRef.value = { ...currentDateRef.value, show: false }
  hideTooltip()
  emit('tooltipOut')
}

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  updateContainerWidth()
  emitViewportChange()

  // Set up resize observer for responsive behavior
  if (containerRef.value && window.ResizeObserver) {
    resizeObserver = new ResizeObserver(updateContainerWidth)
    resizeObserver.observe(containerRef.value)
  } else {
    // Fallback for older browsers
    window.addEventListener('resize', updateContainerWidth)
  }

  // Add scroll event listener
  if (containerRef.value) {
    containerRef.value.addEventListener('scroll', containerOnScrollHandler)
  }
})

onUnmounted(() => {
  if (resizeObserver) {
    resizeObserver.disconnect()
  } else {
    window.removeEventListener('resize', updateContainerWidth)
  }
  if (containerRef.value) {
    containerRef.value.removeEventListener('scroll', containerOnScrollHandler)
  }
})

/**
 * Programmatically scroll the container to the specified position
 */
const scrollTo = (scrollLeft: number, scrollTop: number) => {
  if (containerRef.value) {
    containerRef.value.scrollLeft = scrollLeft
    containerRef.value.scrollTop = scrollTop
  }
}

/**
 * Scrolls to the top, and sideways to where most titles of the first rows are visible.
 * Titles are next to their bars, which can start anywhere unless the rows are ordered by first date.
 */
const scrollToFirstRows = () => {
  const visibleRows = Math.ceil(containerHeight.value / props.minimumVerticalGap)
  const titleWidth = minimumLabelWidth + startDateWidth
  const starts = props.dataValues
    .slice(0, visibleRows)
    .map(({ dateRange }) => xScale.value(dateRange[0]))
    .sort((a, b) => a - b)
  let left = 0
  let mostTitles = 0
  starts.forEach((start, i) => {
    const end = start - titleWidth + containerWidth.value
    const titles = starts.slice(i).filter(x => x <= end).length
    if (titles > mostTitles) {
      mostTitles = titles
      left = Math.max(0, start - titleWidth)
    }
  })
  scrollTo(left, 0)
}

defineExpose({
  scrollTo,
  scrollToFirstRows
})
</script>
<style lang="css">
.SourcesOverviewTimeline {
  --z-index-pointer: 10;
  --z-index-x-axis: 5;
  --z-index-data-values: 1;
}
.SourcesOverviewTimeline__pointer {
  z-index: var(--z-index-pointer);
  position: absolute;
  top: 10px;
  left: 0;
  bottom: 0;
  width: 2px;
  background: var(--impresso-color-black-alpha-20);
  pointer-events: none;
  transition:
    opacity 0.3s ease-out,
    transform 0.1s ease-out;
  opacity: 0;
  transform: translate3d(0, 0, 0);
}
.SourcesOverviewTimeline__pointer__label {
  position: absolute;
  top: 0;
  left: -50px;
  width: 100px;
  text-align: center;
  color: white;
}
.SourcesOverviewTimeline__pointer__label span {
  background-color: var(--impresso-color-black);
}
.SourcesOverviewTimeline__xAxis {
  position: sticky;
  top: 0;
  z-index: var(--z-index-x-axis);
}
.SourcesOverviewTimeline__xAxis svg {
  background-color: rgba(220, 220, 220, 0.1);
  backdrop-filter: blur(5px);
}

.SourcesOverviewTimeline__grid svg line {
  stroke: var(--impresso-color-black-alpha-20);
}

.SourcesOverviewTimeline .tooltip-inner {
  background-color: var(--impresso-color-black-deeper);
}
.SourcesOverviewTimeline .tooltip-inner .number {
  color: var(--impresso-color-black);
  background-color: white;
  border-radius: 10px;
  padding: 2px 6px;
  min-width: 25px;
  text-align: center;
  display: inline-block;
}
.SourcesOverviewTimeline .tooltip-inner .small .number {
  color: white;
  background-color: transparent;
  display: inline;
  padding: 0;
}

.SourcesOverviewTimeline .tooltip-inner .SourcesOverviewTimeline__empty .number {
  background-color: var(--impresso-color-white-alpha-50);
}
</style>
