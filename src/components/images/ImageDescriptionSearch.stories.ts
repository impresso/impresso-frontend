import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn } from 'storybook/test'
import ImageDescriptionSearch from './ImageDescriptionSearch.vue'

const meta = {
  component: ImageDescriptionSearch,
  tags: ['autodocs'],
  args: { isLoggedIn: true, 'onUpdate:modelValue': fn() }
} satisfies Meta<typeof ImageDescriptionSearch>

export default meta
type Story = StoryObj<typeof meta>

/** The search starts with Enter or the button, not while typing. */
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: /Describe the image/ })
    await userEvent.type(input, 'a crowd in front of a train station')
    await expect(args['onUpdate:modelValue']).not.toHaveBeenCalled()
    await userEvent.type(input, '{Enter}')
    await expect(args['onUpdate:modelValue']).toHaveBeenCalledWith(
      'a crowd in front of a train station'
    )
  }
}

/** The current description can be changed or removed. */
export const WithDescription: Story = {
  args: { modelValue: 'a crowd in front of a train station' },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Remove the description' }))
    await expect(args['onUpdate:modelValue']).toHaveBeenCalledWith('')
  }
}

/** Without an account the field explains why it can't be used. */
export const LoggedOut: Story = {
  args: { isLoggedIn: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox')).toBeDisabled()
    await expect(canvas.getByText('Log in to find images by describing them.')).toBeVisible()
  }
}
