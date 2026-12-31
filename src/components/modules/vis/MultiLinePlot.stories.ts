import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { ref } from 'vue'
import MultiLinePlot, { type ItemsSet } from './MultiLinePlot.vue'

const meta: Meta<typeof MultiLinePlot> = {
  title: 'Modules/Vis/MultiLinePlot',
  component: MultiLinePlot,
  tags: ['autodocs'],
  argTypes: {
    height: { control: 'number', description: 'Chart height in pixels' },
    itemsSets: { control: 'object', description: 'Array of line datasets' }
  }
}

export default meta

type Story = StoryObj<typeof MultiLinePlot>

function makeYearlyData(label: string, seed: number, startYear = 1900, endYear = 2000): ItemsSet {
  let v = seed
  const items = []
  for (let year = startYear; year <= endYear; year++) {
    v = Math.max(0, v + (Math.random() - 0.48) * seed * 0.3)
    items.push({ time: new Date(year, 0, 1), value: Math.round(v) })
  }
  return { label, items }
}

const defaultItemsSets: ItemsSet[] = [
  makeYearlyData('Le Temps', 500),
  makeYearlyData('Gazette de Lausanne', 300),
  makeYearlyData('Journal de Genève', 200)
]

export const Default: Story = {
  args: {
    itemsSets: defaultItemsSets,
    height: 300
  }
}

export const SingleLine: Story = {
  args: {
    itemsSets: [makeYearlyData('Le Temps', 400)],
    height: 250
  }
}

export const WithValueFormatter: Story = {
  args: {
    itemsSets: defaultItemsSets,
    height: 300,
    roundValueFn: (v: number) => `${(v / 1000).toFixed(1)}k`
  }
}

export const TallChart: Story = {
  args: {
    itemsSets: defaultItemsSets,
    height: 500
  }
}

const emptyMessage = 'No content items match your filters.'

/** A line without items, as for filters that match no content items. */
export const Empty: Story = {
  args: {
    itemsSets: [{ label: 'europa', items: [] }],
    height: 300
  },
  render: args => ({
    components: { MultiLinePlot },
    setup: () => ({ args, emptyMessage }),
    template: `
      <MultiLinePlot v-bind="args">
        <template #empty><em>{{ emptyMessage }}</em></template>
      </MultiLinePlot>
    `
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByText(emptyMessage)).toBeVisible()
    await expect(canvas.queryByText('europa')).not.toBeInTheDocument()
  }
}

/** The filters change: the plot goes from data to empty, and back. */
export const DataToEmptyAndBack: Story = {
  args: {
    itemsSets: [makeYearlyData('europa', 400)],
    height: 300
  },
  render: args => ({
    components: { MultiLinePlot },
    setup: () => ({ args, emptyMessage, isEmpty: ref(false) }),
    template: `
      <button class="btn btn-outline-primary btn-sm" @click="isEmpty = !isEmpty">
        {{ isEmpty ? 'Show data' : 'Remove data' }}
      </button>
      <MultiLinePlot
        v-bind="args"
        :items-sets="isEmpty ? [{ label: 'europa', items: [] }] : args.itemsSets"
      >
        <template #empty><em>{{ emptyMessage }}</em></template>
      </MultiLinePlot>
    `
  }),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('europa')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Remove data' }))
    await expect(await canvas.findByText(emptyMessage)).toBeVisible()
    await expect(canvas.queryByText('europa')).not.toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: 'Show data' }))
    await expect(await canvas.findByText('europa')).toBeVisible()
    await expect(canvas.queryByText(emptyMessage)).not.toBeInTheDocument()
  }
}
