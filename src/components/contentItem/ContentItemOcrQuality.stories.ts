import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, waitFor } from 'storybook/test'
import { MockContentItemPublicDomain } from '.storybook/mockData/contentItems'
import type { ContentItem } from '@/models/generated/canonical/contentItem'
import ContentItemOcrQuality from './ContentItemOcrQuality.vue'

const item = (ocrQuality?: number, sourceMedium = 'print') =>
  ({
    ...MockContentItemPublicDomain,
    meta: { ...MockContentItemPublicDomain.meta, sourceMedium },
    semanticEnrichments: { ...MockContentItemPublicDomain.semanticEnrichments, ocrQuality }
  }) as ContentItem

const meta: Meta<typeof ContentItemOcrQuality> = {
  component: ContentItemOcrQuality,
  tags: ['autodocs']
}

export default meta
type Story = StoryObj<typeof meta>

export const Good: Story = {
  args: { contentItem: item(0.92) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByText(/OCR quality: 92%/))
    await waitFor(() => expect(canvas.getByRole('tooltip')).toHaveTextContent('Good OCR quality'))
  }
}

export const Medium: Story = { args: { contentItem: item(0.55) } }

export const Bad: Story = { args: { contentItem: item(0.2) } }

export const Unknown: Story = {
  args: { contentItem: item() },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/OCR quality: unknown/)).toBeVisible()
  }
}

/** Audio items have a transcript from speech recognition. */
export const Audio: Story = {
  args: { contentItem: item(0.88, 'audio') },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/ASR quality: 88%/)).toBeVisible()
  }
}
