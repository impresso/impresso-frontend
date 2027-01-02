import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { vueRouter } from 'storybook-vue3-router'
import type { Entity, FilterWithItems } from '@/models'
import FilterLabel from './FilterLabel.vue'
import type { FilterAsLabelProps } from './FilterLabel.vue'

type FilterLabelStoryItem = Entity & {
  name?: string
  start?: Date
  end?: Date
}

const pageFilter: FilterWithItems<FilterLabelStoryItem> = {
  context: 'include',
  op: 'OR',
  type: 'page',
  q: ['1', '3'],
  items: [
    { id: '1', label: '1', name: '1' },
    { id: '3', label: '3', name: '3' }
  ]
}

const excludedPageFilter: FilterWithItems<FilterLabelStoryItem> = {
  context: 'exclude',
  op: 'AND',
  type: 'page',
  q: ['5'],
  items: [{ id: '5', label: '5', name: '5' }]
}

const meta = {
  title: 'Modules/lists/FilterLabel',
  component: FilterLabel,
  tags: ['autodocs'],
  decorators: [
    vueRouter([{ path: '/collections/:collection_id', component: { template: '<div />' } }])
  ],
  render: args => ({
    components: { FilterLabel },
    setup() {
      return { args }
    },
    template: `
      <div style="padding: 16px; text-align: start;">
        <FilterLabel v-bind="args" />
      </div>
    `
  })
} satisfies Meta<typeof FilterLabel>

export default meta
type Story = StoryObj<typeof meta>

export const PageFilter: Story = {
  args: {
    filter: pageFilter
  } as FilterAsLabelProps
}

export const ExcludedPageFilter: Story = {
  args: {
    filter: excludedPageFilter
  } as FilterAsLabelProps
}

export const DateRangeFilter: Story = {
  args: {
    filter: {
      context: 'include',
      op: 'OR',
      type: 'daterange',
      q: ['1918-01-01T00:00:00Z TO 1920-01-01T23:59:59Z'],
      items: [
        {
          id: '1918-01-01T00:00:00Z TO 1920-01-01T23:59:59Z',
          label: '1918-01-01T00:00:00Z TO 1920-01-01T23:59:59Z',
          start: new Date('1918-01-01T00:00:00Z'),
          end: new Date('1920-01-01T23:59:59Z')
        }
      ]
    } as FilterWithItems<FilterLabelStoryItem>
  } as FilterAsLabelProps
}

export const WithManyItems: Story = {
  args: {
    filter: {
      context: 'include',
      op: 'OR',
      type: 'page',
      q: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']
    } as FilterWithItems<FilterLabelStoryItem>,
    limitNumberOfFilterItems: 5
  } as FilterAsLabelProps
}

export const CollectionFilter: Story = {
  args: {
    filter: {
      context: 'include',
      op: 'OR',
      type: 'collection',
      q: ['coll1', 'coll2'],
      items: [
        { id: 'coll1', label: 'titanic-no-film', name: 'titanic-no-film' },
        { id: 'coll2', label: 'Krebs', name: 'Krebs' }
      ]
    } as FilterWithItems<FilterLabelStoryItem>
  } as FilterAsLabelProps
}

export const MonthFilter: Story = {
  args: {
    filter: { context: 'include', op: 'OR', type: 'month', q: ['12', '3'] }
  } as FilterAsLabelProps
}

export const NonImageRegionFilter: Story = {
  args: {
    filter: {
      context: 'include',
      op: 'OR',
      type: 'imageVisualContent',
      q: ['not_image'],
      items: [{ id: 'not_image', label: 'Possible non-image region' }]
    }
  } as FilterAsLabelProps
}

export const VisualCategoryFilter: Story = {
  args: {
    filter: {
      context: 'include',
      op: 'OR',
      type: 'imageContentType',
      q: ['human_rep_scene', 'human_rep_portrait'],
      items: [
        { id: 'human_rep_scene', label: 'Scene with people' },
        { id: 'human_rep_portrait', label: 'Portrait' }
      ]
    }
  } as FilterAsLabelProps
}

export const ExcludedPurposeFilter: Story = {
  args: {
    filter: {
      context: 'exclude',
      op: 'OR',
      type: 'imageCommunicationGoal',
      q: ['advertising'],
      items: [{ id: 'advertising', label: 'Advertising' }]
    }
  } as FilterAsLabelProps
}

/** Newspapers without article segmentation have one content item per page. */
export const FullPageFilter: Story = {
  args: {
    filter: {
      context: 'include',
      op: 'OR',
      type: 'type',
      q: ['no-type'],
      items: [{ id: 'no-type' }]
    }
  } as FilterAsLabelProps,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('full page (not segmented)')).toBeVisible()
  }
}
