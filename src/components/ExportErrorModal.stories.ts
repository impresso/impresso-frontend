import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn, screen, waitFor } from 'storybook/test'
import ExportErrorModal from './ExportErrorModal.vue'

const meta = {
  component: ExportErrorModal,
  args: { errorKind: 'generic', onDismiss: fn() }
} satisfies Meta<typeof ExportErrorModal>

export default meta
type Story = StoryObj<typeof meta>

const expectTitle = (title: string) =>
  // the dialog fades in
  waitFor(() => expect(screen.getByText(title)).toBeVisible())

/** Closing the dialog asks the parent to clear the error. */
export const Generic: Story = {
  play: async ({ args, userEvent }) => {
    await expectTitle('The export could not be started')
    await userEvent.click(screen.getByRole('button', { name: /close/i }))
    await expect(args.onDismiss).toHaveBeenCalled()
  }
}

export const InProgress: Story = {
  args: { errorKind: 'inProgress' },
  play: () => expectTitle('An export is already running')
}

export const Busy: Story = {
  args: { errorKind: 'busy' },
  play: () => expectTitle('The export service is busy')
}
