<template>
  <div class="SearchModeSwitch d-flex align-items-center gap-2">
    <div
      ref="root"
      class="SearchModeSwitch__root d-inline-flex position-relative border border-dark bg-light shadow-sm"
      :class="{ disabled: props.disabled }"
      role="radiogroup"
      :aria-label="$t('label')"
      :aria-disabled="props.disabled"
      :data-testid="dataTestid"
    >
      <span
        v-show="selectedIndex !== -1"
        class="SearchModeSwitch__thumb"
        :class="{ 'SearchModeSwitch__thumb--animated': ready }"
        :style="{
          width: `${thumb.width}px`,
          transform: `translateX(${thumb.x}px)`
        }"
      ></span>
      <WithTooltip
        v-for="option in availableOptions"
        :key="option.value"
        class="SearchModeSwitch__mode d-inline-flex"
        :content="reasonText(option.value)"
        :disabled="props.disabled || !isUnavailable(option.value)"
      >
        <label
          class="SearchModeSwitch__option small-caps text-center m-0 px-2 pb-1"
          :class="{
            active: props.modelValue === option.value,
            'SearchModeSwitch__option--disabled': isModeDisabled(option.value)
          }"
        >
          <input
            type="radio"
            class="SearchModeSwitch__input"
            :name="uid"
            :value="option.value"
            :checked="props.modelValue === option.value"
            :disabled="isModeDisabled(option.value)"
            :aria-describedby="
              isUnavailable(option.value) ? `${uid}-${option.value}-reason` : undefined
            "
            @change="handleChanged(option.value, $event)"
          />
          <span class="px-1">{{ $t(option.labelKey) }}</span>
          <span
            v-if="isUnavailable(option.value)"
            :id="`${uid}-${option.value}-reason`"
            class="SearchModeSwitch__reason"
          >
            {{ reasonText(option.value) }}
          </span>
          <Icon
            name="sparks"
            v-if="option.value === 'prompt'"
            :height="16"
            :width="14"
            :stroke-width="1.5"
          />
          <Icon
            name="brainElectricity"
            v-else-if="option.value === 'semantic'"
            :height="16"
            :width="14"
            :stroke-width="1.5"
          />
        </label>
      </WithTooltip>
    </div>
    <InfoButton name="how-do-search-modes-work"></InfoButton>
  </div>
</template>

<script lang="ts" setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useFeaturesStore } from '@/stores/features'
import InfoButton from './base/InfoButton.vue'
import { useUserStore } from '@/stores/user'
import WithTooltip from '@/components/base/WithTooltip.vue'
import Icon from './base/Icon.vue'

export type SearchMode = 'keyword' | 'semantic' | 'prompt'

export interface SearchModeSwitchProps {
  modelValue: SearchMode
  modes?: SearchMode[]
  disabled?: boolean
  dataTestid?: string
}

const props = withDefaults(defineProps<SearchModeSwitchProps>(), {
  modes: () => ['keyword', 'semantic', 'prompt'],
  disabled: false,
  dataTestid: undefined
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: SearchMode): void
}>()
const { t } = useI18n() // adjust if your project exposes translations differently
const featuresStore = useFeaturesStore()
const userStore = useUserStore()

/**
 * Single source of truth: a mode is unavailable exactly when it has a reason here.
 * Each rule is evaluated independently, so combinations (logged out + feature off)
 * cannot leave a mode wrongly enabled.
 */
const disabledReasons = computed<Partial<Record<SearchMode, string>>>(() => {
  const reasons: Partial<Record<SearchMode, string>> = {}
  if (!userStore.isLoggedIn) {
    reasons.semantic = 'tooltips.semanticLoginRequired'
    reasons.prompt = 'tooltips.promptLoginRequired' // assumes prompt search requires login
  } else if (!featuresStore.isBaristaEnabled) {
    reasons.prompt = 'tooltips.promptUnavailable'
  }
  return reasons
})

const isUnavailable = (mode: SearchMode) => mode in disabledReasons.value
const isModeDisabled = (mode: SearchMode) => props.disabled || isUnavailable(mode)

// Defined for unavailable modes only; the tooltip and hidden text are not rendered otherwise.
const reasonText = (mode: SearchMode) => {
  const key = disabledReasons.value[mode]
  return key ? t(key) : ''
}

const options: { value: SearchMode; labelKey: string }[] = [
  { value: 'keyword', labelKey: 'options.keyword' },
  { value: 'semantic', labelKey: 'options.semantic' },
  { value: 'prompt', labelKey: 'options.prompt' }
]
const availableOptions = computed(() =>
  options.filter(option => props.modes.includes(option.value))
)
const uid = useId()
const selectedIndex = computed(() =>
  availableOptions.value.findIndex(option => option.value === props.modelValue)
)
const root = ref<HTMLElement>()
const thumb = reactive({ x: 0, width: 0 })
const ready = ref(false)
let observer: ResizeObserver | undefined

const updateThumb = () => {
  if (!root.value) return
  const label = root.value.querySelectorAll<HTMLElement>('label')[selectedIndex.value]
  if (!label) {
    thumb.width = 0
    return
  }
  const rootRect = root.value.getBoundingClientRect()
  const labelRect = label.getBoundingClientRect()
  thumb.x = labelRect.left - rootRect.left - root.value.clientLeft
  thumb.width = labelRect.width
}

onMounted(async () => {
  updateThumb()
  await nextTick()
  ready.value = true
  observer = new ResizeObserver(updateThumb)
  if (root.value) observer.observe(root.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
})

watch(selectedIndex, updateThumb, { flush: 'post' })

/**
 * Fall back to the first usable mode when the selected one is unavailable
 * (e.g. the user logs out, or a URL param requested a disabled mode).
 *
 * Must not run before the user and feature stores have loaded, otherwise a valid
 * `prompt` / `semantic` value would be reset while the flags still have their
 * initial values.
 * TODO: wire this to the real "loaded" flags of the user and features stores.
 * Until then it stays false, so no automatic fallback happens.
 */
const storesReady = computed(() => false)

watch(
  [() => props.modelValue, disabledReasons, availableOptions, storesReady],
  () => {
    if (!storesReady.value || props.disabled) return
    if (!isUnavailable(props.modelValue)) return
    const fallback = availableOptions.value.find(option => !isUnavailable(option.value))
    if (fallback) emit('update:modelValue', fallback.value)
  },
  { immediate: true }
)

const handleChanged = (value: SearchMode, event: Event) => {
  if (!isModeDisabled(value)) {
    emit('update:modelValue', value)
  }
  // Keep the native radio in sync with the prop if the parent rejects or ignores the change.
  const input = event.target as HTMLInputElement
  nextTick(() => {
    input.checked = props.modelValue === value
  })
}
</script>

<style scoped>
.SearchModeSwitch__root {
  --border-radius: var(--impresso-border-radius-xs, 2px);
  --switch-pad: 0px;
  padding: var(--switch-pad);
  border-radius: var(--border-radius);
  user-select: none;
}
.SearchModeSwitch__root.disabled {
  opacity: 1;
  pointer-events: none;
}
.SearchModeSwitch__root :deep(svg) {
  margin-top: -2px;
}
.SearchModeSwitch__thumb {
  position: absolute;
  top: var(--switch-pad);
  bottom: var(--switch-pad);
  left: 0;
  background: var(--impresso-color-black);
}
.SearchModeSwitch__thumb--animated {
  transition:
    transform 0.15s ease-in-out,
    width 0.15s ease-in-out;
}
.SearchModeSwitch__option {
  position: relative;
  z-index: 1;
  cursor: pointer;
  transition: color 0.15s ease-in-out;
}
.SearchModeSwitch__option--disabled {
  cursor: not-allowed;
  opacity: 0.5;
}
.SearchModeSwitch__option.active {
  color: var(--impresso-color-white);
}
.SearchModeSwitch__option:has(input:focus-visible) {
  outline: 2px solid var(--bs-primary);
  outline-offset: 1px;
}
.SearchModeSwitch__reason {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.SearchModeSwitch__input {
  position: absolute;
  appearance: none;
  -webkit-appearance: none;
  opacity: 0;
  width: 0;
  height: 0;
  margin: 0;
  pointer-events: none;
}
@media (prefers-reduced-motion: reduce) {
  .SearchModeSwitch__thumb--animated,
  .SearchModeSwitch__option {
    transition: none;
  }
}
</style>

<i18n lang="json">
{
  "en": {
    "label": "Search mode",
    "options": {
      "keyword": "Keywords",
      "semantic": "Semantic",
      "prompt": "Prompt"
    },
    "tooltips": {
      "semanticLoginRequired": "You need to be logged in to enable semantic search.",
      "promptLoginRequired": "You need to be logged in to use prompt search.",
      "promptUnavailable": "Prompt search is currently unavailable."
    }
  }
}
</i18n>
