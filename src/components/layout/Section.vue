<template>
  <section
    ref="sectionRef"
    class="i-layout-section"
    :class="{
      'border-left': main,
      collapsed: isCollapsed,
      'auto-width': width === 'auto' && !main,
      'stacked-sidebar': stackedLabel,
      'stacked-open': stackedLabel && stackedOpen,
      'stacked-scroll': stackedScroll
    }"
    :style="style"
  >
    <button
      v-if="collapsible"
      type="button"
      class="toggle"
      :aria-expanded="!isCollapsed"
      :aria-label="isCollapsed ? 'Expand section' : 'Collapse section'"
      @click="isCollapsed = !isCollapsed"
    >
      <span class="toggle-icon" :class="{ flipped: isCollapsed }">‹</span>
    </button>

    <div v-if="$slots.header" class="header" :class="{ scroll: scrollTop > 0 }">
      <slot name="header" />
    </div>

    <button
      v-if="stackedLabel"
      type="button"
      class="stacked-toggle"
      :aria-expanded="stackedOpen"
      @click="toggleStacked"
    >
      {{ stackedLabel }}
      <span class="stacked-toggle-icon" aria-hidden="true">›</span>
    </button>

    <div ref="bodyRef" class="body" :class="variant">
      <slot />
    </div>

    <div v-if="$slots.footer" class="footer">
      <slot name="footer" />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, type CSSProperties } from 'vue'

/*
<i-layout-section width="400px" />
*/

export interface Props {
  main?: boolean
  width?: string
  variant?: string
  collapsible?: boolean
  defaultCollapsed?: boolean
  /**
   * Label of the button that opens the body on narrow screens.
   * Every sidebar needs one, except inside `<i-layout :stacked="false">`.
   */
  stackedLabel?: string
  /**
   * Let the header scroll away with the body on narrow screens.
   * Use it for main sections with a tall header.
   */
  stackedScroll?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  main: false,
  width: 'auto',
  variant: '',
  collapsible: false,
  defaultCollapsed: false,
  stackedLabel: undefined,
  stackedScroll: false
})

/** Whether the body of a stacked sidebar is open on narrow screens */
const stackedOpen = defineModel<boolean>('stackedOpen', { default: false })

const emit = defineEmits<{
  scroll: [payload: { scrollTop: number }]
}>()

const sectionRef = ref<HTMLElement | null>(null)
const bodyRef = ref<HTMLDivElement | null>(null)
const scrollTop = ref(0)
const isCollapsed = ref(props.defaultCollapsed)

const style = computed<CSSProperties>(() => {
  if (props.main) {
    // main always grows to fill remaining space; an explicit width
    // (if given) only caps how far it can grow, it never fixes the size
    return {
      flex: '1 1 0%',
      minWidth: 0,
      maxWidth: props.width !== 'auto' ? props.width : 'none'
    }
  }
  if (props.width === 'auto') {
    return { flex: '0 1 auto' }
  }
  return {
    flex: `0 0 ${props.width}`,
    maxWidth: props.width
  }
})

/** A tall header can fill the sidebar, so show the body that the button just opened. */
async function toggleStacked(event: MouseEvent) {
  const button = event.currentTarget as HTMLElement
  const opening = !stackedOpen.value
  // With `v-model:stacked-open`, the model keeps its old value until the parent has rendered.
  stackedOpen.value = opening
  if (!opening) return
  await nextTick()
  const section = sectionRef.value
  const body = bodyRef.value
  // Without a tall header, the section itself does not scroll.
  if (section && body) section.scrollTop = body.offsetTop - button.offsetHeight
}

function onScroll(event: Event) {
  scrollTop.value = (event.currentTarget as HTMLElement).scrollTop
  emit('scroll', { scrollTop: scrollTop.value })
}

onMounted(() => {
  bodyRef.value?.addEventListener('scroll', onScroll)
  // With `stackedScroll`, narrow screens scroll the section instead of its body.
  sectionRef.value?.addEventListener('scroll', onScroll)
})

onBeforeUnmount(() => {
  bodyRef.value?.removeEventListener('scroll', onScroll)
  sectionRef.value?.removeEventListener('scroll', onScroll)
})
</script>

<style scoped lang="scss">
section.i-layout-section {
  position: relative;
  display: grid;
  grid-template-columns: auto;
  grid-template-rows: min-content auto min-content;
  grid-template-areas: 'header' 'body' 'footer';
  height: 100%;
  background-color: transparent;
  transition:
    max-width 0.2s ease-in-out,
    flex-basis 0.2s ease-in-out;

  &.auto-width {
    max-width: 100%;
  }

  @media (min-width: 576px) {
    &.auto-width {
      max-width: 320px;
    }
  }

  @media (min-width: 768px) {
    &.auto-width {
      max-width: 260px;
    }
  }

  @media (min-width: 992px) {
    &.auto-width {
      max-width: 300px;
    }
  }

  @media (min-width: 1200px) {
    &.auto-width {
      max-width: 300px;
    }
  }

  @media (min-width: 1400px) {
    &.auto-width {
      max-width: 360px;
    }
  }

  > .toggle,
  > .stacked-toggle {
    display: none;
  }

  > .header {
    grid-area: header;
    position: relative;
    background-color: transparent;

    &::after {
      content: '';
      position: absolute;
      bottom: -4px;
      height: 5px;
      left: 0;
      right: 0;
      pointer-events: none;
      z-index: 2;
      opacity: 0.25;
      background: linear-gradient(0deg, rgba(255, 255, 255, 0) 0%, rgba(198, 204, 210, 0.21) 100%);
      border-top: 1px solid #97999b;
      transition: opacity 0.2s ease-in-out;
    }

    &.scroll::after {
      opacity: 1;
    }
  }

  > .body {
    grid-area: body;
    overflow-y: auto;

    &::-webkit-scrollbar {
      display: none;
    }
  }

  > .footer {
    grid-area: footer;
  }

  @media (max-width: 767.98px) {
    // Override the inline column width. The main section takes the remaining height.
    &.stacked-sidebar {
      display: flex;
      flex: 0 0 auto !important;
      flex-direction: column;
      width: 100%;
      max-width: none !important;
      height: auto;

      > .body {
        display: none;
      }
    }

    &.stacked-scroll {
      display: block;
      overflow-y: auto;

      > .body {
        overflow: visible;
      }

      > .footer {
        position: sticky;
        z-index: 2;
        bottom: 0;
      }

      // Absolute positions would scroll away with the section.
      :deep(.fixed-pagination-footer) {
        position: sticky;
        left: auto;
        display: flow-root;
        width: fit-content;
        margin: 0 auto !important;
        transform: none;
      }
    }

    // A tall header, for example with many filters, leaves no room for the body.
    // The whole sidebar scrolls then, and its button stays in view.
    &.stacked-open {
      flex-shrink: 1 !important;
      max-height: 70%;
      overflow-y: auto;

      > .header,
      > .footer {
        flex: none;
      }

      > .body {
        display: block;
        min-height: 8rem;
      }

      > .stacked-toggle {
        position: sticky;
        z-index: 3;
        top: 0;
        bottom: 0;
        background-color: var(--section-background, #f8f9fa);
      }

      .stacked-toggle-icon {
        transform: rotate(-90deg);
      }
    }

    > .stacked-toggle {
      display: flex;
      flex: none;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      min-height: 44px;
      padding: 0 1rem;
      border: 0;
      border-bottom: 1px solid #c6ccd2;
      background-color: transparent;
      color: inherit;
      font-weight: 500;
      text-align: left;
    }

    .stacked-toggle-icon {
      font-size: 1.5rem;
      line-height: 1;
      transform: rotate(90deg);
    }
  }

  @media (max-width: 768px) {
    > .toggle {
      display: flex;
      align-items: center;
      justify-content: center;
      position: absolute;
      top: 8px;
      right: -14px;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: 1px solid #c6ccd2;
      background-color: #fff;
      cursor: pointer;
      z-index: 3;
      padding: 0;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
    }

    > .toggle .toggle-icon {
      display: inline-block;
      font-size: 16px;
      line-height: 1;
      transition: transform 0.2s ease-in-out;
    }

    > .toggle .toggle-icon.flipped {
      transform: rotate(180deg);
    }

    &.collapsed {
      flex: 0 0 32px !important;
      max-width: 32px !important;
      overflow: hidden;
    }
  }

  // The button above the body replaces the round one at the edge, also in a sidebar
  // that was collapsed on a wider screen.
  @media (max-width: 767.98px) {
    &.stacked-sidebar > .toggle {
      display: none;
    }

    &.stacked-sidebar.collapsed {
      flex: 0 0 auto !important;
      max-width: none !important;
      overflow: visible;
    }

    &.stacked-sidebar.collapsed.stacked-open {
      flex-shrink: 1 !important;
      overflow-y: auto;
    }
  }
}
</style>
