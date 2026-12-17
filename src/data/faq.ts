import { computed, ref } from 'vue'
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

export interface FAQContent {
  groups: FAQGroup[]
}

const faqContent = ref<Record<string, FAQContent> | null>(null)
let loadPromise: Promise<void> | null = null

// Loads the FAQ contents once from VITE_FAQ_JSON_URL and shares the result across components.
export const loadFaqContent = (): Promise<void> => {
  if (!loadPromise) {
    loadPromise = (async () => {
      const url = import.meta.env.VITE_FAQ_JSON_URL
      if (!url) {
        console.warn('[data/faq] loadFaqContent - VITE_FAQ_JSON_URL is empty. Aborting fetch.')
        return
      }
      try {
        const response = await axios.get(url)
        faqContent.value = response.data
      } catch (error) {
        console.error('[data/faq] loadFaqContent failed:', url, error)
        loadPromise = null
      }
    })()
  }
  return loadPromise
}

export const FaqContent = computed(() => faqContent.value)

// flatten down the faqContent object to get a dict like {language : { id : <item> } }
export const FaqContentsMap = computed(() => {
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
