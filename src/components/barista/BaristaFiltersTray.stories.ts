import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn } from 'storybook/test'
import BaristaFiltersTray from './BaristaFiltersTray.vue'
import type { BaristaFiltersTrayProps } from './BaristaFiltersTray.vue'
import {
  MockBaristaSearchFilters,
  MockBaristaSuggestedFilters,
  MockBaristaSuggestedFiltersWithItems
} from '.storybook/mockData/baristaFilters'

/**
 * Filters built by Barista, shared by the full (`panel`) and the compact (`bar`) Barista views.
 * It tells the user what applying the filters changes compared to the current search.
 */
const meta: Meta<typeof BaristaFiltersTray> = {
  title: 'Barista/BaristaFiltersTray',
  component: BaristaFiltersTray,
  tags: ['autodocs'],
  args: {
    suggestedFilters: MockBaristaSuggestedFilters,
    filtersWithItems: MockBaristaSuggestedFiltersWithItems,
    currentFilters: MockBaristaSearchFilters,
    onChanged: fn(),
    onApply: fn()
  },
  render: args => ({
    components: { BaristaFiltersTray },
    setup() {
      return { args }
    },
    template: `
      <div style="width: 21.5rem; height: 420px; padding: 1rem; border: 1px solid var(--clr-grey-600); border-radius: var(--border-radius-md)">
        <BaristaFiltersTray v-bind="args" />
      </div>
    `
  })
}

export default meta
type Story = StoryObj<typeof meta>

export const Panel: Story = {
  args: { variant: 'panel' } as BaristaFiltersTrayProps
}

export const PanelMatchingSearch: Story = {
  args: {
    variant: 'panel',
    // the filters of the search leave out the default precision
    currentFilters: MockBaristaSuggestedFilters.map(filter => ({ ...filter, precision: undefined }))
  } as BaristaFiltersTrayProps,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('These filters match your current search.')).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Apply to search' })).toBeDisabled()
  }
}

export const PanelEmpty: Story = {
  args: {
    variant: 'panel',
    suggestedFilters: [],
    filtersWithItems: []
  } as BaristaFiltersTrayProps
}

export const Bar: Story = {
  args: { variant: 'bar' } as BaristaFiltersTrayProps
}

export const BarOpen: Story = {
  args: { variant: 'bar', defaultOpen: true } as BaristaFiltersTrayProps
}

/** Every filter has a button that removes it, without opening its menu. */
export const RemoveFilter: Story = {
  args: { variant: 'panel' } as BaristaFiltersTrayProps,
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getAllByRole('button', { name: /^Remove filter/ })[0])
    await expect(args.onChanged).toHaveBeenCalledWith(MockBaristaSuggestedFiltersWithItems.slice(1))
  }
}
