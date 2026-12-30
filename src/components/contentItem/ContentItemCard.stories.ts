import { accessHelp } from '.storybook/mockData/accessHelp'
import { installHelpRouter } from '.storybook/mockData/textAnalysisHelp'
import { expect, screen } from 'storybook/test'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import ContentItemCard from './ContentItemCard.vue'
import type { ContentItemCardProps } from './ContentItemCard.vue'
import { MockContentItemPublicDomain } from '.storybook/mockData/contentItems'
import { getMediaSourceHandler } from '.storybook/mswHandlers'

const meta: Meta<typeof ContentItemCard> = {
  title: 'contentItem/ContentItemCard',
  component: ContentItemCard,
  tags: ['autodocs'],
  render: args => {
    return {
      setup() {
        installHelpRouter()
        return { args }
      },
      components: {
        ContentItemCard
      },
      template: `
        <div class="p-4">
          <ContentItemCard v-bind="args" />
        </div>
      `
    }
  },
  parameters: {
    msw: {
      handlers: [getMediaSourceHandler, accessHelp]
    }
  }
}

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    contentItem: MockContentItemPublicDomain
  } as ContentItemCardProps,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole('button', { name: 'How should I cite Impresso?' })
    )
    const link = await screen.findByRole('link', { name: /more info/i })
    await expect(link).toHaveAttribute('href', '/faq#how-can-i-cite-impresso')
    await expect(link).toHaveAttribute('target', '_blank')
  }
}

export const showingMetadata: Story = {
  args: {
    contentItem: MockContentItemPublicDomain,
    showMetadata: true
  } as ContentItemCardProps
}
