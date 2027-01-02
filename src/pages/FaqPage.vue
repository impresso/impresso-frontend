<template>
  <i-layout class="FaqPage">
    <i-layout-section
      v-model:stacked-open="tocOpen"
      :stacked-label="$t(results ? 'searchResults' : 'tableOfContents')"
      @keydown.esc="closeTocOnEscape"
    >
      <template v-slot:header>
        <b-tabs pills class="toc-tabs mx-2 pt-2">
          <template v-slot:tabs-end>
            <b-nav-item :to="{ name: 'faq' }" class="active" active-class="none">
              <span v-html="$t('tableOfContents')"></span>
            </b-nav-item>
          </template>
        </b-tabs>
        <div class="p-3 px-xl-4">
          <SearchInput
            ref="input"
            class="flex-grow-1"
            v-model="query"
            :placeholder="$t('search')"
            @keyup="clearOnEscape"
          />
          <p class="small text-muted m-0 mt-2" role="status" :hidden="!results">
            <template v-if="results">{{
              $t('results', { count: results.length, total: questionsCount }, results.length)
            }}</template>
          </p>
        </div>
      </template>
      <FaqNavigation
        ref="navigation"
        :sections="sections"
        :results="results"
        :active-id="activeId"
        @jump="repeatJump"
      />
    </i-layout-section>
    <i-layout-section main @scroll="trackReadingPosition">
      <template v-slot:header>
        <b-navbar class="px-03 px-xl-5">
          <section class="pt-2 pb-1 w-100">
            <span class="label small-caps">{{ $t('help') }}</span>

            <h3 class="mb-1">
              {{ $t('title.faq') }}
            </h3>
          </section>
        </b-navbar>
      </template>
      <div ref="items" id="faq-items" class="px-3 px-xl-5">
        <div class="faq-columns">
          <div class="faq-answers">
            <section
              v-for="section in sections"
              :id="section.id"
              :key="section.id"
              class="faq-section mb-5"
            >
              <div class="position-sticky top-0 bg-light z-index-1 border-bottom py-3">
                <h2 class="small-caps-bold m-0">{{ section.title }}</h2>
              </div>
              <p v-if="section.intro" class="faq-intro mt-3 mb-0 p-3">{{ section.intro }}</p>

              <template v-for="(group, i) in section.groups" :key="i">
                <h3 v-if="group.title && group.entries.length" class="h5 mt-4 mb-0">
                  {{ group.title }}
                </h3>
                <div v-for="entry in group.entries" :key="entry.id" class="mb-3">
                  <component
                    :is="group.title ? 'h4' : 'h3'"
                    :id="entry.id"
                    class="faq-question sans pt-4 font-size-inherit font-weight-bold"
                  >
                    <span>{{ entry.title }}</span>
                  </component>
                  <p v-html="entry.summary" />
                  <ImpressoVersionInfo
                    v-if="entry.id === VersionId && impressoInfo"
                    :frontend="impressoInfo.frontend"
                    :middle-layer="impressoInfo.middleLayer"
                    verbose
                  />
                  <div v-else v-html="toHtml(entry.description)" />
                  <p v-if="entry.related.length" class="faq-related">
                    <span class="label small-caps">{{ $t('related') }}</span>
                    <a
                      v-for="id in entry.related"
                      :key="id"
                      :href="'#' + id"
                      @click.exact="repeatJump($event, id)"
                      >{{ labels.get(id) }}</a
                    >
                  </p>
                </div>
              </template>
            </section>
          </div>
          <FaqSectionIndex
            v-if="hasNavigation"
            class="faq-index"
            :sections="sections"
            :active-id="activeSectionId"
            @jump="repeatJump"
          />
        </div>
      </div>
    </i-layout-section>
  </i-layout>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useSettingsStore } from '@/stores/settings'
import FaqNavigation from '@/components/faq/FaqNavigation.vue'
import FaqSectionIndex from '@/components/faq/FaqSectionIndex.vue'
import ImpressoVersionInfo from '@/components/ImpressoVersionInfo.vue'
import SearchInput from '@/components/modules/SearchInput.vue'
import { buildFaqIndex, searchFaq } from '@/logic/faqSearch'
import { buildFaqSections, type FaqEntry, type FaqSection } from '@/logic/faqStructure'
import { useFaqContent } from '@/composables/useFaqContent'
import type { ImpressoGlobalMetadata } from '@/models/ImpressoMetadata'

// Composables
const route = useRoute()
const settingsStore = useSettingsStore()
const { faqContent, loadFaqContent } = useFaqContent()
// `proxy.$t` keeps setup free of `useI18n`, which needs the i18n plugin in tests.
const { proxy } = getCurrentInstance()!
const t = (key: string): string => proxy!.$t(key)

const { impressoInfo }: ImpressoGlobalMetadata = window

const activeLanguageCode = computed<string>(() => {
  return settingsStore.language_code
})

const VersionId = 'version-of-impresso'
const HelpSectionId = 'section-help-and-troubleshooting'

const toHtml = (description: FaqEntry['description']) =>
  Array.isArray(description) ? description.join('') : description

const content = computed(() => faqContent.value?.[activeLanguageCode.value])
const hasNavigation = computed(() => !!content.value?.navigation)

// The version is the only answer that does not come from the feed.
const versionSection = computed<FaqSection>(() => {
  const label = t('title.whichVersion')
  return {
    id: 'section-version',
    title: t('title.version'),
    groups: [
      {
        title: hasNavigation.value ? t('title.version') : undefined,
        links: [{ target: VersionId, label, shortcut: false }],
        entries: [
          {
            id: VersionId,
            title: label,
            label,
            summary: t('summary.version'),
            description: '',
            related: [],
            aliases: []
          }
        ]
      }
    ]
  }
})

const sections = computed<FaqSection[]>(() => {
  const built = content.value ? buildFaqSections(content.value, t('title.more')) : []
  const help = hasNavigation.value && built.find(({ id }) => id === HelpSectionId)
  if (!help) return [...built, versionSection.value]
  return built.map(section =>
    section === help
      ? { ...help, groups: [...help.groups, ...versionSection.value.groups] }
      : section
  )
})

const entries = computed(() => sections.value.flatMap(s => s.groups.flatMap(g => g.entries)))
const labels = computed(() => new Map(entries.value.map(({ id, label }) => [id, label])))
const questionsCount = computed(() => entries.value.length)

const query = ref('')
const input = ref<InstanceType<typeof SearchInput>>()
const searchIndex = computed(() => buildFaqIndex(sections.value))
const results = computed(() =>
  query.value.trim() ? searchFaq(searchIndex.value, query.value) : undefined
)

function clearOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') query.value = ''
}

/** Narrow screens: close the table of contents, and keep the focus on a visible element. */
function closeTocOnEscape(event: KeyboardEvent) {
  if (!tocOpen.value) return
  tocOpen.value = false
  if (navigation.value?.$el.contains(event.target)) {
    const sidebar = event.currentTarget as HTMLElement
    sidebar.querySelector<HTMLElement>('.stacked-toggle')?.focus()
  }
}

const items = ref<HTMLElement>()
const navigation = ref<InstanceType<typeof FaqNavigation>>()
const activeId = ref('')
// Only narrow screens hide the table of contents.
const tocOpen = ref(false)
const activeSectionId = computed(
  () =>
    sections.value.find(s => s.groups.some(g => g.entries.some(e => e.id === activeId.value)))?.id
)
let jumpPosition: number | undefined
let highlight: Animation | undefined

function revealActiveLink() {
  const nav: HTMLElement | undefined = navigation.value?.$el
  const pane = nav?.parentElement
  const link = nav?.querySelector<HTMLElement>('[aria-current="location"]')
  if (!pane || !link) return

  // Scroll only the sidebar, allowing for its sticky group title.
  const bounds = pane.getBoundingClientRect()
  const titleHeight =
    link.closest('section')?.querySelector('.faq-toc-title')?.getBoundingClientRect().height ?? 0
  const rect = link.getBoundingClientRect()
  if (rect.top < bounds.top + titleHeight || rect.bottom > bounds.bottom) {
    pane.scrollTop += rect.top - bounds.top - (pane.clientHeight - rect.height) / 2
  }
}

// Opening the table of contents or leaving the search shows the current question there.
watch([activeId, tocOpen, () => !results.value], revealActiveLink, { flush: 'post' })

// The results replace the table of contents, which narrow screens keep closed.
watch(query, () => {
  tocOpen.value = !!results.value
})

function trackReadingPosition() {
  const pane = items.value?.parentElement
  if (!pane || !items.value || pane.scrollTop === jumpPosition) return
  jumpPosition = undefined
  const headings = items.value.getElementsByClassName('faq-question')
  if (!headings.length) return

  // A short final answer may never reach the sticky group title.
  if (pane.scrollTop > 0 && pane.scrollTop + pane.clientHeight >= pane.scrollHeight - 1) {
    activeId.value = headings[headings.length - 1].id
    return
  }
  const readingLine = pane.getBoundingClientRect().top + pane.clientHeight * 0.2
  // Find the last heading above the reading line with few layout reads.
  let first = 0
  let last = headings.length - 1
  while (first < last) {
    const mid = Math.ceil((first + last) / 2)
    if (headings[mid].getBoundingClientRect().top <= readingLine) first = mid
    else last = mid - 1
  }
  activeId.value = headings[first].id
}

// A link can also lead to a section, or to a part of an answer.
function findQuestion(target: HTMLElement) {
  if (target.classList.contains('faq-question')) return target
  if (target.classList.contains('faq-section')) {
    return target.querySelector<HTMLElement>('.faq-question')
  }
  const questions = [...items.value!.querySelectorAll<HTMLElement>('.faq-question')]
  return questions
    .filter(q => q.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING)
    .pop()
}

function scrollToAnswer() {
  const heading = route.hash && document.getElementById(route.hash.slice(1))
  if (!heading || !items.value?.contains(heading)) {
    trackReadingPosition()
    return
  }
  heading.scrollIntoView({ behavior: 'instant' })
  // Keep the chosen answer active when scrolling is clamped at the end.
  jumpPosition = items.value.parentElement?.scrollTop
  const question = findQuestion(heading)
  if (!question) return
  if (activeId.value === question.id) revealActiveLink()
  activeId.value = question.id

  highlight?.cancel()
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  highlight = (heading.querySelector('h2, span') ?? heading)?.animate(
    [
      { backgroundColor: 'var(--impresso-color-yellow)' },
      { backgroundColor: 'var(--impresso-color-yellow)', offset: 0.65 },
      { backgroundColor: 'transparent' }
    ],
    { duration: 1600, easing: reducedMotion ? 'steps(1, end)' : 'linear' }
  )
}

// Clicking the current fragment again does not trigger the route watcher.
function repeatJump(event: MouseEvent, id: string) {
  tocOpen.value = false
  if (route.hash === '#' + id) {
    event.preventDefault()
    scrollToAnswer()
  }
}

function focusSearch(event: KeyboardEvent) {
  const target = event.target as HTMLElement
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return
  if (target.isContentEditable || target.closest('input, textarea, select')) return
  event.preventDefault()
  input.value?.focus()
}

onBeforeUnmount(() => window.removeEventListener('keydown', focusSearch))

onMounted(async () => {
  window.addEventListener('keydown', focusSearch)
  await loadFaqContent()
  await nextTick()
  scrollToAnswer()
})

// Back and Forward can change the fragment without remounting the FAQ.
watch(() => route.hash, scrollToAnswer, { flush: 'post' })
</script>

<style lang="scss">
.FaqPage .faq-question,
#faq-items .faq-answers p[id] {
  scroll-margin-top: 50px;
}

// The button that opens the table of contents carries the same label.
@media (max-width: 767.98px) {
  .FaqPage .toc-tabs {
    display: none;
  }
}

#faq-items {
  container-type: inline-size;
}

.FaqPage .faq-answers {
  min-width: 0;
  max-width: 50rem;
}

.FaqPage .faq-intro {
  background: var(--impresso-color-yellow-alpha-50);
}

.FaqPage .faq-related {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.25rem 1rem;
}

/* Only next to answers that keep a comfortable width. */
.FaqPage .faq-index {
  display: none;
}

@container (min-width: 960px) {
  .FaqPage .faq-columns {
    display: grid;
    grid-template-columns: minmax(0, 50rem) 13rem;
    gap: 3rem;
  }

  .FaqPage .faq-index {
    display: block;
    position: sticky;
    top: 0;
    align-self: start;
  }
}

.FaqPage img {
  border: 1px solid var(--impresso-color-black-alpha-50, #dee2e6);
  box-shadow: var(--bs-box-shadow-sm, 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075));
  border-radius: var(--impresso-border-radius-sm, 0.25rem);
}
#faq-items {
  overflow-wrap: anywhere;

  .accordion-toggle {
    cursor: n-resize;
    &.collapsed {
      cursor: s-resize;
      &::before {
        content: '+';
      }
    }
    &::before {
      content: '-';
      position: absolute;
      margin-left: -1em;
      font-size: 1.6em;
      line-height: 0.7;
      color: gray;
    }
  }
  .collapsable-container {
    overflow: hidden;
    max-height: 0;
    transition: max-height 0.3s ease-in-out;

    &.show {
      max-height: 1000px;
      transition: max-height 0.3s ease-in-out;
    }
  }
}

@media (max-width: 767.98px) {
  #faq-items table {
    /* keep words whole and scroll a table that is still too wide */
    display: block;
    overflow-x: auto;
    overflow-wrap: break-word;
    font-size: 0.875rem;

    th,
    td {
      padding: 0.2rem;
    }
  }
}
</style>

<i18n lang="json">
{
  "en": {
    "help": "Documentation",
    "tableOfContents": "Table of Contents",
    "searchResults": "Questions found",
    "search": "Search documentation",
    "results": "No questions found | {count} of {total} questions | {count} of {total} questions",
    "related": "Related",
    "title": {
      "faq": "Impresso Web App Documentation",
      "more": "More questions",
      "version": "Version",
      "whichVersion": "Which version of Impresso am I using?"
    },
    "summary": {
      "version": "Version of the web application and API. Use this to report issues."
    }
  }
}
</i18n>
