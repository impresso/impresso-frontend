import type { Meta, StoryObj } from '@storybook/vue3-vite'
import ModalDraggable from '@/components/ModalDraggable.vue'
import type { ModalDraggableProps } from '@/components/ModalDraggable.vue'
import { expect } from 'storybook/test'

const meta: Meta<typeof ModalDraggable> = {
  title: 'modals/ModalDraggable',
  component: ModalDraggable,
  tags: ['autodocs'],
  render: args => {
    return {
      components: {
        ModalDraggable
      },
      setup() {
        return { args }
      },
      template: `
        <div style="position: relative; width: 500px; height: 400px; border: 1px dashed #ced4da; overflow: hidden;">
          <ModalDraggable
            v-bind="args"
            class="bg-light border border-dark rounded shadow"
          >
            <template #header="{ isReduced, toggleReduced }">
              <div class="p-2 d-flex justify-content-between align-items-center bg-dark text-white border-bottom border-dark rounded-top gap-2">
                <span class="very-small-caps-bold">Draggable modal</span>
                <button
                  type="button"
                  class="btn btn-sm btn-outline-light"
                  @click.stop="toggleReduced()"
                >
                  {{ isReduced ? '+' : '-' }}
                </button>
              </div>
            </template>

            <div style="padding: 12px; font-size: 12px; color: #495057; min-width: 240px;">
              Drag this box and use the button to reduce it to the bottom-right corner.
            </div>
          </ModalDraggable>
        </div>
      `
    }
  }
}

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    zIndex: 2,
    respectBoundaries: true,
    centerOnMount: true
  } as ModalDraggableProps
}

/** The default header, in the bottom left corner, with four dots that tell it can be dragged. */
export const BottomLeftWithDragHint: Story = {
  args: {
    title: 'Draggable modal',
    respectBoundaries: true,
    bottomLeftOnMount: true,
    showDragHint: true
  },
  render: args => ({
    components: { ModalDraggable },
    setup() {
      return { args }
    },
    template: `
      <div data-testid="container" style="position: relative; width: 500px; height: 400px; border: 1px dashed #ced4da; overflow: hidden;">
        <ModalDraggable v-bind="args" class="bg-light border border-dark rounded shadow">
          <div class="p-2 small">Drag this box by its title.</div>
        </ModalDraggable>
      </div>
    `
  }),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByTitle('Drag to move')).toBeVisible()

    // It stays in this corner when it is reduced.
    const container = canvas.getByTestId('container').getBoundingClientRect()
    await userEvent.click(canvas.getByRole('button', { name: 'Reduce' }))
    const button = canvas.getByRole('button', { name: 'Restore' }).getBoundingClientRect()
    await expect(button.right).toBeLessThan(container.left + container.width / 2)
    await expect(button.top).toBeGreaterThan(container.top + container.height / 2)
    await expect(button.bottom).toBeLessThan(container.bottom)
    await userEvent.click(canvas.getByRole('button', { name: 'Restore' }))
    await expect(canvas.getByText('Drag this box by its title.')).toBeVisible()
  }
}
