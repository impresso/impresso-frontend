import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import AudioContentItemTranscript from './AudioContentItemTranscript.vue'
import { MockContentItemPublicDomain } from '.storybook/mockData/contentItems'
import { useUserStore } from '@/stores/user'
import pinia from '@/plugins/pinia'
import type { ContentItem } from '@/models/generated/canonical/contentItem'

const contentItem = {
  ...MockContentItemPublicDomain,
  id: 'radio-2023-04-08-a-i0001',
  meta: {
    ...MockContentItemPublicDomain.meta,
    sourceMedium: 'audio',
    sourceType: 'radio_broadcast'
  },
  text: { ...MockContentItemPublicDomain.text, content: 'Morning news', snippet: 'Morning news' },
  semanticEnrichments: {},
  audio: {
    records: [
      {
        id: 'record-1',
        number: 1,
        audioFileUrl:
          'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=',
        audioSegmentsLocators: [
          { timeCode: [0, 1], textLocation: [0, 7], utteranceIndex: 0 },
          { timeCode: [1, 1], textLocation: [8, 4], utteranceIndex: 0 }
        ]
      }
    ]
  }
} satisfies ContentItem

const meta = {
  component: AudioContentItemTranscript,
  beforeEach() {
    const userStore = useUserStore(pinia)
    const previousUser = userStore.userData
    userStore.userData = false
    return () => {
      userStore.userData = previousUser
    }
  }
} satisfies Meta<typeof AudioContentItemTranscript>

export default meta
type Story = StoryObj<typeof meta>

export const FacsimileAccess: Story = {
  args: { contentItem },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: 'Play' })).toBeEnabled()
    await userEvent.click(canvas.getByText('news'))
    await expect(canvas.getByText('news')).toHaveClass('active')
  }
}

export const NoFacsimileAccess: Story = {
  args: {
    contentItem: {
      ...contentItem,
      access: {
        ...contentItem.access,
        accessBitmaps: { ...contentItem.access.accessBitmaps, getImages: 'AA==' }
      }
    }
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.queryByRole('button', { name: 'Play' })).not.toBeInTheDocument()
    await userEvent.click(canvas.getByText('news'))
    await expect(canvas.getByText('news')).toHaveClass('active')
  }
}

export const NoContentItem: Story = { args: {} }

export const WithoutTranscriptLocators: Story = {
  args: {
    contentItem: {
      ...contentItem,
      audio: {
        ...contentItem.audio,
        records: [{ ...contentItem.audio.records[0], audioSegmentsLocators: [] }]
      }
    }
  }
}
