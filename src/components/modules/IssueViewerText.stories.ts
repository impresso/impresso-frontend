import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect } from 'storybook/test'
import { accessHelp } from '.storybook/mockData/accessHelp'
import { MockContentItemPublicDomain } from '.storybook/mockData/contentItems'
import { installHelpRouter } from '.storybook/mockData/textAnalysisHelp'
import type { ContentItem } from '@/models/generated/canonical/contentItem'
import IssueViewerText from './IssueViewerText.vue'

/** A content item whose region coordinates cannot be placed on the facsimile. */
const withoutRegions: ContentItem = {
  ...MockContentItemPublicDomain,
  facsimile: { ...MockContentItemPublicDomain.facsimile, isCoordinatesConverted: false }
}

const show = (contentItem: ContentItem): Pick<Story, 'args' | 'parameters'> => ({
  args: { contentItem },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/content-items/:id', () => HttpResponse.json(contentItem)),
        accessHelp
      ]
    }
  }
})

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
  args: { article_id: MockContentItemPublicDomain.id, withIIIFViewer: true }
} satisfies Meta<typeof IssueViewerText>

export default meta
type Story = StoryObj<typeof meta>

/** The transcript stays readable when the facsimile cannot be shown next to it. */
export const WithoutFacsimileRegions: Story = {
  ...show(withoutRegions),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent(/open the "Facsimile" tab/)
    await expect(canvas.getByText(/Le prince de Bismarck est parfaitement remis/)).toBeVisible()
    await expect(canvas.getByRole('button', { name: /copy text/i })).toBeEnabled()
  }
}

/** Users without access read why, instead of the placeholder the server sends. */
export const WithoutTranscriptAccess: Story = {
  ...show({
    ...withoutRegions,
    access: { dataDomain: 'prt', copyright: 'in_cpy', accessBitmaps: {} },
    text: { ...withoutRegions.text, content: '[REDACTED]' }
  } as ContentItem),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/available with a different plan/)).toBeVisible()
    await expect(canvas.queryByText(/REDACTED/)).toBeNull()
    await expect(canvas.queryByRole('button', { name: /copy text/i })).toBeNull()
  }
}

export const WithoutTranscript: Story = {
  ...show({ ...withoutRegions, text: { ...withoutRegions.text, content: '' } } as ContentItem),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/No transcript available/)).toBeVisible()
    await expect(canvas.queryByRole('button', { name: /copy text/i })).toBeNull()
  }
}
