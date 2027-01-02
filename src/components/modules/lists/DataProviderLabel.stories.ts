import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import DataProviderLabel from './DataProviderLabel.vue'

/** The institution that provides a newspaper or a content item. */
const meta: Meta<typeof DataProviderLabel> = {
  component: DataProviderLabel,
  tags: ['autodocs'],
  args: { item: { id: 'unknown-id', name: 'Swiss National Library (BNS)' } as any }
}

export default meta

type Story = StoryObj<typeof meta>

/** In a sentence, as in the lists of media sources. */
export const ProvidedBy: Story = {
  args: { withDash: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveAttribute('title', 'See details')
  }
}

/** In the details of a content item. The abbreviation is in the tooltip. */
export const AsLabel: Story = {
  args: { asLabel: true },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement).toHaveTextContent(/Provider\s+Swiss National Library$/)
    await expect(canvas.getByRole('button')).toHaveAttribute(
      'title',
      'Swiss National Library (BNS)'
    )
  }
}
