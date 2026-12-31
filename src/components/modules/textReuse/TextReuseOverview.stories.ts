import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect } from 'storybook/test'
import TextReuseOverview from './TextReuseOverview.vue'

const names: Record<string, string[]> = {
  language: ['fr', 'de'],
  newspaper: ["L'Express", "L'Impartial", 'Gazette de Lausanne'],
  country: ['CH', 'FR'],
  person: ['Napoleon I', 'Victor Hugo'],
  location: ['Paris', 'Lausanne'],
  nag: ['Havas', 'Reuters'],
  organisation: ['Swiss Federal Railways'],
  topic: ['trade, price, market']
}

const meta = {
  component: TextReuseOverview,
  parameters: {
    msw: {
      handlers: [
        http.get('/api/search-facets/tr-passages', () =>
          HttpResponse.json({
            data: Object.entries(names).map(([type, items]) => ({
              type,
              numBuckets: items.length,
              buckets: items.map((name, i) => ({
                value: name,
                val: name,
                count: 100 - 30 * i,
                item: { id: name, name, label: name }
              }))
            }))
          })
        )
      ]
    }
  }
} satisfies Meta<typeof TextReuseOverview>

export default meta
type Story = StoryObj<typeof meta>

/** The facets are in the same order as in the text reuse sidebar. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await canvas.findByText('Paris')
    const labels = canvas.getAllByText((text, element) =>
      Boolean(element?.classList.contains('tb-title') && text in names)
    )
    await expect(labels.map(label => label.textContent)).toEqual(Object.keys(names))
  }
}
