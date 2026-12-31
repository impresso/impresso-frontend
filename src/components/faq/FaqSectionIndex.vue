<template>
  <nav class="FaqSectionIndex py-3" :aria-label="$t('sections')">
    <p class="small-caps-bold mb-2">{{ $t('sections') }}</p>
    <ol class="list-unstyled border-left m-0">
      <li v-for="section in sections" :key="section.id">
        <a
          :href="'#' + section.id"
          class="d-block text-decoration-none py-1 px-3"
          :aria-current="activeId === section.id ? 'location' : undefined"
          @click.exact="emit('jump', $event, section.id)"
          >{{ section.title }}</a
        >
      </li>
    </ol>
  </nav>
</template>

<script setup lang="ts">
import type { FaqSection } from '@/logic/faqStructure'

/** Links to the sections of the FAQ, shown next to the answers on wide screens. */
export interface FaqSectionIndexProps {
  sections: Pick<FaqSection, 'id' | 'title'>[]
  /** Id of the section being read. */
  activeId?: string
}

defineProps<FaqSectionIndexProps>()

const emit = defineEmits<{
  /** A link was clicked. The link itself changes the fragment of the address. */
  jump: [event: MouseEvent, id: string]
}>()
</script>

<style scoped lang="scss">
a[aria-current='location'] {
  background: var(--impresso-color-yellow-alpha-50);
  box-shadow: -4px 0 var(--impresso-color-yellow);
}
</style>

<i18n lang="json">
{
  "en": {
    "sections": "Sections"
  }
}
</i18n>
