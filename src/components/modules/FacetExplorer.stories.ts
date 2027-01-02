import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn } from 'storybook/test'
import Bucket from '@/models/Bucket'
import { useSelectionMonitorStore } from '@/stores/selectionMonitor'
import FacetExplorer from './FacetExplorer.vue'

const meta: Meta<typeof FacetExplorer> = {
  component: FacetExplorer,
  args: {
    filterType: 'newspaper',
    itemType: 'newspaper',
    buckets: [
      { id: 'NZZ', name: 'Neue Zürcher Zeitung', count: 4210 },
      { id: 'GDL', name: 'Gazette de Lausanne', count: 1830 },
      { id: 'IMP', name: "L'Impartial", count: 1 }
    ].map(
      ({ id, name, count }) =>
        new Bucket({ value: id, label: name, count, type: 'newspaper', item: {} })
    ),
    'onUpdate:modelValue': fn()
  },
  decorators: [() => ({ template: '<div style="max-width: 480px"><story /></div>' })]
}

export default meta
type Story = StoryObj<typeof meta>

/** The name opens the details, and only the checkbox selects an option. */
export const MediaSources: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const [checkbox] = canvas.getAllByRole('checkbox')
    const name = canvas.getByRole('button', { name: /Neue Zürcher Zeitung/ })

    await userEvent.click(name)
    await expect(useSelectionMonitorStore().item).toMatchObject({ id: 'NZZ' })
    await expect(checkbox).not.toBeChecked()

    checkbox.focus()
    await userEvent.keyboard(' ')
    await expect(checkbox).toBeChecked()
    await userEvent.tab()
    await expect(name).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(checkbox).toBeChecked()

    await userEvent.click(canvas.getByRole('button', { name: /add selected option/i }))
    await expect(args['onUpdate:modelValue']).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'newspaper', q: ['NZZ'] })
    )
  }
}

export const Languages: Story = {
  args: {
    filterType: 'language',
    itemType: 'language',
    buckets: ['de', 'fr', 'lb'].map(
      (id, i) => new Bucket({ value: id, count: 900 - i * 250, type: 'language', item: {} })
    )
  }
}
