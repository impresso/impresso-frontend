import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn, screen, waitFor } from 'storybook/test'
import { ref } from 'vue'
import type { ExportErrorKind } from '@/composables/useCsvExport'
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

/** A retry can fail while the closed dialog still fades out. The new error is shown too. */
export const FailsAgainWhileClosing: Story = {
  render: () => ({
    components: { ExportErrorModal },
    setup() {
      const errorKind = ref<ExportErrorKind | null>('generic')
      return { errorKind }
    },
    template: `
      <button type="button" @click="errorKind = 'busy'">Export again</button>
      <ExportErrorModal :errorKind="errorKind" @dismiss="errorKind = null" />
    `
  }),
  play: async ({ canvas, userEvent }) => {
    await expectTitle('The export could not be started')
    await userEvent.click(screen.getByRole('button', { name: /close/i }))
    await userEvent.click(canvas.getByRole('button', { name: 'Export again' }))
    // longer than the dialog needs to fade out
    await new Promise(resolve => setTimeout(resolve, 700))
    await expectTitle('The export service is busy')
  }
}
