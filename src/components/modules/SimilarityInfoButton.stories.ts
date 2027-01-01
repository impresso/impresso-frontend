import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, screen } from 'storybook/test'
import { getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import SimilarityInfoButton from './SimilarityInfoButton.vue'

const faq = [
  {
    id: 'how-do-search-modes-work',
    title: 'How do search modes work?',
    summary: 'Keywords finds words, Semantic finds similar content.',
    description: ['Full answer']
  }
]

const meta = {
  component: SimilarityInfoButton,
  tags: ['autodocs'],
  parameters: {
    msw: {
      handlers: [
        http.get(import.meta.env.VITE_FAQ_JSON_URL, () =>
          HttpResponse.json({ en: { groups: [{ title: 'Search', faq }] } })
        )
      ]
    }
  },
  decorators: [
    () => ({
      setup() {
        const component = { template: '<div />' }
        getCurrentInstance()!.appContext.app.use(
          createRouter({
            history: createMemoryHistory(),
            routes: [
              { path: '/', component },
              { path: '/faq', name: 'faq', component }
            ]
          })
        )
      },
      template: '<div class="p-5" style="min-height: 300px"><story /></div>'
    })
  ]
} satisfies Meta<typeof SimilarityInfoButton>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** The explanation links to the FAQ answer on the search modes. */
export const Open: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'How are similar results chosen?' }))
    await expect(screen.getByRole('tooltip')).toHaveTextContent(
      'Keywords and filters are applied first.'
    )
    await expect(await screen.findByRole('link', { name: /more info/i })).toHaveAttribute(
      'href',
      '/faq#how-do-search-modes-work'
    )
  }
}
