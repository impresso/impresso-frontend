import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { http, HttpResponse } from 'msw'
import { computed, getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { deserializeFilters } from '@/logic/filters'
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
        http.get('/api/suggestions', () =>
          HttpResponse.json({
            data: [
              { type: 'person', h: 'Marie Curie', item: { id: 'Q7186', name: 'Marie Curie' } },
              { type: 'newspaper', h: 'Le Matin', item: { id: 'lematin', name: 'Le Matin' } }
            ]
          })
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
      // Like the app: the filters come from the address.
      const filters = computed(() => {
        const { sq } = router.currentRoute.value.query
        return sq ? deserializeFilters(String(sq)) : []
      })
      return { filters }
    },
    template:
      '<div style="height: 900px"><TextReuse :filters="filters" :filters-with-items="filters" /></div>'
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

/** `OR` between two words finds passages with either of them. */
export const TypedOperators: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent }) => {
    const input = await canvas.findByTestId('autocomplete-input')
    await userEvent.type(input, 'bicyclette OR velo{Enter}')
    await expect(await canvas.findByTestId('search-pill-string')).toHaveTextContent(
      /"bicyclette"\s*OR\s*"velo"/
    )
    await expect(input).toHaveValue('')
  }
}

/** Only media sources and dates are suggested, and several words are explained. */
export const Suggestions: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(await canvas.findByTestId('autocomplete-input'), 'Marie Curie')
    await expect(await canvas.findByText('Le Matin')).toBeVisible()
    await expect(canvas.getByText('Search in passages')).toBeVisible()
    await expect(canvas.getByTestId('phrase-hint')).toHaveTextContent('Marie OR Curie')
    await expect(canvas.queryByText('Search in article titles')).not.toBeInTheDocument()
    await expect(canvas.queryByText('Suggested Persons')).not.toBeInTheDocument()
    await expect(canvas.queryByText(/^More /)).not.toBeInTheDocument()
  }
}
