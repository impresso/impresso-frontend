import type { Meta, StoryObj } from '@storybook/vue3-vite'
import SourceOverviewNavigator from './SourceOverviewNavigator.vue'
import type { SourceOverviewNavigatorProps } from './SourceOverviewNavigator.vue'
import { expect } from 'storybook/test'

const meta: Meta<typeof SourceOverviewNavigator> = {
  title: 'SourceOverview/SourceOverviewNavigator',
  component: SourceOverviewNavigator,
  tags: ['autodocs'],
  render: args => {
    return {
      components: {
        SourceOverviewNavigator
      },
      setup() {
        return { args }
      },
      template: `
        <div style="position: relative; width: 400px; height: 400px; border: 1px dashed #ced4da;">
          <SourceOverviewNavigator v-bind="args">
            <div style="padding: 12px; font-size: 12px; color: #495057;">
              Drag me around
            </div>
          </SourceOverviewNavigator>
        </div>
      `
    }
  }
}

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    width: 200,
    height: 200,
    initialX: 20,
    initialY: 20
  } as SourceOverviewNavigatorProps
}

/** The map shows the visible part of the timeline as a blue frame. */
export const WithMap: Story = {
  args: {
    tooltipPosition: {
      scrollTop: 0,
      scrollLeft: 0,
      scrollWidth: 1200,
      scrollHeight: 1600,
      clientWidth: 600,
      clientHeight: 400
    }
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText(/Map of the whole timeline/)).toBeVisible()
    await expect(canvas.getByTitle('Drag to move')).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Reduce navigator' }))
    await expect(canvas.queryByText(/Map of the whole timeline/)).toBeNull()
    await expect(canvas.queryByTitle('Drag to move')).toBeNull()

    await userEvent.click(canvas.getByRole('button', { name: 'Restore navigator' }))
    await expect(canvas.getByText(/Map of the whole timeline/)).toBeVisible()
  }
}

export const Reduced: Story = {
  args: { ...WithMap.args, reduced: true } as Story['args']
}
