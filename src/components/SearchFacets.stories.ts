import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { http, HttpResponse } from 'msw'
import { getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import SearchFacets from './SearchFacets.vue'
import type { Facet } from '@/models'
import FacetModel from '@/models/Facet'
import BucketModel from '@/models/Bucket'
import FilterFactory from '@/models/FilterFactory'
import { useSettingsStore } from '@/stores/settings'

// Define the component metadata
const meta: Meta<typeof SearchFacets> = {
  title: 'Components/SearchFacets',
  component: SearchFacets,
  tags: ['autodocs'],
  argTypes: {
    groupBy: {
      control: 'select',
      options: ['contentItems', 'images'],
      description: 'Group by articles or images'
    },
    filters: {
      control: 'object',
      description: 'Array of filters'
    },
    facets: {
      control: 'object',
      description: 'Array of facets'
    },
    startYear: {
      control: 'number',
      description: 'Start year for timeline'
    },
    endYear: {
      control: 'number',
      description: 'End year for timeline'
    }
  },
  parameters: {
    docs: {
      description: {
        component:
          'A component for displaying and managing search facets including timeline, range, and standard facets.'
      }
    }
  }
}

export default meta

type Story = StoryObj<typeof SearchFacets>

// Create sample data for the stories
const createYearFacet = (): Facet => {
  const buckets = Array.from({ length: 10 }).map((_, i) => {
    const year = 1950 + i * 5
    return new BucketModel({
      value: year.toString(),
      count: Math.floor(Math.random() * 1000) + 100,
      item: { id: year.toString(), y: year.toString() },
      type: 'year'
    })
  })

  return new FacetModel({
    type: 'year',
    numBuckets: buckets.length,
    buckets
  })
}

const createNewspaperFacet = (): Facet => {
  const newspapers = [
    { id: 'GDL', name: 'Gazette de Lausanne' },
    { id: 'JDG', name: 'Journal de Genève' },
    { id: 'LNF', name: 'Le Nouvelliste' },
    { id: 'LES', name: "L'Express" },
    { id: 'LTS', name: 'Le Temps' }
  ]

  const buckets = newspapers.map(newspaper => {
    return new BucketModel({
      value: newspaper.id,
      count: Math.floor(Math.random() * 500) + 50,
      item: newspaper,
      type: 'newspaper'
    })
  })

  return new FacetModel({
    type: 'newspaper',
    numBuckets: buckets.length,
    buckets
  })
}

const createLanguageFacet = (): Facet => {
  const languages = [
    { id: 'fr', name: 'French' },
    { id: 'de', name: 'German' },
    { id: 'it', name: 'Italian' },
    { id: 'en', name: 'English' }
  ]

  const buckets = languages.map(language => {
    return new BucketModel({
      value: language.id,
      count: Math.floor(Math.random() * 800) + 200,
      item: language,
      type: 'language'
    })
  })

  return new FacetModel({
    type: 'language',
    numBuckets: buckets.length,
    buckets
  })
}

const createContentLengthFacet = (): Facet => {
  const buckets = Array.from({ length: 5 }).map((_, i) => {
    const length = 100 * (i + 1)
    return new BucketModel({
      value: length.toString(),
      count: Math.floor(Math.random() * 500) + 50,
      item: { id: length.toString() },
      type: 'contentLength'
    })
  })

  return new FacetModel({
    type: 'contentLength',
    numBuckets: buckets.length,
    buckets
  })
}

// Basic story with default values
export const Default: Story = {
  args: {
    groupBy: 'contentItems',
    filters: [],
    facets: [
      createYearFacet(),
      createNewspaperFacet(),
      createLanguageFacet(),
      createContentLengthFacet()
    ],
    startYear: 1950,
    endYear: 2000
  }
}

// Story with some active filters
export const WithFilters: Story = {
  args: {
    ...Default.args,
    filters: [
      FilterFactory.create({
        type: 'newspaper',
        q: ['GDL', 'JDG'],
        context: 'include',
        items: [
          { id: 'GDL', name: 'Gazette de Lausanne' },
          { id: 'JDG', name: 'Journal de Genève' }
        ]
      }),
      FilterFactory.create({
        type: 'language',
        q: ['fr'],
        context: 'include',
        items: [{ id: 'fr', name: 'French' }]
      }),
      FilterFactory.create({
        type: 'daterange',
        q: ['1960-01-01T00:00:00Z TO 1980-12-31T23:59:59Z'],
        items: [
          {
            start: new Date('1960-01-01'),
            end: new Date('1980-12-31')
          }
        ]
      })
    ]
  }
}

// Story with images grouping
export const ImagesGrouping: Story = {
  args: {
    ...Default.args,
    groupBy: 'images'
  }
}

// Story with content length filter
export const WithContentLengthFilter: Story = {
  args: {
    ...Default.args,
    filters: [
      FilterFactory.create({
        type: 'contentLength',
        q: ['100', '300'],
        context: 'include'
      })
    ]
  }
}

// Story with loading state
export const Loading: Story = {
  args: {
    ...Default.args,
    facets: [
      createYearFacet(),
      createNewspaperFacet(),
      createLanguageFacet(),
      createContentLengthFacet()
    ].map(facet => ({
      ...facet,
      buckets: []
    }))
  }
}

const answers = [
  [
    'how-do-i-restrict-a-search-to-a-date-range',
    'How do I restrict a search to a date range?',
    'Select a day, month, year or longer period.'
  ],
  [
    'what-do-person-location-and-organisation-filters-match',
    'Which entities match?',
    'Find items mentioning a person, place or organisation.'
  ],
  [
    'how-do-media-source-provider-media-type-and-source-medium-differ',
    'What is a media source?',
    'Select a newspaper or radio programme.'
  ],
  [
    'set-collection-as-filter',
    'How can I use a collection as a search filter?',
    'Restrict your results to a personal collection.'
  ],
  [
    'what-are-the-copyrights',
    'Which rights apply?',
    'Check the copyright status of each item.'
  ],
  [
    'relative-vs-absolute-year-graph',
    'What do SUM and % mean?',
    'Switch between counts and percentages.'
  ],
  [
    'linear-vs-power-scale-year-graph',
    'How do the scales differ?',
    'Change the scale of the timeline.'
  ]
].map(([id, title, summary]) => ({ id, title, summary, description: ['Full answer'] }))

export const FilterHelp: Story = {
  args: {
    facets: [
      createYearFacet(),
      new FacetModel({ type: 'organisation' }),
      new FacetModel({ type: 'mediaSource' }),
      new FacetModel({ type: 'collection' }),
      new FacetModel({ type: 'copyright' })
    ],
    startYear: 1950,
    endYear: 2000
  },
  parameters: {
    msw: {
      handlers: [
        http.get(import.meta.env.VITE_FAQ_JSON_URL, () =>
          HttpResponse.json({ en: { groups: [{ title: 'Search', faq: answers }] } })
        )
      ]
    }
  },
  decorators: [
    story => ({
      components: { Story: story() },
      setup() {
        const router = createRouter({
          history: createMemoryHistory(),
          routes: [{ path: '/faq', name: 'faq', component: { template: '<div />' } }]
        })
        getCurrentInstance()!.appContext.app.use(router)
      },
      template: '<div style="max-width: 400px"><Story /></div>'
    })
  ],
  play: async ({ canvas, canvasElement, userEvent }) => {
    const rows = [
      canvasElement.querySelector('.FilterTimeline')!,
      canvas.getByTestId('facet-filter-organisation'),
      canvas.getByTestId('facet-filter-mediaSource'),
      canvas.getByTestId('facet-filter-collection'),
      canvas.getByTestId('facet-filter-copyright')
    ]
    for (const [index, row] of rows.entries()) {
      const triggers = row.querySelectorAll<HTMLElement>('.info-button-trigger')
      // The timeline also has the SUM/% and Linear/Power controls.
      await expect(triggers).toHaveLength(index === 0 ? 3 : 1)
      await userEvent.click(triggers[0])
      await expect(await canvas.findByRole('heading', { name: answers[index].title })).toBeVisible()
      await expect(canvas.getByText(answers[index].summary)).toBeVisible()
      await expect(canvas.getByRole('link', { name: /more info/i })).toHaveAttribute(
        'href',
        '/faq#' + answers[index].id
      )
    }
  }
}

/** Pinned facets move to the top. Both groups keep the usual order. */
export const PinnedFacets: Story = {
  args: {
    facets: (['language', 'mediaSource', 'country', 'person', 'topic'] as const).map(
      type => new FacetModel({ type })
    )
  },
  decorators: [
    () => ({
      setup() {
        useSettingsStore().pinnedFacetTypes = []
      },
      template: '<div style="max-width: 400px"><story /></div>'
    })
  ],
  // pins are saved in the browser: remove them for the other stories
  beforeEach: () => () => {
    useSettingsStore().pinnedFacetTypes = []
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const order = () =>
      [...canvasElement.querySelectorAll<HTMLElement>('.filter-facet')].map(({ dataset }) =>
        dataset.testid?.replace('facet-filter-', '')
      )
    const pin = (name: RegExp) => canvas.getByRole('button', { name })
    await expect(canvas.queryByText('Pinned')).toBeNull()

    await userEvent.click(pin(/^Pin topic/i))
    await userEvent.click(pin(/^Pin person/i))
    await expect(order()).toEqual(['person', 'topic', 'language', 'mediaSource', 'country'])
    await expect(canvas.getByText('Pinned')).toBeVisible()
    await expect(canvas.getByText('More filters')).toBeVisible()
    await expect(pin(/^Pin person/i)).toHaveAttribute('aria-pressed', 'true')
    await expect(pin(/^Pin person/i)).toHaveFocus()
  }
}
