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
  render: (_, { parameters }) => ({
    components: { FaqPage },
    setup() {
      const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/', name: 'faq', component: FaqPage }]
      })
      const route = shallowReactive({
        ...router.currentRoute.value,
        hash: parameters.build ? '#version-of-impresso' : '#collections-5'
      })
      provide(routerKey, router)
      provide(routeLocationKey, route)
      const syncHash = () => {
        route.hash = window.location.hash
      }
      window.addEventListener('hashchange', syncHash)
      const env = window as ImpressoGlobalMetadata
      const previous = {
        impressoFrontendVersion: env.impressoFrontendVersion,
        impressoFrontendRevision: env.impressoFrontendRevision,
        impressoApiVersion: env.impressoApiVersion
      }
      Object.assign(env, parameters.build)
      onUnmounted(() => {
        window.removeEventListener('hashchange', syncHash)
        Object.assign(env, previous)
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

export const TaggedRelease: Story = {
  parameters: {
    build: {
      impressoFrontendVersion: 'v3.8.6',
      impressoFrontendRevision: '2f1642ce',
      impressoApiVersion: { version: 'v3.8.2', branch: 'refs/tags/v3.8.2', revision: 'ff53478a' }
    }
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getAllByText('Version')).toHaveLength(2)
    const section = canvasElement.querySelector('#version-of-impresso')!.closest('section')
    await expect(section).toHaveTextContent('Web App v3.8.6')
    await expect(section).toHaveTextContent('API v3.8.2')
    await expect(section).not.toHaveTextContent('refs/tags')
    await expect(canvas.getByRole('link', { name: '2f1642ce' })).toHaveAttribute(
      'href',
      'https://github.com/impresso/impresso-frontend/commit/2f1642ce'
    )
    await expect(canvas.getByRole('link', { name: 'ff53478a' })).toHaveAttribute(
      'href',
      'https://github.com/impresso/impresso-middle-layer/commit/ff53478a'
    )
  }
}

export const DevelopmentBuild: Story = {
  parameters: {
    build: {
      impressoFrontendVersion: 'latest',
      impressoFrontendRevision: '3981cfe0',
      impressoApiVersion: { version: '3.8.2', branch: 'develop', revision: 'ff53478a' }
    }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Web App latest/)).toBeVisible()
    await expect(canvas.getByText(/API v3\.8\.2/)).toBeVisible()
  }
}

export const MissingVersions: Story = {
  parameters: {
    build: {
      impressoFrontendVersion: undefined,
      impressoFrontendRevision: '3981cfe0',
      impressoApiVersion: { version: 'n/a', branch: 'n/a', revision: 'n/a' }
    }
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('link', { name: '3981cfe0' })).toBeVisible()
    await expect(canvas.getByText(/API · Unavailable/)).toBeVisible()
    await expect(
      canvasElement.querySelector('#version-of-impresso')!.closest('section')
    ).not.toHaveTextContent(/undefined|n\/a/)
  }
}
