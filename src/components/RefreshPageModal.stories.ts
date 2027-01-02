import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn, screen, waitFor } from 'storybook/test'
import RefreshPageModal from './RefreshPageModal.vue'

const meta = {
  component: RefreshPageModal,
  args: { reason: 'newVersion', onDismiss: fn(), onRefresh: fn() }
} satisfies Meta<typeof RefreshPageModal>

export default meta
type Story = StoryObj<typeof meta>

const expectTitle = (title: string) =>
  // the dialog fades in
  waitFor(() => expect(screen.getByText(title)).toBeVisible())

/** A new version was deployed while the page was open. */
export const NewVersion: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expectTitle('A new version of Impresso is available')
    await userEvent.click(canvas.getByRole('button', { name: 'Refresh the page' }))
    await expect(args.onRefresh).toHaveBeenCalledOnce()
    await expect(args.onDismiss).not.toHaveBeenCalled()
  }
}

/** The file could not be loaded, but there is no new version. */
export const ConnectionProblem: Story = {
  args: { reason: 'connection' },
  play: () => expectTitle('The page could not be loaded')
}

/** The user can stay on the page, for example to copy text they have typed. */
export const Dismissed: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expectTitle('A new version of Impresso is available')
    await userEvent.click(canvas.getByRole('button', { name: 'Not now' }))
    await expect(args.onDismiss).toHaveBeenCalledOnce()
    await expect(args.onRefresh).not.toHaveBeenCalled()
  }
}
