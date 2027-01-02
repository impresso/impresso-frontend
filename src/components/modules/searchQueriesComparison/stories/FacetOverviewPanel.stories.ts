import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fireEvent, waitFor } from 'storybook/test'
import FacetOverviewPanel from '../FacetOverviewPanel.vue'
import Bucket from '@/models/Bucket'
import { FacetType } from '@/models'

interface ComponentProps {
  hoverId?: string
  facet?: FacetType
  type?: 'timeline' | 'bars'
  values?: Bucket[]
  maxValues?: Bucket[]
  timelineHighlightValue?: { w: number; t: number }
  timelineHighlightEnabled?: boolean
  timelineDomain?: number[]
  isLoading?: boolean
  numBuckets?: number
}

const meta: Meta<ComponentProps> = {
  title: 'Components/Modules/SearchQueriesComparison/FacetOverviewPanel',
  component: FacetOverviewPanel,
  tags: ['autodocs'],
  argTypes: {
    type: {
      control: 'select',
      options: ['timeline', 'bars']
    },
    facet: {
      control: 'select',
      options: ['year', 'newspaper', 'language', 'topic', 'person', 'location']
    },
    isLoading: {
      control: 'boolean'
    },
    timelineHighlightEnabled: {
      control: 'boolean'
    }
  },
  args: {
    type: 'bars',
    facet: 'newspaper',
    isLoading: false,
    timelineHighlightEnabled: false
  },
  render: args => {
    return {
      components: { FacetOverviewPanel },
      setup() {
        return { args }
      },
      template: '<FacetOverviewPanel v-bind="args" />'
    }
  }
} satisfies Meta<typeof FacetOverviewPanel>

export default meta
type Story = StoryObj<typeof meta>

// Helper function to generate mock buckets
const generateBuckets = (type: string, count: number): Bucket[] => {
  return Array.from(
    { length: count },
    (_, i) =>
      new Bucket({
        value: type === 'year' ? `${2020 + i}` : `${type}-${i}`,
        count: Math.floor(Math.random() * 1000) + 10,
        type,
        item: {
          id: `${type}-${i}`,
          name:
            type === 'year'
              ? `${2020 + i}`
              : `${type.charAt(0).toUpperCase() + type.slice(1)} ${i}`,
          language: 'English'
        }
      })
  )
}

// Helper function to generate year buckets for timeline
const generateYearBuckets = (startYear: number, endYear: number): Bucket[] => {
  return Array.from(
    { length: endYear - startYear + 1 },
    (_, i) =>
      new Bucket({
        value: `${startYear + i}`,
        count: Math.floor(Math.random() * 500) + 50,
        type: 'year',
        item: {
          id: `${startYear + i}`,
          name: `${startYear + i}`
        }
      })
  )
}

// Helper function to generate max buckets with higher counts
const generateMaxYearBuckets = (startYear: number, endYear: number): Bucket[] => {
  return Array.from(
    { length: endYear - startYear + 1 },
    (_, i) =>
      new Bucket({
        value: `${startYear + i}`,
        count: Math.floor(Math.random() * 1000) + 500, // Higher base counts for max values
        type: 'year',
        item: {
          id: `${startYear + i}`,
          name: `${startYear + i}`
        }
      })
  )
}

export const BarsNewspapers: Story = {
  args: {
    type: 'bars',
    facet: 'newspaper',
    values: generateBuckets('newspaper', 5),
    numBuckets: 12
  }
}

export const BarsNewspapersLoading: Story = {
  args: {
    type: 'bars',
    facet: 'newspaper',
    values: generateBuckets('newspaper', 3),
    numBuckets: 10,
    isLoading: true
  }
}

export const BarsNewspapersAllLoaded: Story = {
  args: {
    type: 'bars',
    facet: 'newspaper',
    values: generateBuckets('newspaper', 8),
    numBuckets: 8
  }
}

export const BarsLanguages: Story = {
  args: {
    type: 'bars',
    facet: 'language',
    values: generateBuckets('language', 4),
    numBuckets: 6
  }
}

export const BarsItemTypes: Story = {
  args: {
    type: 'bars',
    facet: 'type',
    values: generateBuckets('type', 6),
    numBuckets: 6
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Item type')).toBeVisible()
  }
}

export const BarsTopics: Story = {
  args: {
    type: 'bars',
    facet: 'topic',
    values: generateBuckets('topic', 6),
    numBuckets: 15
  }
}

export const TimelineBasic: Story = {
  args: {
    type: 'timeline',
    facet: 'year',
    values: generateYearBuckets(2015, 2025),
    timelineDomain: [2015, 2025]
  }
}

export const TimelineWithHighlight: Story = {
  args: {
    type: 'timeline',
    facet: 'year',
    values: generateYearBuckets(2010, 2020),
    timelineDomain: [2010, 2020],
    timelineHighlightValue: { w: 150, t: 2015 },
    timelineHighlightEnabled: true
  }
}

export const TimelineShortRange: Story = {
  args: {
    type: 'timeline',
    facet: 'year',
    values: generateYearBuckets(2020, 2023),
    timelineDomain: [2020, 2023]
  }
}

export const BarsHovered: Story = {
  args: {
    type: 'bars',
    facet: 'newspaper',
    values: generateBuckets('newspaper', 5),
    numBuckets: 8,
    hoverId: 'newspaper-2'
  }
}

export const EmptyBars: Story = {
  args: {
    type: 'bars',
    facet: 'newspaper',
    values: [],
    numBuckets: 0
  }
}

export const EmptyTimeline: Story = {
  args: {
    type: 'timeline',
    facet: 'year',
    values: [],
    timelineDomain: []
  }
}

/** A query without results, next to one with results: the tooltip says that the year has none. */
export const TimelineWithoutResults: Story = {
  args: {
    type: 'timeline',
    facet: 'year',
    values: [],
    timelineDomain: [1900, 1950]
  },
  play: async ({ canvas, canvasElement }) => {
    const curve = await waitFor(() => {
      const path = canvasElement.querySelector('path.curve')!
      expect(path.getBoundingClientRect().width).toBeGreaterThan(0)
      return path
    })
    const { left, top, width } = curve.getBoundingClientRect()
    await fireEvent.mouseMove(curve, { clientX: left + width / 2, clientY: top })
    await expect(await canvas.findByText('no results')).toBeVisible()
  }
}

export const TimelineWithMaxValues: Story = {
  args: {
    type: 'timeline',
    facet: 'year',
    values: generateYearBuckets(2015, 2020),
    maxValues: generateMaxYearBuckets(2015, 2020),
    timelineDomain: [2015, 2020]
  }
}

export const TimelinePercentageMode: Story = {
  args: {
    type: 'timeline',
    facet: 'year',
    values: generateYearBuckets(2018, 2023),
    maxValues: generateMaxYearBuckets(2018, 2023),
    timelineDomain: [2018, 2023]
  },
  render: args => {
    return {
      components: { FacetOverviewPanel },
      setup() {
        return { args }
      },
      template: `
        <div>
          <p><strong>Note:</strong> Switch to "%" mode using the radio buttons to see percentage display based on maxValues</p>
          <FacetOverviewPanel v-bind="args" />
        </div>
      `
    }
  }
}

const yearBucket = (year: number, count: number) =>
  new Bucket({ value: `${year}`, count, type: 'year', item: { id: `${year}`, name: `${year}` } })

/** In "%", the tooltip and the peak show the share of all content items of the year. */
export const TimelinePercentages: Story = {
  args: {
    type: 'timeline',
    facet: 'year',
    values: [yearBucket(1938, 10), yearBucket(1939, 25), yearBucket(1940, 5)],
    maxValues: [yearBucket(1938, 2000), yearBucket(1939, 2000), yearBucket(1940, 2000)],
    timelineDomain: [1938, 1940]
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByText('%'))
    const peak = canvasElement.querySelector('.peak text')!
    await waitFor(() => expect(peak).toHaveTextContent('1.25%'))

    const { left, top, width } = canvasElement.querySelector('path.curve')!.getBoundingClientRect()
    await fireEvent.mouseMove(canvasElement.querySelector('path.curve')!, {
      clientX: left + width / 2,
      clientY: top
    })
    await expect(canvasElement.querySelector('.Tooltip')).toHaveTextContent('1.25%')

    await userEvent.click(canvas.getByText('sum'))
    await waitFor(() => expect(peak).toHaveTextContent(/^25$/))
  }
}
