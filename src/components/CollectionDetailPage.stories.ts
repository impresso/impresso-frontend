import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, screen, waitFor } from 'storybook/test'
import { vueRouter } from 'storybook-vue3-router'
import CollectionDetailPage from './CollectionDetailPage.vue'
import { resetExportClaims } from '@/logic/exportGuard'
import { deserializeFilters } from '@/logic/filters'
import { useNotificationsStore } from '@/stores/notifications'
import { useUserStore } from '@/stores/user'

const collectionId = 'user-collection-123'

const meta = {
  component: CollectionDetailPage,
  // The app sets the years of the corpus when it starts.
  beforeEach: () => {
    Object.assign(window, { impressoDocumentsYearSpan: { firstYear: 1732, lastYear: 2022 } })
    // Otherwise an export of another story blocks the same one for some seconds.
    resetExportClaims()
    return resetExportClaims
  },
  decorators: [
    vueRouter(
      [
        { path: '/collections', name: 'collections', component: { template: '<div />' } },
        {
          path: '/collections/:collection_id',
          name: 'collection',
          component: { template: '<div />' }
        },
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
        ),
        http.get('/api/search-facets/search', () =>
          HttpResponse.json({ data: [], pagination: { total: 0, offset: 0, limit: 10 } })
        ),
        http.post('/api/search-exporter', () => HttpResponse.json({}, { status: 201 })),
        http.get('/api/datalab-support/impresso-py-function', () =>
          HttpResponse.json({ functionCall: '' })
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
    // the router of the story uses hash links
    const url = new URL(link.getAttribute('href')!.replace(/^#/, ''), window.location.origin)
    await expect(url.pathname).toBe('/search')
    await expect(deserializeFilters(url.searchParams.get('sq'))).toMatchObject([
      { type: 'collection', q: collectionId }
    ])
  }
}

const asOwner = () => ({
  setup() {
    useUserStore().userData = {
      username: 'ada',
      uid: 'user-collection',
      groups: []
    } as unknown as ReturnType<typeof useUserStore>['userData']
  },
  template: '<story />'
})

/** The owner can change or delete the collection, and has to confirm the deletion. */
export const EditCollection: Story = {
  decorators: [asOwner],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Edit collection' }))
    await expect(
      await canvas.findByRole('button', { name: 'Update Collection Description' })
    ).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Collection' }))
    const question = "Are you sure you want to delete collection 'My collection'?"
    // the dialog fades in
    await waitFor(() => expect(screen.getByText(question)).toBeVisible())
  }
}

export const NarrowScreen: Story = {
  globals: { viewport: { value: 'mobile1' } },
  decorators: [asOwner],
  play: async ({ canvas, canvasElement, userEvent }) => {
    const section = canvasElement.querySelector('.i-layout-section')!
    await userEvent.click(await canvas.findByRole('button', { name: 'Edit collection' }))
    const update = await canvas.findByRole('button', { name: 'Update Collection Description' })
    await expect(update).toBeVisible()
    await expect(section.scrollWidth).toBeLessThanOrEqual(section.clientWidth)
    await expect(update.getBoundingClientRect().left).toBeGreaterThanOrEqual(0)
  }
}

/** The user is told that the export has started once the server has accepted it. */
export const ExportCollection: Story = {
  play: async ({ canvas, userEvent }) => {
    const store = useNotificationsStore()
    const count = store.notifications.length
    await userEvent.click(await canvas.findByRole('button', { name: 'Export collection as CSV' }))
    await waitFor(() => expect(store.notifications).toHaveLength(count + 1))
    await expect(store.notifications.at(-1)).toMatchObject({ title: 'Export is being prepared' })
  }
}

/** A failed export is not reported as a success, and the user can try again at once. */
export const ExportFails: Story = {
  parameters: {
    msw: {
      handlers: [
        http.post('/api/search-exporter', () =>
          HttpResponse.json({ name: 'Conflict', code: 409, message: 'Conflict' }, { status: 409 })
        ),
        ...meta.parameters.msw.handlers
      ]
    }
  },
  play: async ({ canvas, userEvent }) => {
    const store = useNotificationsStore()
    const count = store.notifications.length
    const title = 'An export is already running'
    const button = await canvas.findByRole('button', { name: 'Export collection as CSV' })
    await userEvent.click(button)
    await waitFor(() => expect(screen.getByText(title)).toBeVisible())
    await expect(store.notifications).toHaveLength(count)

    await userEvent.click(screen.getByRole('button', { name: /close/i }))
    await waitFor(() => expect(screen.queryByText(title)).not.toBeInTheDocument())
    await userEvent.click(button)
    await waitFor(() => expect(screen.getByText(title)).toBeVisible())
  }
}
