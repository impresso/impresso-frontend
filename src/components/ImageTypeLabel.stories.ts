import { expect } from 'storybook/test'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import ImageTypeLabel from './ImageTypeLabel.vue'

/**
 * Shows an image type label from the API. The class for regions that are not
 * images gets a clearer name and a tooltip.
 */
const meta = {
  component: ImageTypeLabel,
  tags: ['autodocs']
} satisfies Meta<typeof ImageTypeLabel>

export default meta
type Story = StoryObj<typeof meta>

export const NonImageRegion: Story = {
  args: { label: 'Not an Image' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Non-image region')).toHaveAttribute(
      'title',
      expect.stringContaining('classified as non-image content')
    )
  }
}

export const OtherLabel: Story = {
  args: { label: 'Not a Photograph' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Not a Photograph')).not.toHaveAttribute('title')
  }
}
