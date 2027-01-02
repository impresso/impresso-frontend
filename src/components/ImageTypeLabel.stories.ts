import { expect } from 'storybook/test'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import ImageTypeLabel from './ImageTypeLabel.vue'

/**
 * Shows an image type label from the API, with a tooltip for the class of regions
 * that are not images.
 */
const meta = {
  component: ImageTypeLabel,
  tags: ['autodocs']
} satisfies Meta<typeof ImageTypeLabel>

export default meta
type Story = StoryObj<typeof meta>

export const NonImageRegion: Story = {
  args: { label: 'Possible non-image region', value: 'not_image' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Possible non-image region')).toHaveAttribute(
      'title',
      expect.stringContaining('classified as non-image content')
    )
  }
}

export const OtherLabel: Story = {
  args: { label: 'Non-photographic', value: 'not_photograph' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Non-photographic')).not.toHaveAttribute('title')
  }
}
