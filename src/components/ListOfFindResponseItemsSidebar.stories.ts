import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, waitFor } from 'storybook/test'
import { findDataProvidersHandler, findMediaSourcesHandler } from '.storybook/mswHandlers'
import { dataProviders, mediaSources } from '@/services'
import ListOfFindResponseItemsSidebar from './ListOfFindResponseItemsSidebar.vue'

const OrderByOptions = [
  { value: 'name', label: 'order by name, A-Z' },
  { value: '-name', label: 'order by name, Z-A' }
]

const meta: Meta<typeof ListOfFindResponseItemsSidebar> = {
  component: ListOfFindResponseItemsSidebar,
  args: {
    service: dataProviders,
    title: 'Data Providers',
    searchPlaceholder: 'Search data providers',
    searchButtonLabel: 'Search',
    listIsEmptyMessage: 'No data providers found',
    errorLoadingItemsMessage: 'Unable to load the data providers.'
  },
  render: args => ({
    components: { ListOfFindResponseItemsSidebar },
    setup() {
      return { args }
    },
    template: `
      <i-layout style="height: 600px">
        <ListOfFindResponseItemsSidebar v-bind="args">
          <template #default="{ items }">
            <div
              v-for="item in items"
              :key="item.id"
              class="m-3 p-2 rounded-md border shadow-sm"
            >{{ item.name }}</div>
          </template>
        </ListOfFindResponseItemsSidebar>
        <i-layout-section main width="auto">
          <div class="p-3">The page the sidebar belongs to.</div>
        </i-layout-section>
      </i-layout>`
  }),
  parameters: { msw: { handlers: [findDataProvidersHandler] } }
}

export default meta
type Story = StoryObj<typeof meta>

/** A service that sorts its own results has no sort dropdown. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('National Library of Luxembourg')).toBeVisible()
    await expect(canvas.getByRole('heading', { level: 5 })).toHaveTextContent('38 items')
    await expect(canvas.queryByRole('button', { name: /order by/ })).toBeNull()
  }
}

/** The dropdown appears for a service that takes an `order_by`, on its first option. */
export const WithSortOptions: Story = {
  args: {
    service: mediaSources,
    title: 'Media Sources',
    searchPlaceholder: 'Search media sources',
    orderByOptions: OrderByOptions
  },
  parameters: { msw: { handlers: [findMediaSourcesHandler] } },
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText("D'Wäschfra")).toBeVisible()
    const dropdown = canvas.getByRole('button', { name: 'order by name, A-Z' })
    await userEvent.click(dropdown)
    await userEvent.click(await canvas.findByText('order by name, Z-A'))
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'order by name, Z-A' })).toBeVisible()
    )
  }
}

/** Submitting the form narrows the list down to the matching items. */
export const Searching: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText('National Library of Luxembourg')).toBeVisible()
    await userEvent.type(canvas.getByPlaceholderText('Search data providers'), 'Luxembourg')
    await userEvent.click(canvas.getByRole('button', { name: 'Search' }))
    await waitFor(() => expect(canvas.queryByText('British Library')).toBeNull())
    await expect(canvas.getByText('National Library of Luxembourg')).toBeVisible()
  }
}

/** Nothing matches the term, so the list says so instead of showing an empty page. */
export const Empty: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/data-providers', () =>
          HttpResponse.json({ data: [], pagination: { total: 0, offset: 0, limit: 50 } })
        )
      ]
    }
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('No data providers found')).toBeVisible()
  }
}

export const ErrorState: Story = {
  name: 'Error',
  parameters: {
    msw: {
      handlers: [
        http.get('/api/data-providers', () =>
          HttpResponse.json({ message: 'Server error' }, { status: 500 })
        )
      ]
    }
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Unable to load the data providers.')).toBeVisible()
  }
}
