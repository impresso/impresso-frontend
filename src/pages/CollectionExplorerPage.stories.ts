import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { vueRouter } from 'storybook-vue3-router'
import CollectionExplorerPage from './CollectionExplorerPage.vue'
import pinia from '@/plugins/pinia'
import { useUserStore } from '@/stores/user'
import User from '@/models/User'

const meta = {
  component: CollectionExplorerPage,
  decorators: [
    vueRouter(
      [
        {
          path: '/collections',
          component: { template: '<router-view />' },
          children: [
            { path: '', name: 'collections', component: { template: '<div />' } },
            {
              path: '_all/views/content-items',
              name: 'collectionsContentItems',
              component: { template: '<div />' }
            }
          ]
        }
      ],
      { initialRoute: '/collections' }
    )
  ],
  parameters: {
    msw: {
      handlers: [http.get('/api/search-facets/search', () => HttpResponse.json({ data: [] }))]
    }
  }
} satisfies Meta<typeof CollectionExplorerPage>
export default meta
type Story = StoryObj<typeof meta>
export const Overview: Story = {
  beforeEach() {
    const store = useUserStore(pinia)
    const previous = store.userData
    store.setUserData(new User({ uid: 'user' }))
    return () => {
      store.setUserData(previous)
    }
  }
}
export const MissingUser: Story = {
  beforeEach() {
    const store = useUserStore(pinia)
    const previous = store.userData
    store.setUserData(false)
    return () => {
      store.setUserData(previous)
    }
  }
}
