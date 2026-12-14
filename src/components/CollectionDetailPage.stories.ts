import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect } from 'storybook/test'
import { vueRouter } from 'storybook-vue3-router'
import CollectionDetailPage from './CollectionDetailPage.vue'
import { deserializeFilters } from '@/logic/filters'

const collectionId = 'user-collection-123'

const meta = {
  component: CollectionDetailPage,
  decorators: [
    vueRouter(
      [
        { path: '/collections', name: 'collections', component: { template: '<div />' } },
        { path: '/collections/:collection_id', name: 'collection', component: { template: '<div />' } },
        { path: '/compare', name: 'compare', component: { template: '<div />' } },
        { path: '/search', name: 'search', component: { template: '<div />' } }
      ],
      { initialRoute: `/collections/${collectionId}?tab=articles` }
    )
  ],
  parameters: {
    layout: 'fullscreen',
    msw: {
      handlers: [
        http.get('/api/collections/:id', ({ params }) =>
          HttpResponse.json({
            id: params.id,
            title: 'My collection',
            description: 'A collection of historical articles',
            accessLevel: 'private',
            createdAt: '2024-01-01T00:00:00Z',
            updatedAt: '2024-01-15T00:00:00Z',
            totalItems: 0
          })
        ),
        http.get('/api/content-items', () =>
          HttpResponse.json({ data: [], pagination: { total: 0, offset: 0, limit: 10 } })
        )
      ]
    }
  }
} satisfies Meta<typeof CollectionDetailPage>

export default meta
type Story = StoryObj<typeof meta>

export const EmptyCollection: Story = {
  play: async ({ canvas }) => {
    const link = await canvas.findByRole('link', { name: /open in search page/i })
    const url = new URL(link.getAttribute('href')!, window.location.origin)
    await expect(url.pathname).toBe('/search')
    await expect(deserializeFilters(url.searchParams.get('sq'))).toMatchObject([
      { type: 'collection', q: collectionId }
    ])
  }
}
