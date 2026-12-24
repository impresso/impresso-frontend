import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import ContentItemTopics from './ContentItemTopics.vue'

const topic = (label: string, relevance: number) => ({
  id: `tm-${label.toLowerCase().replace(/ /g, '-')}`,
  label,
  relevance,
  languageCode: 'fr'
})

const meta: Meta<typeof ContentItemTopics> = {
  component: ContentItemTopics,
  tags: ['autodocs'],
  args: {
    topicClasses: 'col-12 col-lg-6',
    topics: [
      topic('Public works', 0.229),
      topic('Accidents and fires', 0.186),
      topic('Technology and engineering', 0.147),
      topic('Food market prices', 0.115),
      topic('Labor movement', 0.066),
      topic('Public budgets', 0.064),
      topic('Household goods', 0.051)
    ]
  }
}

export default meta
type Story = StoryObj<typeof meta>

/** All topics, as on the page of a content item. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Household goods')).toBeVisible()
    await expect(canvas.queryByRole('button', { name: /more/ })).not.toBeInTheDocument()
  }
}

/** The two strongest topics, as in a list of results. The button shows the others. */
export const Compact: Story = {
  args: { compact: true },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('Accidents and fires')).toBeVisible()
    await expect(canvas.queryByText('Food market prices')).not.toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: '+5 more' }))
    await expect(canvas.getByText('Household goods')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'show less' }))
    await expect(canvas.queryByText('Household goods')).not.toBeInTheDocument()
  }
}

/** Without a topic of at least 10%, only the strongest one is shown. */
export const CompactWeakTopics: Story = {
  args: {
    compact: true,
    topics: [topic('Crime and policing', 0.098), topic('Eastern Question news', 0.078)]
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Crime and policing')).toBeVisible()
    await expect(canvas.getByRole('button', { name: '+1 more' })).toBeVisible()
  }
}

/** Nothing is hidden, so there is no button. */
export const CompactSingleTopic: Story = {
  args: { compact: true, topics: [topic('Public works', 0.802)] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Public works')).toBeVisible()
    await expect(canvas.queryByRole('button', { name: /more/ })).not.toBeInTheDocument()
  }
}
