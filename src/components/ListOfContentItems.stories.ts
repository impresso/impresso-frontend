import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { delay, http, HttpResponse } from 'msw'
import ListOfContentItems from './ListOfContentItems.vue'

const meta = {
  component: ListOfContentItems,
  args: {
    listFilters: [{ type: 'collection', q: 'user-collection-123' }],
    listIsEmptyMessage: 'No items in this collection.'
  },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/content-items', () =>
          HttpResponse.json({ data: [], pagination: { total: 0, offset: 0, limit: 12 } })
        )
      ]
    }
  }
} satisfies Meta<typeof ListOfContentItems>

export default meta
type Story = StoryObj<typeof meta>
export const Empty: Story = {}
export const Loading: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/content-items', async () => {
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
        http.get('/api/content-items', () =>
          HttpResponse.json({ message: 'Unable to load items' }, { status: 500 })
        )
      ]
    }
  }
}
