import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn } from 'storybook/test'
import { useSelectionMonitorStore } from '@/stores/selectionMonitor'
import VizBar from './VizBar.vue'

const meta = {
  component: VizBar,
  args: { onClick: fn() },
  decorators: [() => ({ template: '<div style="max-width: 320px"><story /></div>' })]
} satisfies Meta<typeof VizBar>

export default meta
type Story = StoryObj<typeof meta>

/** The name opens the details of the item. */
export const Person: Story = {
  args: {
    id: 'Q7322',
    type: 'person',
    item: { id: 'Q7322', name: 'Pierre de Coubertin' },
    percent: 70,
    count: 1234
  },
  play: async ({ args, canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Pierre de Coubertin' })
    await expect(button.querySelector('svg')).toBeNull()
    await userEvent.click(button)
    await expect(args.onClick).toHaveBeenCalledOnce()
    await expect(useSelectionMonitorStore().item).toMatchObject({ id: 'Q7322' })
  }
}

/** A search result shows the share of a topic. Its long name wraps. */
export const Topic: Story = {
  args: {
    id: 'tm-fr-all-v2.0_tp01_fr',
    type: 'topic',
    item: {
      id: 'tm-fr-all-v2.0_tp01_fr',
      language: 'fr',
      label: 'olympique · jeux · athlète · comité · stade · médaille · épreuve · international'
    },
    percent: 35,
    showPercent: true,
    showBorder: true
  }
}

/** Inspect & Compare handles the click itself, for the right column. */
export const ClickHandledByParent: Story = {
  args: {
    ...Person.args,
    id: 'Q90',
    type: 'location',
    item: { id: 'Q90', name: 'Paris' },
    defaultClickActionDisabled: true
  },
  play: async ({ args, canvas, userEvent }) => {
    const store = useSelectionMonitorStore()
    const shown = store.item
    await userEvent.click(canvas.getByRole('button', { name: 'Paris' }))
    await expect(args.onClick).toHaveBeenCalledWith({
      params: { item: { id: 'Q90', name: 'Paris' }, type: 'location' },
      defaultActionExecuted: false
    })
    await expect(store.item).toEqual(shown)
  }
}
