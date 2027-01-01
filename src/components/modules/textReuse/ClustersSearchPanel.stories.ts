import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn } from 'storybook/test'
import ClustersSearchPanel from './ClustersSearchPanel.vue'

const meta: Meta<typeof ClustersSearchPanel> = {
  component: ClustersSearchPanel,
  args: { onOrderByChanged: fn() } as Record<string, unknown>
}

export default meta
type Story = StoryObj<typeof meta>

/** Clusters can be ordered by their number of passages. */
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Default' }))
    await userEvent.click(canvas.getByText('Number of passages (most first)'))
    await expect((args as Record<string, unknown>).onOrderByChanged).toHaveBeenCalledWith(
      '-passages-count'
    )
  }
}
