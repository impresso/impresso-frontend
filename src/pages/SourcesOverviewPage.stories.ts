import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, waitFor } from 'storybook/test'
import { getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useSettingsStore } from '@/stores/settings'
import SourcesOverviewPage from './SourcesOverviewPage.vue'

const sources = { JDG: 'Journal de Genève', NZZ: 'Neue Zürcher Zeitung', EXP: "L'Express" }

const meta: Meta<typeof SourcesOverviewPage> = {
  component: SourcesOverviewPage,
  args: { filters: [], filtersWithItems: [] },
  decorators: [
    // The page uses `useRoute`, and its sidebar and menus link to these routes.
    () => ({
      setup() {
        const router = createRouter({
          history: createMemoryHistory(),
          routes: [
            'home',
            'search',
            'searchImages',
            'searchNgrams',
            'sources',
            'faq',
            'newspaper'
          ].map(name => ({ name, path: `/${name}`, component: { template: '<div />' } }))
        })
        getCurrentInstance()!.appContext.app.use(router)
        router.push('/home')
        // The user has already closed the guide, which would cover the page.
        useSettingsStore().showGettingStartedInSourcesOverview = false
      },
      template: '<div class="d-flex" style="height: 100vh"><story /></div>'
    })
  ],
  parameters: {
    layout: 'fullscreen',
    msw: {
      handlers: [
        http.get('/api/search-facets/:index', () => HttpResponse.json({ data: [] })),
        http.get('/api/search-facets/:index/:type', ({ params }) =>
          HttpResponse.json({ type: params.type, numBuckets: 0, buckets: [] })
        ),
        http.get('/api/filters-items', () =>
          HttpResponse.json({
            filtersWithItems: [
              {
                filter: { type: 'mediaSource', q: Object.keys(sources) },
                items: Object.entries(sources).map(([id, name]) => ({
                  id,
                  name,
                  type: 'newspaper'
                }))
              }
            ]
          })
        ),
        http.get('/api/stats/:facet', () => HttpResponse.json({ statistics: { min: 0, max: 1 } })),
        http.get('/api/stats', () =>
          HttpResponse.json({
            items: [1900, 1901, 1902, 1903].map(year => ({
              domain: `${year}-01-01`,
              value: {
                count: 300,
                items: Object.keys(sources).map(term => ({ term, count: 100 }))
              }
            })),
            itemsDictionary: sources,
            meta: { resolution: 'year' }
          })
        )
      ]
    }
  }
}

export default meta
type Story = StoryObj<typeof meta>

/** The settings are closed at first, so that they do not cover the order of the sources. */
export const SettingsClosed: Story = {
  play: async ({ canvas }) => {
    const settings = await canvas.findByRole('button', { name: 'Visualisation Settings' })
    await expect(settings).toHaveAttribute('aria-expanded', 'false')

    // The button is the topmost element at its position: nothing covers it.
    const order = canvas.getByRole('button', { name: 'First date (oldest first)' })
    await waitFor(() => {
      const { left, top, width, height } = order.getBoundingClientRect()
      const topmost = document.elementFromPoint(left + width / 2, top + height / 2)
      expect(order.contains(topmost)).toBe(true)
    })
  }
}

export const SettingsOpen: Story = {
  play: async context => {
    await SettingsClosed.play!(context)
    const { canvas, userEvent } = context
    const settings = canvas.getByRole('button', { name: 'Visualisation Settings' })
    await userEvent.click(settings)
    await expect(settings).toHaveAttribute('aria-expanded', 'true')
    await expect(canvas.getByRole('button', { name: 'Reset visualisation settings' })).toBeVisible()
  }
}
