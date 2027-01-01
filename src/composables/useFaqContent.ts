import { computed, ref, type ComputedRef } from 'vue'
import axios from 'axios'

export interface FAQItem {
  id: string
  title: string
  summary: string
  description: string | string[]
}

export interface FAQGroup {
  title: string
  faq: FAQItem[]
}

export interface FAQNavigationItem {
  /** Id of the question in `groups`. */
  id: string
  /** Short title for the sidebar. */
  label: string
  /** Ids of related questions. */
  related?: string[]
  /** Other wordings under which the search should find the question. */
  aliases?: string[]
  /** An additional link to a question that has its place elsewhere. */
  shortcut?: boolean
  /** Id of an element inside the answer, for shortcuts to a part of it. */
  anchor?: string
}

export interface FAQNavigationSection {
  id: string
  title: string
  intro?: string
  groups: { title?: string; items: FAQNavigationItem[] }[]
}

export interface FAQContent {
  groups: FAQGroup[]
  /** Arranges the questions by task. Feeds without it are shown by `groups`. */
  navigation?: { sections: FAQNavigationSection[] }
}

// Shared across all callers so the FAQ is requested only once.
const faqContent = ref<Record<string, FAQContent> | null>(null)
let loadPromise: Promise<void> | null = null

/**
 * Loads the FAQ contents once from VITE_FAQ_JSON_URL and shares them across components.
 *
 * @example
 * ```typescript
 * const { faqContent, faqContentsMap, loadFaqContent } = useFaqContent()
 * onMounted(() => loadFaqContent())
 * ```
 */
export function useFaqContent(): {
  faqContent: ComputedRef<Record<string, FAQContent> | null>
  faqContentsMap: ComputedRef<Record<string, Record<string, FAQItem>>>
  loadFaqContent: () => Promise<void>
} {
  const loadFaqContent = (): Promise<void> => {
    if (!loadPromise) {
      loadPromise = (async () => {
        const url = import.meta.env.VITE_FAQ_JSON_URL
        if (!url) {
          console.warn(
            '[useFaqContent] loadFaqContent - VITE_FAQ_JSON_URL is empty. Aborting fetch.'
          )
          return
        }
        try {
          const response = await axios.get(url)
          faqContent.value = response.data
          console.log('[useFaqContent] loadFaqContent - FAQ content loaded successfully.')
        } catch (error) {
          console.error('[useFaqContent] loadFaqContent failed:', url, error)
        }
      })()
    }
    return loadPromise
  }

  // flatten down the faqContent object to get a dict like {language : { id : <item> } }
  const faqContentsMap = computed(() => {
    if (!faqContent.value) {
      return {}
    }
    return Object.entries(faqContent.value).reduce(
      (acc, [language, item]) => {
        acc[language] = item.groups.reduce(
          (groupAcc, group) => {
            group.faq.forEach(faq => {
              groupAcc[faq.id] = faq
            })
            return groupAcc
          },
          {} as Record<string, FAQItem>
        )
        return acc
      },
      {} as Record<string, Record<string, FAQItem>>
    )
  })

  return {
    faqContent: computed(() => faqContent.value),
    faqContentsMap,
    loadFaqContent
  }
}
