import { http, HttpResponse } from 'msw'
import { getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

const faq = [
  {
    id: 'what-is-the-difference-between-a-mention-and-a-linked-entity',
    title: 'What is the difference between a mention and a linked entity?',
    summary:
      'A mention is an occurrence of a name in a text. A linked entity is the particular person, place or organisation that the system has associated with that mention. Several mentions can refer to the same entity.',
    description: ['Full answer']
  },
  {
    id: 'how-are-topic-labels-generated',
    title: 'How are topic labels generated, and how reliable are they?',
    summary:
      'Impresso uses generative AI to suggest a label for each topic based on its characteristic words. A label can help you find relevant material, but it may be misleading. Check the words and read several associated documents before drawing conclusions.',
    description: ['Full answer']
  }
]

export const textAnalysisHelp = http.get(import.meta.env.VITE_FAQ_JSON_URL, () =>
  HttpResponse.json({ en: { groups: [{ title: 'Text analysis', faq }] } })
)

export function installHelpRouter() {
  const component = { template: '<div />' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component },
      { path: '/faq', name: 'faq', component },
      { path: '/search', name: 'search', component },
      { path: '/topics/:topic_id', name: 'topicOverview', component },
      { path: '/topics/:topic_id/content-items', name: 'topicContentItems', component },
      { path: '/topics/:topic_id/metadata', name: 'topicMetadata', component }
    ]
  })
  getCurrentInstance()!.appContext.app.use(router)
  return router
}
