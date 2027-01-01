import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn } from 'storybook/test'
import ComparisonToolbar from './ComparisonToolbar.vue'

const meta = {
  component: ComparisonToolbar,
  args: {
    scale: 'linear',
    sortingMethod: 'HighestAbsoluteIntersection',
    'onSorting-method-change': fn()
  }
} satisfies Meta<typeof ComparisonToolbar>

export default meta
type Story = StoryObj<typeof meta>

/** The facets can be ordered by the size of the intersection. */
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Order by Absolute intersection' }))
    await userEvent.click(await canvas.findByText('Total intersection span in %'))
    await expect(args['onSorting-method-change']).toHaveBeenCalledWith(
      'HighestTotalIntersectionInPercents'
    )
  }
}
