import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect } from 'storybook/test'
import { getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { MockContentItemPublicDomain } from '.storybook/mockData/contentItems'
import { deserializeFilters, serializeFilters } from '@/logic/filters'
import { CommonQueryParameters } from '@/router/util'
import { Routes } from '@/router/routes'
import pinia from '@/plugins/pinia'
import { useSearchQueriesStore } from '@/stores/searchQueries'
import IssuePage from './IssuePage.vue'

const { issueId } = MockContentItemPublicDomain
const { viewer, overview } = Routes.issuePage.children

let router: ReturnType<typeof createRouter>

const meta = {
  component: IssuePage,
  render: () => ({
    setup() {
      const component = { template: '<div />' }
      router = createRouter({
        history: createMemoryHistory(),
        routes: [
          {
            path: Routes.issuePage.path,
            name: Routes.issuePage.name,
            component: IssuePage,
            children: [
              { ...viewer, component },
              { ...overview, component }
            ]
          },
          { path: '/search', name: 'search', component },
          { path: '/content-item/:content_item_id', name: 'contentItem', component },
          { path: '/:catchAll(.*)', component }
        ]
      })
      getCurrentInstance()!.appContext.app.use(router)
      void router.push({ name: viewer.name, params: { issue_id: issueId } })
    },
    template: '<div style="height: 90vh"><router-view /></div>'
  }),
  beforeEach: () => {
    const store = useSearchQueriesStore(pinia)
    const previous = store.entries
    store.entries = []
    store.recordHash(serializeFilters([{ type: 'language', q: ['fr'] }]))
    return () => {
      store.entries = previous
    }
  },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/content-items', () =>
          HttpResponse.json({
            data: [MockContentItemPublicDomain],
            pagination: { total: 1, limit: 10, offset: 0 }
          })
        )
      ]
    }
  }
} satisfies Meta<typeof IssuePage>

export default meta
type Story = StoryObj<typeof meta>

const searchFilters = () =>
  deserializeFilters(router.currentRoute.value.query[CommonQueryParameters.SearchFilters]).map(
    ({ type }) => type
  )

/** The issue opens in the search page as a filter. */
export const OpenInSearch: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByRole('heading', { name: issueId })).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: /open in search page/i }))
    await userEvent.click(await canvas.findByText('Explore in search page'))
    await expect(router.currentRoute.value.name).toBe('search')
    await expect(searchFilters()).toEqual(['issue'])
  }
}

/** The issue is added to the filters of the latest search. */
export const AddToCurrentSearch: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /open in search page/i }))
    await userEvent.click(await canvas.findByText('Add to your current search'))
    await expect(router.currentRoute.value.name).toBe('search')
    await expect(searchFilters()).toEqual(['language', 'issue'])
  }
}

/** The page with the button, before any interaction. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: /open in search page/i })).toBeVisible()
  }
}
