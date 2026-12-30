import { http, HttpResponse } from 'msw'
import { expect, waitFor } from 'storybook/test'
import type { Filter } from '@/models'
import { vueRouter } from 'storybook-vue3-router'

import { type State, useSelectionMonitorStore } from '@/stores/selectionMonitor'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import SelectionMonitor from '@/components/SelectionMonitor.vue'
import { Routes } from '@/router/routes'

interface SelectionMonitorProps extends Partial<State> {
  filters?: Filter[]
  startYear: number
  endYear: number
}

const a: Partial<State> = {
  isActive: true
}

const meta: Meta<SelectionMonitorProps> = {
  title: 'Components/SelectionMonitor',
  component: SelectionMonitor,
  tags: ['autodocs'],
  argTypes: {},
  args: {
    startYear: 1800,
    endYear: 2000,
    ...{
      // store props
      isActive: true,
      applyCurrentSearchFilters: false,
      item: null,
      items: [],
      searchIndex: 'search',
      scope: 'overview',
      type: null,
      displayTimeline: true,
      displayActionButtons: true,
      debug: false,
      displayCurrentSearchFilters: false
    }
  },
  render: args => {
    const selectionMonitor = useSelectionMonitorStore()

    return {
      components: { SelectionMonitor },
      setup() {
        return { args }
      },
      watch: {
        args: {
          handler: function (value) {
            const { startYear, endYear, filters, ...args } = value
            selectionMonitor.show(args)
          },
          deep: true,
          immediate: true
        }
      },
      template:
        '<SelectionMonitor :filters="args.filters" :startYear="args.startYear" :endYear="args.endYear"/>'
    }
  },
  decorators: [
    vueRouter([
      {
        name: 'entity',
        path: '/nothing',
        redirect: '/nothing'
      },
      {
        name: 'dataProviderOverview',
        path: '/provider/:provider_id',
        component: { template: '<div />' }
      },
      {
        name: Routes.mediaSource.children.metadata.name,
        path: Routes.mediaSource.path,
        component: { template: '<div />' }
      }
    ])
  ]
} satisfies Meta<typeof SelectionMonitor>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    type: 'location',
    item: {
      id: 'aida-0001-54-Cantons_of_Switzerland',
      name: 'Cantons of Switzerland',
      type: 'location',
      countMentions: -1,
      countItems: -1,
      wikidataId: '',
      dbpediaURL: '',
      impressoId: '',
      wikidata: [],
      relevance: 1
    },
    scope: 'overview',
    applyCurrentSearchFilters: false,
    displayTimeline: true,
    displayActionButtons: true,
    displayCurrentSearchFilters: false
  }
}

/** The provider is in the current search too: it is named in full and listed only once. */
export const ProviderAlreadyInSearch: Story = {
  args: {
    type: 'partner',
    item: { id: 'BNL', title: 'National Library of Luxembourg (BNL)' },
    filters: [
      {
        type: 'partner',
        q: 'BNL',
        context: 'include',
        items: [{ id: 'BNL', title: 'National Library of Luxembourg (BNL)' }]
      } as Filter
    ],
    applyCurrentSearchFilters: true,
    displayCurrentSearchFilters: true
  },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/search-facets/search', () =>
          HttpResponse.json({
            data: [
              {
                type: 'year',
                numBuckets: 2,
                buckets: [
                  { value: '1910', count: 40, item: { y: 1910 } },
                  { value: '1911', count: 2, item: { y: 1911 } }
                ]
              }
            ]
          })
        ),
        http.get('/api/filters-items', () => HttpResponse.json({ filtersWithItems: [] }))
      ]
    }
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('42')).toBeVisible()
    await expect(
      canvas.getByRole('heading', { name: 'National Library of Luxembourg (BNL)' })
    ).toBeVisible()
    await expect(canvas.getAllByRole('button', { name: /BNL/ })).toHaveLength(1)
    await expect(canvas.getByRole('link', { name: /explore this provider/i })).toHaveAttribute(
      'href',
      expect.stringContaining('/provider/BNL')
    )
  }
}

export const SameItemOpenedAgain: Story = {
  args: {
    type: 'country',
    item: { id: 'CH', name: 'Switzerland' },
    displayCurrentSearchFilters: true
  },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/search-facets/search', () =>
          HttpResponse.json({
            data: [
              {
                type: 'year',
                numBuckets: 2,
                buckets: [
                  { value: '1910', count: 40, item: { y: 1910 } },
                  { value: '1911', count: 2, item: { y: 1911 } }
                ]
              }
            ]
          })
        ),
        http.get('/api/filters-items', () => HttpResponse.json({ filtersWithItems: [] }))
      ]
    }
  },
  play: async ({ args, canvas }) => {
    await expect(await canvas.findByText('42')).toBeVisible()
    useSelectionMonitorStore().show({ ...args, item: { ...args.item } })
    // Let the panel react before checking that the total is still there.
    await new Promise(resolve => setTimeout(resolve, 300))
    await expect(canvas.getByText('42')).toBeVisible()
  }
}

export const MediaSourceClosesWhenPageOpens: Story = {
  args: {
    type: 'mediaSource',
    item: { id: 'IMP', name: "L'Impartial" },
    displayCurrentSearchFilters: true
  },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/media-sources/:id', () =>
          HttpResponse.json({
            id: 'IMP',
            name: "L'Impartial",
            publishedPeriodYears: [1881, 2018],
            properties: [{ id: 'longTitle', value: "résumé des nouvelles & feuille d'annonces" }]
          })
        ),
        http.get('/api/search-facets/search', () => HttpResponse.json({ data: [] })),
        http.get('/api/filters-items', () => HttpResponse.json({ filtersWithItems: [] }))
      ]
    }
  },
  play: async ({ canvas, userEvent }) => {
    await canvas.findByRole('link', { name: "L'Impartial (1881 - 2018)" })
    await userEvent.click(canvas.getByRole('link', { name: 'Open media source page' }))
    await waitFor(() => expect(canvas.queryByText('Previewing: media source')).toBeNull())
    await expect(canvas.queryByRole('link', { name: 'Open media source page' })).toBeNull()
  }
}
