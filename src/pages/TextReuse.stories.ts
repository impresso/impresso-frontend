import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { http, HttpResponse } from 'msw'
import { getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import TextReuse from './TextReuse.vue'

const meta = {
  component: TextReuse,
  parameters: {
    layout: 'fullscreen',
    msw: {
      handlers: [
        http.get('/api/search-facets/tr-passages', ({ request }) => {
          const date = new URL(request.url).searchParams.get('facets[0]') === 'daterange'
          return HttpResponse.json({
            data: date
              ? [
                  {
                    type: 'daterange',
                    buckets: [
                      { value: '1918-01-01T00:00:00Z', count: 1055 },
                      { value: '1917-01-01T00:00:00Z', count: 120 }
                    ]
                  }
                ]
              : []
          })
        }),
        http.get('/api/stats/:type', () =>
          HttpResponse.json({ statistics: { min: 2, max: 100 }, total: 1175 })
        ),
        http.get('/api/search-facets/tr-passages/:type', () => HttpResponse.json({ buckets: [] })),
        http.get(import.meta.env.VITE_FAQ_JSON_URL, () => HttpResponse.json({ en: { groups: [] } }))
      ]
    }
  },
  render: () => ({
    components: { TextReuse },
    setup() {
      const router = createRouter({
        history: createMemoryHistory(),
        routes: [
          { path: '/', name: 'textReuseOverview', component: { template: '<div />' } },
          { path: '/faq', name: 'faq', component: { template: '<div />' } }
        ]
      })
      getCurrentInstance()!.appContext.app.use(router)
    },
    template: '<div style="height: 900px"><TextReuse /></div>'
  })
} satisfies Meta<typeof TextReuse>
export default meta
export const PublicationYears: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent }) => {
    const add = await canvas.findByTestId('add-new-date-filter-button')
    await expect(canvas.getByText('Number of text reuse passages per year')).toBeVisible()
    await userEvent.click(add)
    await expect(canvas.getAllByDisplayValue('1917-01-01')[0]).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: /dismiss/i }))
    await expect(canvas.getByTestId('add-new-date-filter-button')).toBeVisible()
  }
}
