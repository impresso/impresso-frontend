import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { http, HttpResponse } from 'msw'
import { onUnmounted, provide } from 'vue'
import { createMemoryHistory, createRouter, routeLocationKey, routerKey } from 'vue-router'
import type { ImpressoGlobalMetadata } from '@/models/ImpressoMetadata'
import FaqPage from './FaqPage.vue'

const question = 'What is the difference between SUM and %?'
const chart =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="#eee"/><circle cx="200" cy="100" r="90" fill="#ffeb78"/></svg>'
  )
const faq = [
  {
    id: 'relative-vs-absolute-year-graph',
    title: question,
    summary: 'SUM counts matching items. % gives their share of all items.',
    description: [
      '<table class="table table-sm"><thead><tr><th>Year</th><th>Matching items</th><th>All indexed items</th><th>Percentage</th></tr></thead><tbody><tr><td>1918</td><td>200</td><td>10,000</td><td>2%</td></tr></tbody></table>',
      '<p>https://example.org/averylongunbrokenidentifierthatshouldwrapwithintheanswercolumnonphones</p>',
      `<img alt="Example chart" src="${chart}" style="width: 400px; height: 200px">`
    ]
  }
]

const meta = {
  component: FaqPage,
  parameters: {
    layout: 'fullscreen',
    msw: {
      handlers: [
        http.get(import.meta.env.VITE_FAQ_JSON_URL, () =>
          HttpResponse.json({ en: { groups: [{ title: 'Search Features', faq }] } })
        )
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
      provide(routerKey, router)
      provide(routeLocationKey, router.currentRoute.value)
      const env = window as ImpressoGlobalMetadata
      const previous = env.impressoApiVersion
      env.impressoApiVersion = { version: '1.0', branch: 'test', revision: '1234567' }
      onUnmounted(() => {
        env.impressoApiVersion = previous
      })
    },
    template: '<div style="height: 100vh"><FaqPage /></div>'
  })
} satisfies Meta<typeof FaqPage>

export default meta
type Story = StoryObj<typeof meta>

export const NarrowScreen: Story = {
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas }) => {
    const image = await canvas.findByRole('img', { name: 'Example chart' })
    const pane = image.closest('#faq-items')!.parentElement!
    await expect(pane.scrollWidth).toBeLessThanOrEqual(pane.clientWidth)
    await expect(Math.abs(image.clientWidth - image.clientHeight * 2)).toBeLessThanOrEqual(1)
    await expect(image.clientWidth).toBeGreaterThan(0)
    await expect(image.clientWidth).toBeLessThanOrEqual(image.parentElement!.clientWidth)
    const table = canvas.getByRole('table')
    await expect(table.scrollWidth).toBeLessThanOrEqual(table.parentElement!.clientWidth)
  }
}
