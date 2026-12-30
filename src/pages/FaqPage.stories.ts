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
      const previous = env.impressoInfo
      const repo = (version: string, name: string) => ({
        version,
        revision: '1234567',
        branch: 'test',
        gitRepoUrl: `https://github.com/impresso/${name}`,
        gitCommitUrl: `https://github.com/impresso/${name}/commit/1234567`,
        gitCommitUrlLabel: `impresso/${name}`
      })
      env.impressoInfo = {
        frontend: repo('1.0', 'impresso-frontend'),
        middleLayer: repo('1.0', 'impresso-middle-layer'),
        project: { repoUrl: 'https://github.com/impresso', repoUrlLabel: 'impresso' }
      }
      onUnmounted(() => {
        window.removeEventListener('hashchange', syncHash)
        env.impressoInfo = previous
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

export const VersionSection: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('link', { name: '1.0' })).toHaveLength(2)
  }
}

export const NarrowTableOfContents: Story = {
  name: 'Narrow Screen: Table of Contents',
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const toggle = await canvas.findByRole('button', { name: 'Table of Contents' })
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(toggle)
    await userEvent.click(await canvas.findByRole('link', { name: 'Text reuse question 9' }))
    await waitFor(() => expect(toggle).toHaveAttribute('aria-expanded', 'false'))
    await waitFor(() =>
      expect(canvasElement.querySelector('[aria-current="location"]')).toHaveAttribute(
        'href',
        '#text-reuse-8'
      )
    )
  }
}

const chart =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="#eee"/><circle cx="200" cy="100" r="90" fill="#ffeb78"/></svg>'
  )
const wideContent = {
  title: 'Search Features',
  faq: [
    {
      id: 'relative-vs-absolute-year-graph',
      title: 'What is the difference between SUM and %?',
      summary: 'SUM counts matching items. % gives their share of all items.',
      description: [
        '<table class="table table-sm"><thead><tr><th>Year</th><th>Matching items</th><th>All indexed items</th><th>Percentage</th></tr></thead><tbody><tr><td>1918</td><td>200</td><td>10,000</td><td>2%</td></tr></tbody></table>',
        '<p>https://example.org/averylongunbrokenidentifierthatshouldwrapwithintheanswercolumnonphones</p>',
        // The published feed supplies the responsive image styles.
        `<img alt="Example chart" src="${chart}" style="width: 400px; max-width: 100%; height: auto; aspect-ratio: 400 / 200;">`
      ]
    }
  ]
}

export const NarrowScreen: Story = {
  globals: { viewport: { value: 'mobile1' } },
  parameters: {
    msw: {
      handlers: [
        http.get(import.meta.env.VITE_FAQ_JSON_URL, () =>
          HttpResponse.json({ en: { groups: [wideContent] } })
        )
      ]
    }
  },
  play: async ({ canvas }) => {
    const table = await canvas.findByRole('table')
    const pane = table.closest('#faq-items')!.parentElement!
    await expect(pane.scrollWidth).toBeLessThanOrEqual(pane.clientWidth)
    await expect(table.offsetWidth).toBeLessThanOrEqual(table.parentElement!.clientWidth)
    // Words stay whole: the year is on a single line.
    const year = document.createRange()
    year.selectNodeContents(canvas.getByRole('cell', { name: '1918' }))
    await expect(year.getClientRects()).toHaveLength(1)
  }
}
