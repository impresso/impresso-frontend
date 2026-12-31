import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import PlansLegend from './PlansLegend.vue'

/** Explains the icons in the table of user plans. */
const meta: Meta<typeof PlansLegend> = {
  component: PlansLegend,
  tags: ['autodocs']
}

export default meta

type Story = StoryObj<typeof meta>

/** Below "Data Accessibility". */
export const Access: Story = {
  args: { kind: 'access' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/the partner sets the conditions/)).toBeVisible()
    await expect(canvas.getByRole('link', { name: 'Impresso Corpus Catalogue' })).toBeVisible()
  }
}

/** Below "Requirements", where the exclamation mark means that something is still to be done. */
export const Requirements: Story = {
  args: { kind: 'requirements' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Required')).toBeVisible()
  }
}
