import { accessHelp } from '.storybook/mockData/accessHelp'
import { installHelpRouter } from '.storybook/mockData/textAnalysisHelp'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import PlansModal from '@/components/PlansModal.vue'
import { MockPlansModalContent } from '.storybook/mockData/plans'
import { http, HttpResponse } from 'msw'
import { expect, screen } from 'storybook/test'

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
