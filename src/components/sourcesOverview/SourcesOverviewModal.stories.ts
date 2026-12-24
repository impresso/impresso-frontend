import type { Meta, StoryObj } from '@storybook/vue3-vite'
import SourcesOverviewModal from './SourcesOverviewModal.vue'
import type { SourcesOverviewModalProps } from './SourcesOverviewModal.vue'
import { expect } from 'storybook/test'

const meta = {
  title: 'SourceOverview/SourcesOverviewModal',
  component: SourcesOverviewModal,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'A base modal component that can be used to create various types of modals.'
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
        <SourcesOverviewModal v-bind="args">
        [Content goes here]
        </SourcesOverviewModal>
      </div>
    `
  })
} satisfies Meta<typeof SourcesOverviewModal>
export default meta
type Story = StoryObj<typeof meta>

export const Primary: Story = {
  args: {
    isVisible: true,
    modalTitle: 'Getting started guide'
  } as SourcesOverviewModalProps
}

export const WithFilters: Story = {
  args: {
    isVisible: true,
    filters: [{ type: 'language', q: ['fr'] }]
  } as SourcesOverviewModalProps,
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('heading', { name: /^Corpus overview:/ })).toBeVisible()
    await expect(
      canvas.getByRole('button', { name: 'Use current filters in the Corpus overview' })
    ).toBeVisible()
  }
}
