import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, screen, waitFor } from 'storybook/test'
import { getCurrentInstance, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import CollectionDetailPage from './CollectionDetailPage.vue'
import { resetExportClaims } from '@/logic/exportGuard'
import { deserializeFilters } from '@/logic/filters'
import { getImpressoMetadata } from '@/models/ImpressoMetadata'
import { useNotificationsStore } from '@/stores/notifications'
import { useUserStore } from '@/stores/user'

const collectionId = 'user-collection-123'

const emptyPage = { template: '<div />' }

// `storybook-vue3-router` has its own copy of vue-router, so `useRouter()` in the links
// does not find its router. This uses the router of the app.
const withTab = (tab: string) => () => ({
  setup() {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/collections', name: 'collections', component: emptyPage },
        { path: '/collections/:collection_id', name: 'collection', component: emptyPage },
        { path: '/compare', name: 'compare', component: emptyPage },
        { path: '/search', name: 'search', component: emptyPage }
      ]
    })
    const ready = ref(false)
    getCurrentInstance()!.appContext.app.use(router)
    router.push(`/collections/${collectionId}?tab=${tab}`).then(() => (ready.value = true))
    return { ready }
  },
  template: '<story v-if="ready" />'
})

const meta = {
  component: CollectionDetailPage,
  beforeEach: () => {
    // the first and last year of the timeline
    const metadata = getImpressoMetadata()
    const previous = metadata.impressoDocumentsYearSpan
    metadata.impressoDocumentsYearSpan = { firstYear: 1890, lastYear: 1910 }
    // Otherwise an export of another story blocks the same one for some seconds.
    resetExportClaims()
    return () => {
      resetExportClaims()
      metadata.impressoDocumentsYearSpan = previous
    }
  },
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
        http.get('/api/search-facets/search/year', () =>
          HttpResponse.json({ type: 'year', numBuckets: 0, buckets: [] })
        ),
        // the real service answers in the order of the request
        http.get('/api/search-facets/search', ({ request }) => {
          const params = [...new URL(request.url).searchParams]
          const types = params
            .filter(([key]) => key.startsWith('facets'))
            .flatMap(([, v]) => v.split(','))
          return HttpResponse.json({
            data: types.map(type => ({
              type,
              numBuckets: 1,
              buckets: [
                {
                  value: 'example',
                  val: 'example',
                  count: 10,
                  item: { id: 'example', name: 'Example' }
                }
              ]
            })),
            total: types.length
          })
        }),
        http.get('/api/datalab-support/:id', () => HttpResponse.json({ functionCall: '' })),
        http.get('/api/content-items', () =>
          HttpResponse.json({ data: [], pagination: { total: 0, offset: 0, limit: 10 } })
        ),
        http.post('/api/search-exporter', () => HttpResponse.json({}, { status: 201 }))
      ]
    }
  }
} satisfies Meta<typeof CollectionDetailPage>

export default meta
type Story = StoryObj<typeof meta>

export const EmptyCollection: Story = {
  decorators: [withTab('articles')],
  play: async ({ canvas }) => {
    const link = await canvas.findByRole('link', { name: /open in search page/i })
    const url = new URL(link.getAttribute('href')!, window.location.origin)
    await expect(url.pathname).toBe('/search')
    await expect(deserializeFilters(url.searchParams.get('sq'))).toMatchObject([
      { type: 'collection', q: collectionId }
    ])
  }
}

/** The facets are in the same order as in the search sidebar. */
export const Overview: Story = {
  decorators: [withTab('overview')],
  play: async ({ canvas }) => {
    const order = [
      'language',
      'newspaper',
      'type',
      'country',
      'partner',
      'copyright',
      'person',
      'location',
      'topic'
    ]
    await canvas.findByText('language')
    const labels = canvas.getAllByText((text, element) =>
      Boolean(element?.classList.contains('tb-title') && order.includes(text))
    )
    await expect(labels.map(label => label.textContent)).toEqual(order)
  }
}

/** The owner can change or delete the collection, and has to confirm the deletion. */
export const EditCollection: Story = {
  decorators: [
    withTab('articles'),
    () => ({
      setup() {
        useUserStore().userData = {
          username: 'ada',
          uid: 'user-collection',
          groups: []
        } as unknown as ReturnType<typeof useUserStore>['userData']
      },
      template: '<story />'
    })
  ],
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

/** The user is told that the export has started once the server has accepted it. */
export const ExportCollection: Story = {
  decorators: [withTab('articles')],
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
  decorators: [withTab('articles')],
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
