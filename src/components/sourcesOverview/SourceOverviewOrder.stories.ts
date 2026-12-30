import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn } from 'storybook/test'
import SourceOverviewOrder from './SourceOverviewOrder.vue'

const meta = {
  component: SourceOverviewOrder,
  args: { modelValue: 'firstDate', 'onUpdate:modelValue': fn() },
  decorators: [
    () => ({ template: '<div style="height: 280px; text-align: right"><story /></div>' })
  ]
} satisfies Meta<typeof SourceOverviewOrder>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveTextContent('Order by first date ↑')
  }
}

export const ChooseTitle: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'))
    await userEvent.click(canvas.getByText('Order by title, A–Z'))
    await expect(args['onUpdate:modelValue']).toHaveBeenCalledWith('title')
  }
}
