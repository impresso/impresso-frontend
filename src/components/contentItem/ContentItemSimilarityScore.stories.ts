import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import ContentItemSimilarityScore from './ContentItemSimilarityScore.vue'

const meta = {
  component: ContentItemSimilarityScore,
  tags: ['autodocs'],
  render: args => ({
    components: { ContentItemSimilarityScore },
    setup: () => ({ args }),
    template:
      '<div class="p-5 mt-5 d-inline-block"><ContentItemSimilarityScore v-bind="args" /></div>'
  })
} satisfies Meta<typeof ContentItemSimilarityScore>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { score: 0.87251 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('0.873')).toBeVisible()
  }
}

export const WithExplanation: Story = {
  args: { score: 0.87251 },
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByText('0.873'))
    await expect(await canvas.findByRole('tooltip')).toHaveTextContent('around 0.5')
  }
}

export const NoScore: Story = {
  args: { score: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText('Similarity')).not.toBeInTheDocument()
  }
}
