import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { vueRouter } from 'storybook-vue3-router'
import ImageItem from './ImageItem.vue'

const meta = {
  component: ImageItem,
  decorators: [
    vueRouter([{ path: '/', name: 'home', component: { template: '<div />' } }]),
    () => ({ template: '<div style="max-width: 320px"><story /></div>' })
  ]
} satisfies Meta<typeof ImageItem>

export default meta
type Story = StoryObj<typeof meta>

/** The newspaper has one link to its details. */
export const WithMeta: Story = {
  args: {
    showMeta: true,
    item: {
      caption: 'The opening ceremony',
      date: '1953-02-12',
      pageNumbers: [2],
      mediaSourceRef: { id: 'NZZ', name: 'Neue Zürcher Zeitung', type: 'newspaper' }
    }
  } as any,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByTitle('See details')).toHaveLength(1)
  }
}
