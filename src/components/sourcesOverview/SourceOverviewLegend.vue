<template>
  <InfoButton
    class="SourceOverviewLegend"
    :name="$t('legendTitle')"
    placement="bottom"
    :offset-options="8"
    teleport
  >
    <template #details>
      <dl class="SourceOverviewLegend__details text-left small mb-0">
        <dt class="font-weight-bold">{{ $t('height') }}</dt>
        <dd>
          {{ $t(normalizeLocally ? 'heightPerSource' : 'heightAllSources') }}
          <template v-if="withPowerScale">{{ $t('heightPowerScale') }}</template>
        </dd>
        <dt class="font-weight-bold">{{ $t('color') }}</dt>
        <dd>
          <div
            v-for="{ label, gradient } in gradients"
            :key="label"
            class="d-flex align-items-center gap-2"
          >
            <span class="SourceOverviewLegend__label">{{ $t(label) }}</span>
            <span
              class="SourceOverviewLegend__gradient flex-grow-1 rounded-sm"
              :style="{ background: gradient }"
            />
          </div>
          <div class="SourceOverviewLegend__range d-flex justify-content-between very-small mb-1">
            <span>{{ $t('fewer') }}</span>
            <span>{{ $t('more') }}</span>
          </div>
          {{ $t('colorAllSources') }}
        </dd>
        <dt class="font-weight-bold">{{ $t('band') }}</dt>
        <dd>{{ $t('bandDescription') }}</dd>
        <dt class="font-weight-bold">{{ $t('line') }}</dt>
        <dd class="mb-0">{{ $t('lineDescription') }}</dd>
      </dl>
    </template>
  </InfoButton>
</template>

<script lang="ts" setup>
import InfoButton from '../base/InfoButton.vue'
import { interpolatorForNewspapers, interpolatorForRadio } from './colors'

export interface SourceOverviewLegendProps {
  /** Bar heights are relative to the maximum of each source, not of all sources. */
  normalizeLocally?: boolean
  /** Bar heights use the power scale. */
  withPowerScale?: boolean
}

withDefaults(defineProps<SourceOverviewLegendProps>(), {
  normalizeLocally: false,
  withPowerScale: false
})

const toGradient = (color: (t: number) => string) =>
  `linear-gradient(to right, ${[0, 0.25, 0.5, 0.75, 1].map(color).join(', ')})`

// same colors as the bars
const gradients = [
  { label: 'newspapers', gradient: toGradient(interpolatorForNewspapers) },
  { label: 'radio', gradient: toGradient(interpolatorForRadio) }
]
</script>

<style>
.info-button-popover:has(.SourceOverviewLegend__details) :is(.popover-header, .popover-body) {
  width: 280px;
  max-width: 280px;
}
.SourceOverviewLegend__details dd {
  margin: 0 0 var(--spacing-2);
}
.SourceOverviewLegend__label,
.SourceOverviewLegend__range {
  white-space: nowrap;
}
.SourceOverviewLegend__label {
  width: 80px;
}
.SourceOverviewLegend__range {
  margin-left: calc(80px + var(--spacing-2));
}
.SourceOverviewLegend__gradient {
  height: 12px;
}
</style>

<i18n lang="json">
{
  "en": {
    "legendTitle": "How to read this chart",
    "height": "Height of a bar",
    "heightAllSources": "The number of content items in that period, compared with the highest bar of all sources shown.",
    "heightPerSource": "The number of content items in that period, compared with the highest bar of the same source. Heights of different sources cannot be compared.",
    "heightPowerScale": "The power scale is on: peaks stand out and low values look almost flat.",
    "color": "Colour of a bar",
    "newspapers": "Newspapers",
    "radio": "Radio",
    "fewer": "fewer",
    "more": "more items",
    "colorAllSources": "The darker, the more content items, always compared with all sources shown.",
    "band": "Grey band",
    "bandDescription": "The time between the first and the last content item of a source.",
    "line": "Thin line without a bar",
    "lineDescription": "No content items in that period."
  }
}
</i18n>
