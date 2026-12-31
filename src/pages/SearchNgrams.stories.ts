import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, waitFor } from 'storybook/test'
import { getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { deserializeFilters } from '@/logic/filters'
import SearchNgrams from './SearchNgrams.vue'

const years = Array.from({ length: 10 }, (_, index) => 1910 + index)

/** Installs the router of the app in the story, because the page uses `useRoute`. */
const withRoute = (initialRoute: string) => () => ({
  setup() {
    const router = createRouter({
      history: createMemoryHistory(),
      // The page and its sidebar link to these routes.
      routes: [
        ['home', '/'],
        ['search', '/search'],
        ['searchImages', '/search/images'],
        ['searchNgrams', '/search/ngrams'],
        ['faq', '/faq']
      ].map(([name, path]) => ({ name, path, component: { template: '<div />' } }))
    })
    getCurrentInstance()!.appContext.app.use(router)
    router.push(initialRoute)
  },
  template: '<story />'
})

const meta: Meta<typeof SearchNgrams> = {
  component: SearchNgrams,
  parameters: {
    layout: 'fullscreen',
    msw: {
      handlers: [
        http.get('/api/search-facets/search', () =>
          HttpResponse.json({
            data: [
              {
                type: 'year',
                numBuckets: years.length,
                buckets: years.map(year => ({ value: year, count: 100, label: `${year}` }))
              }
            ],
            pagination: { total: 1, limit: 25, offset: 0 }
          })
        ),
        http.get('/api/search-facets/search/collection', () =>
          HttpResponse.json({ type: 'collection', numBuckets: 0, buckets: [] })
        ),
        http.post('/api/ngram-trends', () =>
          HttpResponse.json({
            trends: [{ ngram: 'train', total: 145, values: years.map((_, index) => 10 + index) }],
            domainValues: years.map(String),
            totals: years.map(() => 1000000),
            timeInterval: 'year'
          })
        )
      ]
    }
  }
}

export default meta
type Story = StoryObj<typeof meta>

/** Nothing is searched yet. */
export const NoUnigram: Story = {
  decorators: [withRoute('/search/ngrams')],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'add similar words' })).toBeVisible()
  }
}

/** The unigram can be opened in the search page. */
export const OneUnigram: Story = {
  decorators: [withRoute('/search/ngrams?unigrams=train')],
  play: async ({ canvas }) => {
    const link = await canvas.findByRole('link', { name: 'Open in Search page' })
    await waitFor(() => {
      const url = new URL(link.getAttribute('href')!, window.location.origin)
      expect(url.pathname).toBe('/search')
      expect(deserializeFilters(url.searchParams.get('sq'))).toMatchObject([
        { type: 'string', q: 'train' }
      ])
    })
  }
}
