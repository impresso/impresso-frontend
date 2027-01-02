import { accessHelp } from '.storybook/mockData/accessHelp'
import { installHelpRouter } from '.storybook/mockData/textAnalysisHelp'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import PlansModal from '@/components/PlansModal.vue'
import { MockPlansModalContent } from '.storybook/mockData/plans'
import { http, HttpResponse } from 'msw'
import { expect, screen, waitFor } from 'storybook/test'

const meta: Meta<typeof PlansModal> = {
  title: 'Components/PlansModal',
  component: PlansModal,
  tags: ['autodocs'],
  render: args => {
    return {
      setup() {
        installHelpRouter()
        return { args }
      },
      components: { PlansModal },
      template:
        '<div style="height: 800px; width: 100%"><PlansModal v-bind="args"></PlansModal></div>'
    }
  },
  parameters: {
    msw: {
      handlers: [
        accessHelp,
        http.get('/datalab/contents/plans.json', () => {
          return HttpResponse.json(MockPlansModalContent)
        })
      ]
    }
  }
}

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    isVisible: true,
    modalTitle: 'User plans overview',
    title: 'Impresso User Plans',
    userPlan: 'plan-basic',

    acceptedTermsDate: '2021-09-01T00:00:00.000Z'
  },
  play: async () => {
    // From less to more restricted
    await screen.findByText(/Semantic Enrichments/, { selector: 'h4' })
    const groups = screen.getAllByRole('heading', { level: 4 }).map(h => h.textContent)
    await expect(groups).toEqual([
      '→ Metadata',
      '→ Semantic Enrichments',
      '→ Public Data Domain',
      '→ Protected Data Domain'
    ])
  }
}

/** A guest can explore, but needs an account to export. */
export const Guest: Story = {
  args: { ...Default.args, userPlan: 'guest', acceptedTermsDate: null }
}

/** The table scrolls in both directions, and the names of the plans stay above their columns. */
export const NarrowScreen: Story = {
  args: Default.args,
  globals: { viewport: { value: 'mobile1' } },
  play: async () => {
    const group = await screen.findByText(/Protected Data Domain/, { selector: 'h4' })
    const table = group.closest('.PlansContent__table')!
    const left = (element: Element) => Math.round(element.getBoundingClientRect().left)
    const rows = [...table.querySelectorAll('.row')]
    await expect(new Set(rows.map(left)).size).toBe(1)
    await expect(new Set(rows.map(row => row.clientWidth)).size).toBe(1)

    table.scrollTop = table.scrollHeight
    const plan = screen.getByRole('heading', { level: 2, name: /Basic User/ })
    const offset = () => plan.getBoundingClientRect().top - table.getBoundingClientRect().top
    await waitFor(() => expect(Math.abs(offset() - 40)).toBeLessThanOrEqual(40))
  }
}
