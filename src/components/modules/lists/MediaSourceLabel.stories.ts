import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import MediaSourceLabel from './MediaSourceLabel.vue'

const meta = {
  component: MediaSourceLabel
} satisfies Meta<typeof MediaSourceLabel>

export default meta
type Story = StoryObj<typeof meta>

/** The type comes first, as the label of the title. */
export const Newspaper: Story = {
  args: {
    item: { id: 'example-paper', name: "L'Impartial", type: 'newspaper' } as any
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent(/Newspaper\s+L'Impartial/)
  }
}

export const RadioBroadcast: Story = {
  args: {
    item: { id: 'example-radio', name: 'Journal de midi', type: 'radio_broadcast' } as any
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent(/Radio Broadcast\s+Journal de midi/)
  }
}

export const WithoutType: Story = {
  args: { ...Newspaper.args, showType: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).not.toHaveTextContent('Newspaper')
  }
}
