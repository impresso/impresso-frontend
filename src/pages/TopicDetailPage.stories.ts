import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, screen } from 'storybook/test'
import { installHelpRouter, textAnalysisHelp } from '.storybook/mockData/textAnalysisHelp'
import TopicDetailPage from './TopicDetailPage.vue'

const topic = {
  id: 'tm-fr-all-v3.0_tp87_fr',
  label: 'Education and schools',
  language: 'fr',
  words: []
}

const meta = {
  component: TopicDetailPage,
  render: () => ({
    components: { TopicDetailPage },
    setup() {
      const router = installHelpRouter()
      void router.push({ name: 'topicContentItems', params: { topic_id: topic.id } })
    },
    template: '<div style="height: 90vh"><TopicDetailPage /></div>'
  }),
  parameters: {
    msw: {
      handlers: [textAnalysisHelp, http.get('/api/topics/:id', () => HttpResponse.json(topic))]
    }
  }
} satisfies Meta<typeof TopicDetailPage>

export default meta
type Story = StoryObj<typeof meta>

export const LabelHelp: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole('button', { name: /about AI-generated topic labels/i })
    )
    const link = await screen.findByRole('link', { name: /more info/i })
    await expect(screen.getByRole('tooltip')).toHaveTextContent('Impresso uses generative AI')
    await expect(link).toHaveAttribute('href', '/faq#how-are-topic-labels-generated')
    await expect(canvas.getByText(topic.id)).toBeVisible()
  }
}
