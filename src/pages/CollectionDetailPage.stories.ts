import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { delay, http, HttpResponse } from 'msw'
import { expect } from 'storybook/test'
import { vueRouter } from 'storybook-vue3-router'
import { deserializeFilters } from '@/logic/filters'
import CollectionDetailPage from './CollectionDetailPage.vue'
import pinia from '@/plugins/pinia'
import { useUserStore } from '@/stores/user'
import User from '@/models/User'

const collectionId = 'user-collection-123'
const collection = {
  id: collectionId,
  title: 'Historical collection',
  description: 'Articles of interest',
  accessLevel: 'public',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-15T00:00:00Z',
  totalItems: 0
}
const meta = {
  component: CollectionDetailPage,
  decorators: [
    vueRouter(
      [
        { path: '/collections', name: 'collections', component: { template: '<div />' } },
        {
          path: '/collections/:collection_id',
          component: { template: '<router-view />' },
          children: [
            { path: '', name: 'collection', component: { template: '<div />' } },
            {
              path: 'content-items',
              name: 'collectionContentItems',
              component: { template: '<div />' }
            }
          ]
        },
        { path: '/compare', name: 'compare', component: { template: '<div />' } },
        { path: '/search', name: 'search', component: { template: '<div />' } }
      ],
      { initialRoute: `/collections/${collectionId}/content-items` }
    )
  ],
  parameters: {
    layout: 'fullscreen',
    msw: {
      handlers: [
        http.get('/api/collections/:id', () => HttpResponse.json(collection)),
        http.get('/api/search-facets/search', () => HttpResponse.json({ data: [] }))
      ]
    }
  }
} satisfies Meta<typeof CollectionDetailPage>
export default meta
type Story = StoryObj<typeof meta>
export const PublicCollection: Story = {
  play: async ({ canvas }) => {
    const link = await canvas.findByRole('link', { name: /open in search page/i })
    const href = link.getAttribute('href')!
    const url = new URL(
      href.includes('#') ? href.slice(href.indexOf('#') + 1) : href,
      window.location.origin
    )
    await expect(deserializeFilters(url.searchParams.get('sq'))).toMatchObject([
      { type: 'collection', q: collectionId }
    ])
  }
}
export const PrivateCollection: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/collections/:id', () =>
          HttpResponse.json({ ...collection, accessLevel: 'private' })
        )
      ]
    }
  }
}
export const Owner: Story = {
  beforeEach() {
    const userStore = useUserStore(pinia)
    const previous = userStore.userData
    userStore.setUserData(new User({ uid: 'user', username: 'owner' }))
    return () => {
      userStore.setUserData(previous)
    }
  }
}
export const Loading: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/collections/:id', async () => {
          await delay('infinite')
        })
      ]
    }
  }
}
export const ErrorState: Story = {
  name: 'Error',
  parameters: {
    msw: {
      handlers: [
        http.get('/api/collections/:id', () =>
          HttpResponse.json({ message: 'Not found' }, { status: 404 })
        )
      ]
    }
  }
}
