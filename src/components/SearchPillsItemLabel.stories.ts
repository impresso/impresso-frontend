import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import SearchPillsItemLabel from './SearchPillsItemLabel.vue'
import type { SearchPillsItemLabelProps } from './SearchPillsItemLabel.vue'

const meta: Meta<typeof SearchPillsItemLabel> = {
  title: 'Components/SearchPillsItemLabel',
  component: SearchPillsItemLabel,
  tags: ['autodocs'],
  render: args => ({
    components: { SearchPillsItemLabel },
    setup() {
      return { args }
    },
    template: `
      <div style="padding: 16px; text-align: start;">
        <SearchPillsItemLabel v-bind="args" />
      </div>
    `
  })
}

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    label: {
      tokens: [
        { type: 'text', value: 'Lausanne' },
        { type: 'text', value: 'Geneva' }
      ],
      operatorKey: 'op.or',
      hiddenCount: 0,
      classNames: ['sp-labelled']
    },
    contextClass: 'include'
  } as SearchPillsItemLabelProps
}

const stringLabel = (operatorKey: string, ...values: string[]) => ({
  tokens: values.map(value => ({ type: 'text' as const, value })),
  operatorKey,
  hiddenCount: 0,
  classNames: ['sp-string'],
  includePrecision: true
})

export const ExactAlternatives: Story = {
  args: { label: stringLabel('op.or', 'vente', 'vins'), precision: 'exact' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent(/"vente"\s*or\s*"vins"/i)
  }
}

export const ExactPhrase: Story = {
  args: { label: stringLabel('op.or', 'vente or vins'), precision: 'exact' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent('"vente or vins"')
  }
}

export const WordsCloseTogether: Story = {
  args: { label: stringLabel('op.or', '"vente vins"~5'), precision: 'exact' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent('"vente vins"~5')
  }
}

export const Fuzzy: Story = {
  args: { label: stringLabel('op.and', 'vente', 'vins'), precision: 'fuzzy' }
}

export const AnyWord: Story = {
  args: { label: stringLabel('op.or', 'vente vins'), precision: 'soft' }
}
