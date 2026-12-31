<template>
  <WithTooltip :content="label" placement="top">
    <Icon :name="iconName" />
    <span class="sr-only">{{ label }}</span>
  </WithTooltip>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Icon from '../base/Icon.vue'
import WithTooltip from '../base/WithTooltip.vue'

type PlanFeature = {
  icon?: string
  ref: string
}

interface PlansModalFeatureCardProps {
  /** The feature of the plan. Without it, the plan does not include the feature. */
  feature?: PlanFeature
  /** Explanations of the icons of restricted features, by icon id. */
  iconLabels?: Record<string, string>
}
const props = defineProps<PlansModalFeatureCardProps>()

const { t } = useI18n()

const iconName = computed(() => {
  if (!props.feature) return 'cross'
  return props.feature.icon ? 'warningCircle' : 'check'
})

const label = computed(() => {
  if (!props.feature) return t('notAvailable')
  if (!props.feature.icon) return t('available')
  // Some of the labels contain HTML tags.
  const html = props.iconLabels?.[props.feature.icon] ?? ''
  const text = new DOMParser().parseFromString(html, 'text/html').body.textContent
  return text || t('restricted')
})
</script>

<i18n lang="json">
{
  "en": {
    "available": "Available",
    "notAvailable": "Not available",
    "restricted": "Subject to partner conditions"
  }
}
</i18n>
