import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, waitFor } from 'storybook/test'
import { MockContentItemWithLines } from '.storybook/mockData/contentItemWithLines'
import { installHelpRouter } from '.storybook/mockData/textAnalysisHelp'
import IssueViewerText from './IssueViewerText.vue'

const meta = {
  component: IssueViewerText,
  render: args => ({
    components: { IssueViewerText },
    setup() {
      installHelpRouter()
      return { args }
    },
    template: '<IssueViewerText v-bind="args" />'
  }),
  args: {
    article_id: MockContentItemWithLines.id,
    contentItem: MockContentItemWithLines,
    withIIIFViewer: true
  },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/content-items/:id', () => HttpResponse.json(MockContentItemWithLines))
      ]
    }
  }
} satisfies Meta<typeof IssueViewerText>

export default meta
type Story = StoryObj<typeof meta>

/** The issue viewer links lines and facsimile like the content item page. */
export const SelectedLine: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('.overlay')).toHaveLength(4), {
      timeout: 8000
    })
    const line = canvasElement.querySelector<HTMLElement>('[data-line="12"]')!
    await userEvent.click(line)
    await expect(line).toHaveAttribute('aria-current', 'true')
    await expect(canvasElement.querySelector('.highlight')).toBeInTheDocument()
  }
}
