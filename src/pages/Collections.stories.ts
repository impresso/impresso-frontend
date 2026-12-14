import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { vueRouter } from 'storybook-vue3-router'
import Collections from './Collections.vue'

const meta = {
  component: Collections,
  decorators: [
    vueRouter(
      [
        { path: '/collections', name: 'collections', component: { template: '<div />' } },
        {
          path: '/collections/:collection_id',
          name: 'collection',
          component: { template: '<div />' }
        }
      ],
      { initialRoute: '/collections' }
    )
  ],
  parameters: {
    msw: {
      handlers: [
        http.get('/api/collections', () =>
          HttpResponse.json({ data: [], pagination: { total: 0, offset: 0, limit: 10 } })
        )
      ]
    }
  }
} satisfies Meta<typeof Collections>
export default meta
type Story = StoryObj<typeof meta>
export const Empty: Story = {}
