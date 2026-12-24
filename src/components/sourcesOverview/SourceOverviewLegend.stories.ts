import { expect, screen } from 'storybook/test'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import SourceOverviewLegend from './SourceOverviewLegend.vue'

const meta: Meta<typeof SourceOverviewLegend> = {
  component: SourceOverviewLegend,
  render: args => ({
    components: { SourceOverviewLegend },
    setup: () => ({ args }),
    template:
      '<div style="min-height: 480px; padding: 1rem; text-align: center"><SourceOverviewLegend v-bind="args" /></div>'
  }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'How to read this chart' }))
    await expect(await screen.findByText('Height of a bar')).toBeVisible()
  }
}

export default meta
type Story = StoryObj<typeof meta>

export const Linear: Story = {}

export const PowerScale: Story = {
  args: { withPowerScale: true }
}

export const NormalizedPerSource: Story = {
  args: { normalizeLocally: true }
}
