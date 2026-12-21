import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, waitFor } from 'storybook/test'
import { http, HttpResponse } from 'msw'
import { onUnmounted, provide, shallowReactive } from 'vue'
import { createMemoryHistory, createRouter, routeLocationKey, routerKey } from 'vue-router'
import type { ImpressoGlobalMetadata } from '@/models/ImpressoMetadata'
import FaqPage from './FaqPage.vue'

const groups = ['Search', 'Collections', 'Text reuse'].map(title => ({
  title,
  faq: Array.from({ length: 12 }, (_, index) => ({
    id: title.toLowerCase().replace(' ', '-') + '-' + index,
    title: title + ' question ' + (index + 1),
    summary: 'Select another question or scroll through the answers.',
    description:
      '<p style="min-height: 35vh">The current question stays visible in the sidebar.</p>'
  }))
}))

const meta = {
  title: 'Pages/FaqPage',
  component: FaqPage,
  parameters: {
    layout: 'fullscreen',
    msw: {
      handlers: [
        http.get(import.meta.env.VITE_FAQ_JSON_URL, () => HttpResponse.json({ en: { groups } }))
      ]
    }
  },
  render: () => ({
    components: { FaqPage },
    setup() {
      const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/', name: 'faq', component: FaqPage }]
      })
      const route = shallowReactive({ ...router.currentRoute.value, hash: '#collections-5' })
      provide(routerKey, router)
      provide(routeLocationKey, route)
      const syncHash = () => {
        route.hash = window.location.hash
      }
      window.addEventListener('hashchange', syncHash)
      const env = window as ImpressoGlobalMetadata
      const previous = env.impressoApiVersion
      env.impressoApiVersion = { version: '1.0', branch: 'test', revision: '1234567' }
      onUnmounted(() => {
        window.removeEventListener('hashchange', syncHash)
        env.impressoApiVersion = previous
      })
    },
    template: '<div style="height: 100vh"><FaqPage /></div>'
  })
} satisfies Meta<typeof FaqPage>

export default meta
type Story = StoryObj<typeof meta>

export const DirectLink: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(canvasElement.querySelector('[aria-current="location"]')).toHaveAttribute(
        'href',
        '#collections-5'
      )
    )
  }
}

export const ManualScroll: Story = {
  play: async context => {
    await DirectLink.play?.(context)
    const { canvasElement } = context
    const heading = canvasElement.querySelector('#text-reuse-8')!
    heading.scrollIntoView({ behavior: 'instant' })
    await waitFor(() =>
      expect(canvasElement.querySelector('[aria-current="location"]')).toHaveAttribute(
        'href',
        '#text-reuse-8'
      )
    )
  }
}
