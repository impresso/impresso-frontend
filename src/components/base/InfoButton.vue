<template>
  <div v-if="content" class="InfoButton d-inline">
    <div
      class="info-button-trigger d-inline-block"
      :class="triggerClass"
      ref="reference"
      role="button"
      tabindex="0"
      :aria-label="$slots.trigger ? undefined : content.title"
      :aria-expanded="show"
      @keydown.esc="onEscape"
      @click.prevent.stop="togglePopover"
      @keydown.enter.prevent.stop="togglePopover"
      @keydown.space.prevent.stop="togglePopover"
    >
      <Icon v-if="!$slots.trigger" name="info" :width="16" :height="16" :stroke-width="2" />
      <slot name="trigger" :open="show"></slot>
    </div>
    <Teleport to="body" :disabled="!teleport">
      <div
        v-if="show"
        ref="floating"
        role="tooltip"
        tabindex="-1"
        class="info-button-popover popover b-popover bs-popover-right drop-shadow bg-dark font-weight-inherit"
        :style="floatingStyles"
        @keydown.esc="onEscape"
      >
        <div class="position-absolute" ref="floatingArrow" :style="floatingArrowStyles"></div>
        <h3 class="popover-header" v-if="content.title">
          {{ content.title }}
        </h3>

        <div class="popover-body pt-1 text-right">
          <div class="text-left" v-if="content.summary" v-html="content.summary" />
          <slot name="details"></slot>
          <router-link
            v-if="content.description"
            class="btn-rounded mt-2 btn btn-outline-secondary btn-sm"
            :target="openInNewTab ? '_blank' : undefined"
            :rel="openInNewTab ? 'noopener' : undefined"
            @click.stop="closePopover"
            v-bind:to="{ name: `faq`, hash: `#${content.id}` }"
          >
            {{ $t('more_info') }} &rarr;
          </router-link>
          <slot :close="togglePopover"></slot>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { arrow, offset, shift, useFloating, autoPlacement, type Side } from '@floating-ui/vue'
import { useClickOutside } from '@/composables/useClickOutside'
import { useSettingsStore } from '@/stores/settings'
import { useFaqContent, type FAQItem } from '@/composables/useFaqContent'
import Icon from './Icon.vue'

type MiddlewareData = {
  arrow?: {
    x: number
    y: number
  }
}

const closeInfoButtonPopoversEvent = 'close-info-button-popovers'

const reference = ref<HTMLElement | null>(null)
const floating = ref(null)
const floatingArrow = ref(null)

export interface InfoButtonProps {
  target?: string
  name: string
  triggerClass?: string
  defaultContent?: string
  /** Link local, state-dependent help to a full FAQ answer without replacing its text. */
  relatedFaqId?: string
  /** Keep a modal and its form state open while reading the answer. */
  openInNewTab?: boolean
  placement?: 'top' | 'right' | 'bottom' | 'left'
  offsetOptions?: Parameters<typeof offset>[0]
  teleport?: boolean
}

const props = withDefaults(defineProps<InfoButtonProps>(), {
  target: undefined,
  triggerClass: '',
  defaultContent: undefined,
  relatedFaqId: undefined,
  openInNewTab: false,
  placement: undefined,
  offsetOptions: () => ({}),
  teleport: false
})

const middleware = computed(() => {
  return [
    ...(props.placement == null ? [autoPlacement()] : []),
    offset(props.offsetOptions),
    // Keep long help inside the window.
    ...(props.teleport ? [shift({ padding: 8 })] : []),
    arrow({ element: floatingArrow })
  ]
})

const placement = computed(() => props.placement)

const { floatingStyles, middlewareData } = useFloating(reference, floating, {
  placement,
  middleware
})

const floatingArrowStyles = computed(() => {
  const m = middlewareData as unknown as MiddlewareData
  return {
    left: m.arrow?.x != null ? `${m.arrow.x}px` : '',
    top: m.arrow?.y != null ? `${m.arrow.y}px` : ''
  }
})

const show = ref(false)

const store = useSettingsStore()
const activeLanguageCode = computed(() => store.language_code)
const { faqContent, faqContentsMap, loadFaqContent } = useFaqContent()
const content = computed(() => {
  if (props.relatedFaqId && props.defaultContent) {
    const related = faqContentsMap.value[activeLanguageCode.value]?.[props.relatedFaqId]
    return { ...related, title: props.name, summary: props.defaultContent }
  }
  let content: Partial<FAQItem> | undefined =
    faqContentsMap.value[activeLanguageCode.value]?.[props.name]
  if (!content && props.defaultContent) {
    content = { title: props.name, summary: props.defaultContent }
  }
  if (!content) {
    content = { title: props.name }
    if (faqContent.value) {
      console.warn(`[InfoButton] 😖 props.name not found: "${props.name}" `)
    }
  }
  return content
})

const closePopover = () => {
  show.value = false
}

const onEscape = (event: KeyboardEvent) => {
  if (show.value) {
    event.stopPropagation()
    closePopover()
    // The focused link disappears with the popover, so return focus to the trigger.
    reference.value?.focus()
  }
}

const openPopover = () => {
  window.dispatchEvent(new Event(closeInfoButtonPopoversEvent))
  show.value = true
}

const togglePopover = () => {
  if (show.value) {
    closePopover()
    return
  }

  openPopover()
}

useClickOutside(floating, closePopover, reference)

onMounted(() => {
  window.addEventListener(closeInfoButtonPopoversEvent, closePopover)
  loadFaqContent()
})

onBeforeUnmount(() => {
  window.removeEventListener(closeInfoButtonPopoversEvent, closePopover)
})
</script>

<style lang="css">
.info-button-trigger {
  font-size: 15px;
  color: var(--clr-grey-300);
  cursor: pointer;
  transition: color 0.15s ease-in-out;
}
.info-button-trigger:hover {
  color: var(--clr-grey-100);
}

/* The (i) icons use the colours of the (+) buttons (.btn-outline-icon):
   light grey, and dark on hover, on keyboard focus and while the help is open. */
.info-button-trigger:has(.Icon_info, .dripicons-information) {
  color: var(--clr-grey-600);
}
.info-button-trigger:has(.Icon_info, .dripicons-information):is(
    :hover,
    :focus-visible,
    [aria-expanded='true']
  ) {
  color: var(--impresso-color-black-deeper);
}
.info-button-trigger .dripicons-information:hover {
  color: inherit;
}

/* On dark backgrounds, such as the header, the icon gets lighter instead. */
.bg-dark .info-button-trigger:has(.Icon_info, .dripicons-information) {
  color: var(--clr-grey-300);
}
.bg-dark
  .info-button-trigger:has(.Icon_info, .dripicons-information):is(
    :hover,
    :focus-visible,
    [aria-expanded='true']
  ) {
  color: var(--clr-white);
}

.InfoButton .popover,
.info-button-popover {
  border: none;
  pointer-events: none;
  border-radius: var(--impresso-border-radius-sm);
  overflow: hidden;
}

.InfoButton .popover-header,
.InfoButton .popover-body,
.info-button-popover .popover-header,
.info-button-popover .popover-body {
  pointer-events: auto;
  padding: var(--spacing-2-5);
  max-width: 200px;
  background-color: var(--impresso-color-black) !important;
  color: var(--impresso-color-paper) !important;
}
.InfoButton .popover-header a,
.InfoButton .popover-body a,
.info-button-popover .popover-header a,
.info-button-popover .popover-body a {
  color: var(--impresso-color-paper);
}

.InfoButton .popover-header,
.info-button-popover .popover-header {
  /* font-weight: bold; */
  font-style: italic;
  border-bottom: none !important;
  padding-bottom: 0;
  font-family: var(--bs-font-sans-serif-italic);
  font-weight: var(--impresso-wght-medium);
  font-variation-settings: 'wght' var(--impresso-wght-medium);
}
.InfoButton .popover-header::after,
.info-button-popover .popover-header::after {
  content: '';
  display: block;
  padding-top: 0.5em;
}
.InfoButton .bs-popover-top .arrow {
  background-color: var(--impresso-color-black) !important;
}
.InfoButton .bs-popover-top .arrow::after {
  border-top-color: var(--impresso-color-black) !important;
}
.InfoButton .bs-popover-bottom .arrow::after {
  border-bottom-color: var(--impresso-color-black) !important;
}
.InfoButton .bs-popover-right .arrow::after {
  border-right-color: var(--impresso-color-black) !important;
}
.InfoButton .bs-popover-left .arrow::after {
  border-left-color: var(--impresso-color-black) !important;
}
</style>
