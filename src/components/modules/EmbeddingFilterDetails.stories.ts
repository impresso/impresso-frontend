import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { delay, http, HttpResponse } from 'msw'
import { vueRouter } from 'storybook-vue3-router'
import { expect } from 'storybook/test'
import EmbeddingFilterDetails from './EmbeddingFilterDetails.vue'

const vector = `gte-768:${'DHiRveAPTD1nsQW75pszPR2Mc70k3eq9ia5fPX0uC72QTFs9dPZpvL1BDxDAi7I'.repeat(20)}`
const itemLabel = 'content-item/JDG-1947-11-25-a-i0001'

const contentItem = {
  id: 'JDG-1947-11-25-a-i0001',
  issueId: 'JDG-1947-11-25-a',
  meta: {
    sourceType: 'newspaper',
    sourceMedium: 'print',
    date: '1947-11-25T00:00:00Z',
    mediaId: 'JDG'
  },
  text: { title: 'Le rôle de M. Schuman', itemType: 'ar', langCode: 'fr' },
  facsimile: { pagesCount: 1, pages: [{ id: 'JDG-1947-11-25-a-p0001', number: 1 }] }
}

const mockContentItem = (resolver: Parameters<typeof http.get>[1]) => ({
  msw: { handlers: { contentItem: http.get('/api/content-items/:id', resolver) } }
})

const meta = {
  component: EmbeddingFilterDetails,
  tags: ['autodocs'],
  decorators: [
    vueRouter([
      {
        name: 'contentItem',
        path: '/content-item/:content_item_id',
        component: { template: '<div />' }
      }
    ])
  ],
  parameters: mockContentItem(() => HttpResponse.json(contentItem)),
  render: args => ({
    components: { EmbeddingFilterDetails },
    setup: () => ({ args }),
    template: '<div style="width: 300px"><EmbeddingFilterDetails v-bind="args" /></div>'
  })
} satisfies Meta<typeof EmbeddingFilterDetails>

export default meta
type Story = StoryObj<typeof meta>

/** The filter was created with "Find similar items". */
export const FromContentItem: Story = {
  args: { filter: { label: itemLabel, q: [vector] } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('link', { name: 'Le rôle de M. Schuman' })).toBeVisible()
    await expect(canvas.getByText('JDG-1947-11-25-a-i0001')).toBeVisible()
    await expect(canvas.queryByText(vector)).toBeNull()
  }
}

export const Loading: Story = {
  args: { filter: { label: itemLabel, q: [vector] } },
  parameters: mockContentItem(async () => {
    await delay('infinite')
    return HttpResponse.json(contentItem)
  })
}

/** The content item can't be loaded: its ID and a link remain. */
export const ContentItemUnavailable: Story = {
  args: { filter: { label: itemLabel, q: [vector] } },
  parameters: mockContentItem(() =>
    HttpResponse.json({ message: 'Not found', name: 'NotFound', code: 404 }, { status: 404 })
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('link', { name: 'Open the content item' })).toBeVisible()
  }
}

/** The filter was created with a semantic search. */
export const FromText: Story = {
  args: { filter: { label: 'strikes of railway workers', q: [vector] } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('“strikes of railway workers”')).toBeVisible()
  }
}

/** Links created before filters had labels. */
export const Unnamed: Story = {
  args: { filter: { q: [vector] } }
}

export const VectorShown: Story = {
  args: { filter: { label: 'strikes of railway workers', q: [vector] } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show vector' }))
    await expect(canvas.getByText('GTE embedding with 768 dimensions')).toBeVisible()
    await expect(canvas.getByText(vector)).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Copy vector' })).toBeEnabled()
  }
}
