import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fireEvent, waitFor } from 'storybook/test'
import { http, HttpResponse } from 'msw'
import Year from '@/models/Year'
import FilterTimeline from './FilterTimeline.vue'
import FilterDaterange from '@/models/FilterDaterange'
import Daterange from '@/models/Daterange'

// Define the component metadata
const meta: Meta<typeof FilterTimeline> = {
  title: 'Components/Modules/FilterTimeline',
  component: FilterTimeline,
  tags: ['autodocs'],
  argTypes: {
    infoButtonId: {
      control: 'text',
      description: 'ID of the info button to display'
    },
    startYear: {
      control: 'number',
      description: 'Start year for the timeline'
    },
    endYear: {
      control: 'number',
      description: 'End year for the timeline'
    },
    minDate: {
      control: 'date',
      description: 'Minimum date for the timeline'
    },
    maxDate: {
      control: 'date',
      description: 'Maximum date for the timeline'
    },
    groupBy: {
      control: 'select',
      options: ['articles', 'passages', 'images'],
      description: 'What to group the timeline by'
    },
    filters: {
      control: 'object',
      description: 'Array of date range filters'
    },
    values: {
      control: 'object',
      description: 'Timeline values array'
    },
    disableRelativeDisplayStyle: {
      control: 'boolean',
      description: 'Whether to disable the relative display style option'
    }
  },
  parameters: {
    docs: {
      description: {
        component:
          'A timeline component that allows users to filter content by date range. Supports both absolute and relative display modes and can handle multiple date filters.'
      }
    }
  }
}

export default meta

type Story = StoryObj<typeof FilterTimeline>

function annualValue(t: number, count: number, total?: number) {
  const year = new Year({ y: String(t), refs: total == null ? {} : { c: total } })
  return { t, value: year.id, count, w: count, w1: 0, p: year.normalize(count) }
}

// Generate sample timeline values
const generateTimelineValues = (startYear: number, endYear: number) => {
  const values = []
  for (let year = startYear; year <= endYear; year++) {
    const count = Math.floor(Math.random() * 100) + 20
    values.push(annualValue(year, count, 200))
  }
  return values
}

// Sample date range filter
const createDaterangeFilter = (start: Date, end: Date) => {
  const daterange = new Daterange({ start, end })
  return new FilterDaterange({
    type: 'daterange',
    q: [daterange.getValue()]
  })
}

// Basic story with default values
export const Default: Story = {
  args: {
    startYear: 1900,
    endYear: 1950,
    minDate: new Date(1900, 0, 1),
    maxDate: new Date(1950, 11, 31),
    groupBy: 'articles',
    filters: [],
    values: generateTimelineValues(1900, 1950),
    disableRelativeDisplayStyle: false
  }
}

// Story with a date filter applied
export const WithDateFilter: Story = {
  args: {
    ...Default.args,
    filters: [createDaterangeFilter(new Date(1920, 0, 1), new Date(1930, 11, 31))]
  }
}

// Story with multiple date filters
export const WithMultipleDateFilters: Story = {
  args: {
    ...Default.args,
    filters: [
      createDaterangeFilter(new Date(1920, 0, 1), new Date(1930, 11, 31)),
      createDaterangeFilter(new Date(1940, 0, 1), new Date(1945, 11, 31))
    ]
  }
}

// Story showing passage grouping
export const PassagesTimeline: Story = {
  args: {
    ...Default.args,
    groupBy: 'passages'
  }
}

// Story with relative display style disabled
export const DisabledRelativeDisplayStyle: Story = {
  args: {
    ...Default.args,
    disableRelativeDisplayStyle: true
  }
}

// Story with images grouping
export const ImagesTimeline: Story = {
  args: {
    ...Default.args,
    groupBy: 'images'
  }
}

export const AnnualPercentages: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get(import.meta.env.VITE_FAQ_JSON_URL, () => HttpResponse.json({ en: { groups: [] } }))
      ]
    }
  },
  args: {
    ...Default.args,
    groupBy: 'contentItems',
    startYear: 1910,
    endYear: 1916,
    minDate: new Date(1910, 0, 1),
    maxDate: new Date(1916, 11, 31),
    values: [
      annualValue(1910, 0, 0),
      annualValue(1911, 4, 4),
      annualValue(1912, 2, 4),
      annualValue(1913, 1, 4),
      annualValue(1914, 1, 1000),
      annualValue(1915, 0, 4),
      annualValue(1916, 0)
    ]
  },
  play: async ({ canvas, userEvent }) => {
    const chart = canvas.getByTestId('timeline')
    const plot = chart.querySelector('.context rect')!
    const checkYear = async (year: number, expected: string) => {
      const bounds = plot.getBoundingClientRect()
      await fireEvent.mouseMove(plot, {
        clientX: bounds.left + (bounds.width * (year - 1910)) / 6,
        clientY: bounds.top + bounds.height / 2
      })
      await waitFor(() =>
        expect(chart.querySelector('.Tooltip')).toHaveTextContent(year + ' · ' + expected)
      )
    }

    await userEvent.click(canvas.getByText('%'))
    await checkYear(1911, '100%')
    await checkYear(1913, '25%')
    await checkYear(1914, '0.1%')
    await checkYear(1915, '0%')
    await checkYear(1910, '0%')
    await checkYear(1916, '0%')
    await userEvent.click(canvas.getByText(/power scale/i))
    await checkYear(1913, '25%')
    await userEvent.click(canvas.getByText(/^sum$/i))
    await checkYear(1911, '4 content items')
  }
}
