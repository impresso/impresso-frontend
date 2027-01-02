<template>
  <nav class="FaqNavigation" :aria-label="$t('label')">
    <ol v-if="results" class="list-unstyled p-3 px-xl-4">
      <li v-for="result in results" :key="result.id" class="mb-3">
        <a
          :href="'#' + result.id"
          class="text-decoration-none"
          :aria-current="activeId === result.id ? 'location' : undefined"
          @click.exact="emit('jump', $event, result.id)"
          >{{ result.label }}</a
        >
        <div class="small text-muted">{{ result.path }}</div>
        <div v-if="result.excerpt.length" class="small">
          <template v-for="(part, i) in result.excerpt" :key="i">
            <mark v-if="i % 2">{{ part }}</mark>
            <template v-else>{{ part }}</template>
          </template>
        </div>
      </li>
      <li v-if="!results.length" class="text-muted">{{ $t('noResults') }}</li>
    </ol>
    <template v-else>
      <section v-for="section in sections" :key="section.id">
        <p
          class="faq-toc-title font-weight-bold position-sticky top-0 bg-light z-index-1 border-bottom m-0 py-3 px-3 px-xl-4"
        >
          {{ section.title }}
        </p>
        <div class="p-3 px-xl-4">
          <template v-for="(group, i) in section.groups" :key="i">
            <p v-if="group.title" class="faq-toc-group small-caps mb-2">{{ group.title }}</p>
            <ul class="list-unstyled mb-3">
              <li v-for="link in group.links" :key="link.target" class="mb-2">
                <a
                  :href="'#' + link.target"
                  class="text-decoration-none"
                  :aria-current="
                    !link.shortcut && activeId === link.target ? 'location' : undefined
                  "
                  @click.exact="emit('jump', $event, link.target)"
                  >{{ link.label }}<span v-if="link.shortcut" aria-hidden="true"> →</span></a
                >
              </li>
            </ul>
          </template>
        </div>
      </section>
    </template>
  </nav>
</template>

<script setup lang="ts">
import type { FaqSearchResult } from '@/logic/faqSearch'
import type { FaqSection } from '@/logic/faqStructure'

/** Table of contents of the FAQ, or the results of a search in it. */
export interface FaqNavigationProps {
  sections: FaqSection[]
  /** Replaces the table of contents while searching. */
  results?: FaqSearchResult[]
  /** Id of the question being read. */
  activeId?: string
}

defineProps<FaqNavigationProps>()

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

mark {
  padding: 0;
  background: var(--impresso-color-yellow);
}
</style>

<i18n lang="json">
{
  "en": {
    "label": "Questions",
    "noResults": "Try fewer or different words."
  }
}
</i18n>
