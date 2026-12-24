import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect } from 'storybook/test'
import { installHelpRouter } from '.storybook/mockData/textAnalysisHelp'
import type { Filter, Issue } from '@/models'
import IssueViewerSidebar from './IssueViewerSidebar.vue'

const faq = [
  {
    id: 'how-search-work-with-search-filters',
    title: 'Why are some of my search filters ignored?',
    summary: 'Ignored filters do not restrict your search results.',
    description: ['Full answer']
  }
]

const text = { type: 'string', q: 'grippe' } as Filter
const clusterSize = { type: 'textReuseClusterSize', q: ['2', '10'] } as Filter
const dayDelta = { type: 'textReuseClusterDayDelta', q: ['0', '100'] } as Filter

const meta = {
  component: IssueViewerSidebar,
  parameters: {
    msw: {
      handlers: [
        http.get(import.meta.env.VITE_FAQ_JSON_URL, () =>
          HttpResponse.json({ en: { groups: [{ title: 'Search Features', faq }] } })
        )
      ]
    }
  },
  render: args => ({
    components: { IssueViewerSidebar },
    setup() {
      installHelpRouter()
      return { args }
    },
    template: '<div class="d-flex" style="height: 32rem"><IssueViewerSidebar v-bind="args" /></div>'
  }),
  args: {
    issue: { id: 'IMP-2017-12-15-a' } as Issue,
    selectedContentItemId: '',
    contentItems: [],
    allowedFilters: [text],
    ignoredFilters: [],
    currentFilters: [text]
  }
} satisfies Meta<typeof IssueViewerSidebar>

export default meta
type Story = StoryObj<typeof meta>

/** Filters that do not apply to content items are counted, listed and explained. */
export const IgnoredFilters: Story = {
  args: {
    ignoredFilters: [clusterSize, dayDelta],
    currentFilters: [text, clusterSize, dayDelta]
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText(/2 search filters can't be applied/)).toBeVisible()
    await userEvent.click(await canvas.findByRole('button', { name: faq[0].title }))
    await expect(canvas.getByText(faq[0].summary)).toBeVisible()
    await userEvent.click(canvas.getByText('Details'))
    await expect(canvas.getByRole('tooltip')).toHaveTextContent(/cluster size/i)
  }
}

export const AllFiltersApply: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(/can't be applied/)).toBeNull()
    await expect(canvas.getByRole('checkbox')).toBeEnabled()
  }
}

export const NoFilters: Story = {
  args: { allowedFilters: [], currentFilters: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox')).toBeDisabled()
    await expect(canvas.getByText(/no filters are active/)).toBeVisible()
  }
}
