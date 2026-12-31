import type { Meta, StoryObj } from '@storybook/vue3-vite'
import SourcesOverviewModal from './SourcesOverviewModal.vue'
import { expect, fn } from 'storybook/test'
import { ViewRecentSearches } from '@/constants'
import { useViewsStore } from '@/stores/views'

const meta = {
  title: 'SourceOverview/SourcesOverviewModal',
  component: SourcesOverviewModal,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'The guide of the Corpus overview: what the page shows and how to use it.'
      }
    }
  },
  tags: ['autodocs'],
  render: args => ({
    components: { SourcesOverviewModal },
    setup() {
      return { args }
    },
    template: `
      <div style="width: 900px; height: 600px; padding: 10px; background-color: #f0f0f0;">
        <SourcesOverviewModal v-bind="args" />
      </div>
    `
  })
} satisfies Meta<typeof SourcesOverviewModal>
export default meta
type Story = StoryObj<typeof meta>

export const Primary: Story = {
  args: {
    isVisible: true,
    // Search adds this filter to every query, the guide doesn't mention it
    filters: [{ type: 'hasTextContents' }],
    onDismiss: fn()
  },
  play: async ({ args, canvas, userEvent }) => {
    await expect(await canvas.findByRole('heading', { name: /^Corpus overview:/ })).toBeVisible()
    await expect(canvas.getAllByRole('listitem')).toHaveLength(4)
    await expect(canvas.queryByText(/^Your current search is applied/)).toBeNull()
    await userEvent.click(
      canvas.getByRole('link', { name: 'Start from one of your recent searches' })
    )
    await expect(args.onDismiss).toHaveBeenCalledOnce()
    await expect(useViewsStore().view).toBe(ViewRecentSearches)
  }
}

export const WithFilters: Story = {
  args: {
    isVisible: true,
    filters: [{ type: 'string', q: ['riese'] }],
    onDismiss: fn()
  },
  play: async ({ args, canvas, userEvent }) => {
    await expect(await canvas.findByText(/^Your current search is applied/)).toBeVisible()
    await expect(canvas.getByText('riese')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'dismiss' }))
    await expect(args.onDismiss).toHaveBeenCalledOnce()
  }
}
