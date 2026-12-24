import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { vueRouter } from 'storybook-vue3-router'
import { Routes } from '@/router/routes'
import CollectionLinks from './CollectionLinks.vue'

const meta = {
  component: CollectionLinks,
  tags: ['autodocs'],
  decorators: [
    vueRouter([
      {
        name: Routes.collections.children.collection.name,
        path: '/collections/:collection_id',
        component: { template: '<div />' }
      }
    ])
  ]
} satisfies Meta<typeof CollectionLinks>

export default meta
type Story = StoryObj<typeof meta>

export const OneCollection: Story = {
  args: { collections: [{ id: 'coll1', title: 'titanic-no-film' }] },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('link', { name: 'titanic-no-film' })).toHaveAttribute(
      'href',
      expect.stringContaining('/collections/coll1')
    )
  }
}

export const ManyCollections: Story = {
  args: {
    collections: [
      'United Press International - Sampling 1960-1964',
      'titanic-no-film',
      'Krebs',
      'Test Société des Nations',
      'Topics',
      'Articles about the opening of the Gotthard tunnel'
    ].map((title, i) => ({ id: `coll${i}`, title }))
  }
}

export const NoCollections: Story = {
  args: { collections: [] },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(/collections/i)).not.toBeInTheDocument()
  }
}
