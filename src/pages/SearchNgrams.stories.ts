import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, waitFor } from 'storybook/test'
import { getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { deserializeFilters } from '@/logic/filters'
import SearchNgrams from './SearchNgrams.vue'

const years = Array.from({ length: 200 }, (_, i) => 1820 + i)

const facetsHandler = http.get('/api/search-facets/search', ({ request }) => {
  const { searchParams } = new URL(request.url)
  if (![...searchParams.values()].includes('year')) return HttpResponse.json({ data: [] })
  // Like the API: the years with the most content items come first, 10 unless a limit is given.
  const buckets = years
    .map(year => ({ value: year, count: 5000 - Math.abs(year - 1934) * 20, item: { y: year } }))
    .sort((a, b) => b.count - a.count)
    .slice(0, Number(searchParams.get('limit') ?? 10))
  return HttpResponse.json({
    data: [
      { type: 'daterange', numBuckets: 0, buckets: [] },
      { type: 'year', numBuckets: years.length, buckets }
    ]
  })
})

const emptyFacetsHandler = http.get('/api/search-facets/search', () =>
  HttpResponse.json({ data: [] })
)

const collectionFacetHandler = http.get('/api/search-facets/search/collection', () =>
  HttpResponse.json({ type: 'collection', numBuckets: 0, buckets: [] })
)

const trendsHandler = http.post('/api/ngram-trends', () => {
  const values = years.map(year => 200 - Math.abs(year - 1934))
  return HttpResponse.json({
    trends: [{ ngram: 'europa', values, total: values.reduce((sum, value) => sum + value, 0) }],
    domainValues: years.map(String),
    totals: years.map(() => 1000000),
    timeInterval: 'year'
  })
})

// Like the API: a word that does not occur has 0 mentions in every year.
const noMentionsHandler = http.post('/api/ngram-trends', () =>
  HttpResponse.json({
    trends: [{ ngram: 'xqzzyv', values: years.map(() => 0), total: 0 }],
    domainValues: years.map(String),
    totals: years.map(() => 1000000),
    timeInterval: 'year'
  })
)

/**
 * Installs the router of the app in the story, because the page uses `useRoute`.
 */
const withRoute = (initialRoute: string) => () => ({
  setup() {
    const router = createRouter({
      history: createMemoryHistory(),
      // The page and its sidebar link to these routes.
      routes: [
        ['home', '/'],
        ['searchImages', '/search/images'],
        ['search', '/search'],
        ['searchNgrams', '/search/ngrams'],
        ['faq', '/faq'],
        ['newspaper', '/newspaper/:newspaper_id']
      ].map(([name, path]) => ({ name, path, component: { template: '<div />' } }))
    })
    getCurrentInstance()!.appContext.app.use(router)
    router.push(initialRoute)
  },
  template: '<story />'
})

const sidebarHandlers = [
  collectionFacetHandler,
  http.get('/api/stats/:facet', () => HttpResponse.json({ statistics: { min: 0, max: 1 } })),
  http.get('/api/search-facets/search/:facet', ({ params }) =>
    HttpResponse.json({ type: params.facet, numBuckets: 0, buckets: [] })
  ),
  http.get(import.meta.env.VITE_FAQ_JSON_URL, () => {
    const faq = [
      {
        id: 'how-search-ngrams-work-with-search-filters',
        title: 'Which filters can I use in the Ngram Viewer?',
        summary: 'Use filters to select the material in which the Ngram Viewer counts words.',
        description: ['Full answer']
      }
    ]
    return HttpResponse.json({ en: { groups: [{ title: 'Search Features', faq }] } })
  })
]

const meta: Meta<typeof SearchNgrams> = {
  component: SearchNgrams,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    msw: { handlers: [facetsHandler, ...sidebarHandlers, trendsHandler] }
  }
}

export default meta
type Story = StoryObj<typeof meta>

/**
 * The number of content items and the publication date chart cover all 200 years,
 * not only the 25 years with the most content items.
 */
export const AllYears: Story = {
  decorators: [withRoute('/search/ngrams?unigrams=europa')],
  play: async ({ canvas }) => {
    const total = years.reduce((sum, year) => sum + 5000 - Math.abs(year - 1934) * 20, 0)
    await expect(
      await canvas.findByText(new RegExp(total.toLocaleString('en')), {}, { timeout: 5000 })
    ).toBeVisible()
  }
}

/** Nothing is searched yet: the page asks for a word, and the button to add similar words is shown. */
export const NoUnigram: Story = {
  decorators: [withRoute('/search/ngrams')],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/no unigram has been selected/)).toBeVisible()
    await expect(await canvas.findByRole('button', { name: 'add similar words' })).toBeVisible()
  }
}

/** The inherited keyword triggers one explanation and leaves the word input empty. */
export const KeywordFromSearchText: Story = {
  decorators: [withRoute('/search/ngrams')],
  args: { filters: [{ type: 'string', q: ['Titanic'] }] },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/Ngrams ignores keyword and phrase filters/)).toBeVisible()
    await expect(canvas.queryByText(/search filters? can't be applied/i)).toBeNull()
    await expect(canvas.getByText('Enter words to compare')).toBeVisible()
    await expect(canvas.getByPlaceholderText('Enter a word…')).toHaveValue('')
  }
}

/** The unigram can be opened in the search page. */
export const OneUnigram: Story = {
  decorators: [withRoute('/search/ngrams?unigrams=europa')],
  play: async ({ canvas }) => {
    const link = await canvas.findByRole('link', { name: 'Open in Search page' })
    await waitFor(() => {
      const url = new URL(link.getAttribute('href')!, window.location.origin)
      expect(url.pathname).toBe('/search')
      expect(deserializeFilters(url.searchParams.get('sq'))).toMatchObject([
        { type: 'string', q: 'europa' }
      ])
    })
  }
}

/** The word does not occur in any content item. */
export const NoContentItems: Story = {
  parameters: { msw: { handlers: [emptyFacetsHandler, ...sidebarHandlers, noMentionsHandler] } },
  decorators: [withRoute('/search/ngrams?unigrams=xqzzyv')],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/no content items/, {}, { timeout: 5000 })).toBeVisible()
  }
}
