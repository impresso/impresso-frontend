import { expect, fn } from 'storybook/test'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import BucketModel from '@/models/Bucket'
import FilterFacetBucket from './FilterFacetBucket.vue'

const onToggleBucket = fn()

const meta: Meta<typeof FilterFacetBucket> = {
  component: FilterFacetBucket,
  render: args => ({
    components: { FilterFacetBucket },
    setup: () => ({ args, onToggleBucket }),
    template: '<FilterFacetBucket v-bind="args" @toggle-bucket="onToggleBucket" />'
  }),
  args: {
    type: 'language',
    bucket: new BucketModel({
      value: 'fr',
      label: 'French',
      count: 1234,
      item: undefined,
      type: 'language'
    })
  },
  beforeEach: () => {
    onToggleBucket.mockClear()
  }
}

export default meta
type Story = StoryObj<typeof meta>

export const Unchecked: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('checkbox'))
    await expect(onToggleBucket).toHaveBeenCalledWith(
      expect.objectContaining({ value: 'fr', checked: true })
    )
  }
}

export const Checked: Story = {
  args: { checked: true },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('checkbox')).toBeChecked()
    await userEvent.click(canvas.getByRole('checkbox'))
    await expect(onToggleBucket).toHaveBeenCalledWith(
      expect.objectContaining({ value: 'fr', checked: false })
    )
  }
}
