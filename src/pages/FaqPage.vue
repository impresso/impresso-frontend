<template>
  <i-layout class="FaqPage">
    <i-layout-section>
      <template v-slot:header>
        <b-tabs pills class="mx-2 pt-2">
          <template v-slot:tabs-end>
            <b-nav-item :to="{ name: 'faq' }" class="active" active-class="none">
              <span v-html="$t('tableOfContents')"></span>
            </b-nav-item>
          </template>
        </b-tabs>
      </template>
      <nav ref="toc" class="faq-toc mt-2">
        <ul class="list-unstyled">
          <li v-for="section in sections" :key="section.id">
            <p
              class="font-weight-bold d-block position-sticky top-0 bg-light z-index-1 border-bottom py-3 px-3 px-xl-4"
            >
              {{ section.title }}
            </p>
            <ul class="list-unstyled p-3 px-xl-4">
              <li class="mb-2" v-for="paragraph in section.paragraphs" :key="paragraph.id">
                <a
                  :href="'#' + paragraph.id"
                  class="text-decoration-none"
                  :aria-current="activeId === paragraph.id ? 'location' : undefined"
                  @click.exact="repeatJump($event, paragraph.id)"
                >
                  {{ paragraph.title }}
                </a>
              </li>
            </ul>
          </li>
          <li>
            <p
              class="font-weight-bold d-block position-sticky top-0 bg-light z-index-1 border-bottom py-3 px-3 px-xl-4"
            >
              {{ $t('title.version') }}
            </p>
            <ul class="list-unstyled p-3 px-xl-4">
              <li class="mb-2">
                <a
                  href="#version-of-impresso"
                  class="text-decoration-none"
                  :aria-current="activeId === 'version-of-impresso' ? 'location' : undefined"
                  @click.exact="repeatJump($event, 'version-of-impresso')"
                >
                  {{ $t('title.whichVersion') }}
                </a>
              </li>
            </ul>
          </li>
        </ul>
      </nav>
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
      <div ref="items" id="faq-items" class="container ml-0 ms-0 px-3 px-xl-5">
        <section v-for="(section, i) in sections" :key="i" class="mbFre-5">
          <div class="row position-sticky top-0 bg-light z-index-1 border-bottom py-3">
            <h2 class="col-12 small-caps-bold m-0">{{ section.title }}</h2>
          </div>

          <div v-for="(paragraph, j) in section.paragraphs" :key="j" class="row mb-3">
            <div class="col-12">
              <h3
                :id="paragraph.id"
                class="faq-question sans pt-4 font-size-inherit font-weight-bold"
              >
                <span>{{ paragraph.title }}</span>
              </h3>
              <p v-html="paragraph.summary" />
              <div v-responsive-images v-html="paragraph.description" />
            </div>
          </div>
        </section>
        <section>
          <div class="row position-sticky top-0 bg-light z-index-1 border-bottom py-3">
            <h2 class="col-12 small-caps-bold m-0">{{ $t('title.version') }}</h2>
          </div>
          <div class="row mb-3">
            <div class="col-12">
              <h3
                id="version-of-impresso"
                class="faq-question sans pt-4 font-size-inherit font-weight-bold"
              >
                <span>{{ $t('title.whichVersion') }}</span>
              </h3>
              <p>{{ $t('summary.version') }}</p>
              <div>
                <p v-for="line in versionLines" :key="line.nameKey" class="mb-1">
                  <span
                    v-html="
                      $t('versionLine', {
                        name: $t(line.nameKey),
                        version: line.version,
                        revision: line.revision,
                        branch: line.branch
                      })
                    "
                  />
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </i-layout-section>
  </i-layout>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useSettingsStore } from '@/stores/settings'
import { CollapsibleParagraph as Paragraph } from '@/models/CollapsibleParagraph'
import { useFaqContent } from '@/composables/useFaqContent'

// Types
interface ApiVersion {
  version: string
  revision: string
  branch: string
}

// Composables
const route = useRoute()
const settingsStore = useSettingsStore()
const { faqContent, loadFaqContent } = useFaqContent()

// The feed specifies both dimensions in pixels. Reserve the same ratio before
// loading, even when the answer column is narrower than the supplied width.
function vResponsiveImages(container: HTMLElement) {
  for (const image of container.querySelectorAll('img')) {
    const { width, height } = image.style
    if (width.endsWith('px') && height.endsWith('px')) {
      image.style.aspectRatio = `auto ${parseFloat(width)} / ${parseFloat(height)}`
      image.style.height = 'auto'
    }
  }
}

// Helper functions
const commitLink = (repo: string, revision: string): string =>
  `<a href="https://github.com/impresso/${repo}/commit/${revision}" target="_blank">${revision}</a>`

const versionLines = computed(() => {
  const apiVersion = (window as any).impressoApiVersion as ApiVersion | undefined
  return [
    {
      nameKey: 'webAppName',
      version: import.meta.env.VITE_VERSION,
      revision: commitLink('impresso-frontend', import.meta.env.VITE_GIT_REVISION),
      branch: import.meta.env.VITE_GIT_BRANCH
    },
    ...(apiVersion
      ? [
          {
            nameKey: 'apiName',
            version: apiVersion.version,
            revision: commitLink('impresso-middle-layer', apiVersion.revision),
            branch: apiVersion.branch
          }
        ]
      : [])
  ]
})

const activeLanguageCode = computed<string>(() => {
  return settingsStore.language_code
})

const sections = computed(() => {
  const content = faqContent.value?.[activeLanguageCode.value]
  if (!content) {
    return []
  }
  return content.groups.map(g => {
    return new Paragraph({
      id: g.title,
      title: g.title,
      paragraphs: g.faq.map(f => {
        return new Paragraph({
          id: f.id,
          title: f.title,
          summary: f.summary,
          description: Array.isArray(f.description) ? f.description.join('<br/>') : f.description
        })
      })
    })
  })
})

const items = ref<HTMLElement>()
const toc = ref<HTMLElement>()
const activeId = ref('')
let jumpPosition: number | undefined
let highlight: Animation | undefined

function revealActiveLink() {
  const pane = toc.value?.parentElement
  const link = toc.value?.querySelector<HTMLElement>('[aria-current="location"]')
  if (!pane || !link) return

  // Scroll only the sidebar, allowing for its sticky group title.
  const bounds = pane.getBoundingClientRect()
  const titleHeight =
    link.closest('ul')?.previousElementSibling?.getBoundingClientRect().height ?? 0
  const rect = link.getBoundingClientRect()
  if (rect.top < bounds.top + titleHeight || rect.bottom > bounds.bottom) {
    pane.scrollTop += rect.top - bounds.top - (pane.clientHeight - rect.height) / 2
  }
}

watch(activeId, revealActiveLink, { flush: 'post' })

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

function scrollToAnswer() {
  const heading = route.hash && document.getElementById(route.hash.slice(1))
  if (!heading || !items.value?.contains(heading)) {
    trackReadingPosition()
    return
  }
  heading.scrollIntoView({ behavior: 'instant' })
  // Keep the chosen answer active when scrolling is clamped at the end.
  jumpPosition = items.value.parentElement?.scrollTop
  if (activeId.value === heading.id) revealActiveLink()
  activeId.value = heading.id

  highlight?.cancel()
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  highlight = heading
    .querySelector('span')
    ?.animate(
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
  if (route.hash === '#' + id) {
    event.preventDefault()
    scrollToAnswer()
  }
}

onMounted(async () => {
  await loadFaqContent()
  // Font swaps can rewrap many lines above a deep link on narrow screens.
  if (route.hash) await document.fonts.ready
  await nextTick()
  scrollToAnswer()
})

// Back and Forward can change the fragment without remounting the FAQ.
watch(() => route.hash, scrollToAnswer, { flush: 'post' })
</script>

<style lang="scss">
.FaqPage .faq-toc a[aria-current='location'] {
  background: var(--impresso-color-yellow-alpha-50);
  box-shadow: -4px 0 var(--impresso-color-yellow);
}

.FaqPage .faq-question {
  scroll-margin-top: 50px;
}

.FaqPage img {
  border: 1px solid var(--impresso-color-black-alpha-50, #dee2e6);
  box-shadow: var(--bs-box-shadow-sm, 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075));
  border-radius: var(--impresso-border-radius-sm, 0.25rem);
}
#faq-items {
  overflow-wrap: anywhere;

  img {
    max-width: 100%;
  }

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
    "title": {
      "faq": "Impresso Web App Documentation",
      "version": "Version",
      "whichVersion": "Which version of Impresso am I using?"
    },
    "summary": {
      "version": "Version of the web application and API. Use this to report issues."
    },
    "webAppName": "Web App",
    "apiName": "API",
    "versionLine": "{name}: v{version}, revision {revision}, \"{branch}\" branch."
  }
}
</i18n>
