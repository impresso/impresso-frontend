import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import RightsLabel from './RightsLabel.vue'

/** The copyright status of a content item or an image. */
const meta: Meta<typeof RightsLabel> = {
  component: RightsLabel,
  tags: ['autodocs']
}

export default meta

type Story = StoryObj<typeof meta>

export const InCopyright: Story = { args: { copyright: 'in_cpy' } }

export const PublicDomain: Story = { args: { copyright: 'pbl' } }

export const Unknown: Story = {
  args: { copyright: 'unk' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent('Rights unknown')
  }
}
