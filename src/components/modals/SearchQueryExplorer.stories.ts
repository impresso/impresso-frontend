import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect } from 'storybook/test'
import { getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { MockContentItemPublicDomain } from '.storybook/mockData/contentItems'
import { deserializeFilters } from '@/logic/filters'
import SearchQueryExplorer from './SearchQueryExplorer.vue'

const component = { template: '<div />' }
const router = createRouter({
  history: createMemoryHistory(),
  // The results link to these routes.
  routes: [
    { path: '/', component },
    { path: '/search', name: 'search', component },
    { path: '/issue/:issueUid?', name: 'issue-viewer', component },
    { path: '/newspapers/:newspaper_uid', name: 'newspaper', component }
  ]
})

const filters = [{ type: 'string', q: 'train' }]

const meta = {
  component: SearchQueryExplorer,
  args: { searchQuery: { filters } },
  decorators: [
    () => ({
      setup() {
        getCurrentInstance()!.appContext.app.use(router)
        router.push('/')
      },
      template: '<div style="max-width: 420px"><story /></div>'
    })
  ],
  parameters: {
    msw: {
      handlers: [
        http.get('/api/content-items', () =>
          HttpResponse.json({
            data: [MockContentItemPublicDomain],
            pagination: { total: 42, limit: 1, offset: 0 }
          })
        ),
        http.get('/api/filters-items', () =>
          HttpResponse.json({ filtersWithItems: filters.map(filter => ({ filter, items: [] })) })
        )
      ]
    }
  }
} satisfies Meta<typeof SearchQueryExplorer>

export default meta
type Story = StoryObj<typeof meta>

/** The first result, before any interaction. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Open in Search page' })).toBeVisible()
  }
}

/** The button opens the same search in the search page. */
export const OpenInSearch: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Open in Search page' }))
    await expect(router.currentRoute.value.name).toBe('search')
    await expect(deserializeFilters(router.currentRoute.value.query.sq as string)).toMatchObject(
      filters
    )
  }
}
