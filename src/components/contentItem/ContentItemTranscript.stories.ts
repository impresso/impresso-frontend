import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fireEvent, waitFor } from 'storybook/test'
import { MockContentItemWithLines } from '.storybook/mockData/contentItemWithLines'
import { installHelpRouter } from '.storybook/mockData/textAnalysisHelp'
import type { ContentItem } from '@/models/generated/canonical/contentItem'
import ContentItemTranscript from './ContentItemTranscript.vue'

const withoutLines: ContentItem = {
  ...MockContentItemWithLines,
  facsimile: {
    ...MockContentItemWithLines.facsimile,
    pages: MockContentItemWithLines.facsimile?.pages?.map(page => ({
      ...page,
      lineCoordinates: undefined
    }))
  }
}

const meta = {
  component: ContentItemTranscript,
  render: args => ({
    components: { ContentItemTranscript },
    setup() {
      installHelpRouter()
      return { args }
    },
    template: '<ContentItemTranscript v-bind="args" />'
  }),
  args: { contentItem: MockContentItemWithLines }
} satisfies Meta<typeof ContentItemTranscript>

export default meta
type Story = StoryObj<typeof meta>

const getLine = (canvasElement: HTMLElement, line: number) =>
  canvasElement.querySelector<HTMLElement>(`[data-line="${line}"]`)!

const waitForFacsimile = (canvasElement: HTMLElement) =>
  waitFor(() => expect(canvasElement.querySelectorAll('.overlay')).toHaveLength(4), {
    timeout: 8000
  })

/** Hovering over a line marks it on the facsimile, clicking it also moves there. */
export const SelectedLine: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await waitForFacsimile(canvasElement)
    const line = getLine(canvasElement, 12)
    await userEvent.hover(line)
    await waitFor(() => expect(canvasElement.querySelector('.highlight')).toBeInTheDocument())
    await expect(line).not.toHaveAttribute('aria-current')

    await userEvent.click(line)
    await expect(line).toHaveAttribute('aria-current', 'true')
  }
}

/** Clicking the facsimile selects the line at this place in the transcript. */
export const LineSelectedOnFacsimile: Story = {
  play: async ({ canvasElement }) => {
    await waitForFacsimile(canvasElement)
    const region = canvasElement.querySelector<HTMLElement>('.overlay[data-id="0-2"]')!
    const { left, top, width, height } = region.getBoundingClientRect()
    await fireEvent.pointerDown(region, {
      clientX: left + width / 2,
      clientY: top + height / 2
    })
    await waitFor(() =>
      expect(canvasElement.querySelector('[aria-current="true"]')).toBeInTheDocument()
    )
    await expect(canvasElement.querySelector('.highlight')).toBeInTheDocument()
  }
}

/** Without line coordinates, only whole regions can be selected. */
export const WithoutLineCoordinates: Story = {
  args: { contentItem: withoutLines },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await waitForFacsimile(canvasElement)
    await expect(canvasElement.querySelector('[data-line]')).toBeNull()
    await userEvent.click(canvas.getByRole('heading', { name: /transcript/i }))
    await userEvent.click(canvasElement.querySelectorAll('.ContentItemTranscript__region')[1])
    await waitFor(() =>
      expect(canvasElement.querySelector('.overlay[data-id="0-1"]')).toHaveClass('active')
    )
    await expect(canvasElement.querySelector('.highlight')).toBeNull()
  }
}
