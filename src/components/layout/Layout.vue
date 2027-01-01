<template>
  <main :class="{ stacked }" :style="computedStyle">
    <slot />
  </main>
</template>

<script setup lang="ts">
import { computed, type CSSProperties } from 'vue'

/*
<i-layout id="SearchPage" width="800px" />
<i-layout id="SearchPage" min-width="500px" max-width="800px" />
*/

export interface Props {
  width?: string | false // 50vw, 768px, 80%
  minWidth?: string | false
  maxWidth?: string | false
  /** Place the sections above each other on narrow screens. On by default. */
  stacked?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  width: false,
  minWidth: false,
  maxWidth: false,
  stacked: true
})

const computedStyle = computed<CSSProperties>(() => {
  const style: CSSProperties = {
    width: props.width || '100%'
  }
  if (props.minWidth) {
    style.minWidth = props.minWidth
  }
  if (props.maxWidth) {
    style.maxWidth = props.maxWidth
  }
  return style
})
</script>

<style scoped lang="scss">
main {
  height: 100%;
  width: 100%;
  display: flex;
  margin: 0 auto; // center if width is not 100% of viewport
}

@media (max-width: 767.98px) {
  main.stacked {
    flex-direction: column;
    overflow: hidden auto;

    // Let the main section shrink so that its body scrolls within the screen.
    > :deep(.i-layout-section) {
      min-height: 0;
      width: 100%;
      max-width: none !important;
    }

    // Keep some of the main section below a tall sidebar. The page scrolls if they do not fit.
    > :deep(.i-layout-section.border-left:not(.stacked-sidebar)) {
      min-height: 30%;
    }

    // Older pages have a plain list instead of a sidebar section.
    > :deep(.List) {
      position: relative;
      flex: 0 0 40%;
      width: 100% !important;
      border-bottom: 1px solid #c6ccd2;
    }
  }
}
</style>
