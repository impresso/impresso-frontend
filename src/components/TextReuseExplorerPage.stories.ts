import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, screen, waitFor } from 'storybook/test'
import { getCurrentInstance, onUnmounted } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import Toaster from '@/components/base/Toaster.vue'
import { useUserStore } from '@/stores/user'
import TextReuseExplorerPage from './TextReuseExplorerPage.vue'

const limitMessage =
  'No items were added. This operation would exceed the limit of 50,000 distinct items. Narrow your search or select fewer items.'

const collection = {
  id: 'local-cholera',
  title: 'Cholera in the press',
  description: 'Reports on the epidemics of the 19th century',
  accessLevel: 'private',
  createdAt: '2026-11-02T09:00:00Z',
  updatedAt: '2026-11-02T09:00:00Z',
  totalItems: 49000
}

const createdTitles: unknown[] = []

const meta = {
  component: TextReuseExplorerPage,
  parameters: {
    layout: 'fullscreen',
    msw: {
      handlers: [
        http.get('/api/text-reuse-passages', () =>
          HttpResponse.json({ data: [], total: 1200, limit: 20, skip: 0 })
        ),
        http.get('/api/datalab-support/impresso-py-function', () =>
          HttpResponse.json({ code: 'impresso.text_reuse.clusters.find()' })
        ),
        http.get(import.meta.env.VITE_FAQ_JSON_URL, () =>
          HttpResponse.json({ en: { groups: [] } })
        ),
        http.get('/api/collections', () =>
          HttpResponse.json({
            data: [collection],
            pagination: { total: 1, offset: 0, limit: 10 }
          })
        ),
        http.post('/api/collections', async ({ request }) => {
          const { title } = (await request.json()) as { title?: string }
          createdTitles.push(title)
          return HttpResponse.json({ ...collection, id: 'local-new', title, totalItems: 0 })
        }),
        http.post('/api/collections/:id/items', () =>
          HttpResponse.json(
            { name: 'BadRequest', message: limitMessage, code: 400, className: 'bad-request' },
            { status: 400 }
          )
        )
      ]
    }
  },
  beforeEach: () => {
    createdTitles.length = 0
  },
  render: () => ({
    components: { TextReuseExplorerPage, Toaster },
    setup() {
      const userStore = useUserStore()
      userStore.userData = { id: 1, username: 'reader' } as any
      onUnmounted(() => {
        userStore.userData = false
      })
      const router = createRouter({
        history: createMemoryHistory(),
        routes: [
          'textReuse',
          'textReuseOverview',
          'textReuseClusters',
          'textReusePassages',
          'faq',
          'collection'
        ].map((name, i) => ({
          path: i === 0 ? '/' : `/${name}`,
          name,
          component: { template: '<div />' }
        }))
      })
      getCurrentInstance()!.appContext.app.use(router)
    },
    template: '<div style="height: 700px"><TextReuseExplorerPage /><Toaster /></div>'
  })
} satisfies Meta<typeof TextReuseExplorerPage>

export default meta
type Story = StoryObj<typeof meta>

/** The API rejects the addition to an existing collection and explains why. */
export const AdditionRejected: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole('button', { name: /save articles to collection/i })
    )
    await userEvent.click(await canvas.findByText('Cholera in the press'))
    await userEvent.click(await screen.findByRole('button', { name: 'Save to my collection' }))
    const message = await canvas.findByText(limitMessage)
    await waitFor(() => expect(message).toBeVisible())
    await expect(canvas.getByText('The collection was not changed')).toBeVisible()
  }
}

const job = {
  id: 7,
  type: 'BCQ',
  status: 'RUN',
  extra: { collection: { id: collection.id, name: collection.title }, total: 1200 }
}

/** The background job reports how many items were new. */
export const AdditionCompleted: Story = {
  parameters: {
    msw: {
      handlers: [
        http.post('/api/collections/:id/items', () => HttpResponse.json({ job }, { status: 202 })),
        http.get('/api/jobs', () =>
          HttpResponse.json({
            data: [{ ...job, status: 'DON', extra: { ...job.extra, added: 1147 } }],
            total: 1
          })
        ),
        ...meta.parameters.msw.handlers
      ]
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole('button', { name: /save articles to collection/i })
    )
    await userEvent.click(await canvas.findByText('Cholera in the press'))
    await userEvent.click(await screen.findByRole('button', { name: 'Save to my collection' }))
    const submitted = await canvas.findByText('Adding items to your collection…')
    await waitFor(() => expect(submitted).toBeVisible())
    const completed = await canvas.findByText(
      '1,147 items added to your collection. 53 items were already in it.'
    )
    await waitFor(() => expect(completed).toBeVisible())
  }
}

/** A new collection gets the name typed in the form. */
export const NewCollection: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole('button', { name: /save articles to collection/i })
    )
    await userEvent.click(await canvas.findByRole('button', { name: /^new/i }))
    const name = await screen.findByPlaceholderText('Collection Name')
    await userEvent.clear(name)
    await userEvent.type(name, 'Reprinted poems')
    const buttons = await screen.findAllByRole('button', { name: 'Create' })
    await userEvent.click(buttons[buttons.length - 1])
    const message = await canvas.findByText('Collection created')
    await waitFor(() => expect(message).toBeVisible())
    await expect(createdTitles).toEqual(['Reprinted poems'])
  }
}
