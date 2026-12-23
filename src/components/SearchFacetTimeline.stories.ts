import { http, HttpResponse } from 'msw'
import { expect } from 'storybook/test'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import SearchFacetTimeline from './SearchFacetTimeline.vue'
import type { SearchFacetTimelineProps } from './SearchFacetTimeline.vue'
import { findSearchFacetsHandler } from '.storybook/mswHandlers'

const meta: Meta<typeof SearchFacetTimeline> = {
  title: 'components/SearchFacetTimeline',
  component: SearchFacetTimeline,
  tags: ['autodocs'],
  render: args => {
    return {
      setup() {
        return { args }
      },
      components: {
        SearchFacetTimeline
      },
      template: `
        <div style="width: 600px; padding: 16px">
          <SearchFacetTimeline v-bind="args" />
        </div>
      `
    }
  },
  parameters: {
    msw: {
      handlers: [findSearchFacetsHandler]
    }
  }
}

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    facetType: 'year',
    searchIndex: 'search',
    title: 'Articles over time',
    height: '85px'
  } as SearchFacetTimelineProps
}

export const NoTitle: Story = {
  args: {
    facetType: 'year',
    searchIndex: 'search',
    height: '120px'
  } as SearchFacetTimelineProps
}

export const WithTooltip: Story = {
  args: {
    facetType: 'year',
    searchIndex: 'search',
    height: '220px'
  } as SearchFacetTimelineProps,
  render: args => {
    return {
      setup() {
        return { args }
      },
      components: {
        SearchFacetTimeline
      },
      template: `
        <div style="width: 600px; padding: 16px">
          <SearchFacetTimeline v-bind="args">
            <template #tooltip="{ tooltip }">
              <div v-if="tooltip?.item">
                {{ tooltip.item?.value }} - {{ tooltip.item?.count }}
              </div>
            </template>
          </SearchFacetTimeline>
        </div>
      `
    }
  }
}

export const PassageYears: Story = {
  args: {
    facetType: 'year',
    searchIndex: 'tr_passages',
    title: 'Number of text reuse passages per year'
  },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/search-facets/tr-passages', () =>
          HttpResponse.json({
            data: [
              {
                type: 'daterange',
                buckets: [
                  { value: '1917-01-01T00:00:00Z', count: 4 },
                  { value: '1918-01-01T00:00:00Z', count: 42 }
                ]
              }
            ]
          })
        )
      ]
    }
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('42')).toBeVisible()
  }
}

export const EmptyPassageYears: Story = {
  args: { ...PassageYears.args, listIsEmptyMessage: 'No timeline items to display' },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/search-facets/tr-passages', () =>
          HttpResponse.json({
            data: [
              {
                type: 'daterange',
                buckets: [{ value: '1918-01-01T00:00:00Z', count: 0 }]
              }
            ]
          })
        )
      ]
    }
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('No timeline items to display')).toBeVisible()
  }
}
