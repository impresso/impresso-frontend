import type { Meta, StoryObj } from '@storybook/vue3-vite'
import SourcesOverviewTimeline, { type TimelineViewport } from './SourcesOverviewTimeline.vue'
import { DataValue } from './SourcesOverviewDateValueItem.vue'
import SourceOverviewNavigator from './SourceOverviewNavigator.vue'
import { ref } from 'vue'
import { expect, fireEvent, waitFor } from 'storybook/test'

const MockDataValues: DataValue[] = Array.from({ length: 100 }, (_, i) => ({
  id: (i + 1).toString(),
  date: new Date(
    `18${Math.floor(Math.random() * 100)
      .toString()
      .padStart(2, '0')}-01-01`
  ),
  dateRange: [
    new Date(
      `18${Math.floor(Math.random() * 100)
        .toString()
        .padStart(2, '0')}-01-01`
    ),
    new Date(
      `18${Math.floor(Math.random() * 100)
        .toString()
        .padStart(2, '0')}-12-31`
    )
  ],
  label: `Example ${i + 1}`,
  value: Math.floor(Math.random() * 100)
}))

const meta: Meta<typeof SourcesOverviewTimeline> = {
  title: 'SourceOverview/Timeline',
  component: SourcesOverviewTimeline,
  render: args => ({
    components: { SourcesOverviewTimeline },
    setup() {
      return { args }
    },
    template:
      '<SourcesOverviewTimeline v-bind="args" style="height: 500px; border: 1px solid purple" />'
  }),
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A timeline component that displays a year-based timeline with configurable date ranges and minimum gap between ticks.'
      }
    }
  },
  argTypes: {
    startDate: {
      control: 'date',
      description: 'The starting date of the timeline'
    },
    endDate: {
      control: 'date',
      description: 'The ending date of the timeline'
    },
    minimumGap: {
      control: { type: 'number', min: 10, max: 100, step: 5 },
      description: 'Minimum distance in pixels between ticks'
    }
  },
  args: {
    startDate: new Date('1700-01-01'),
    endDate: new Date('2030-12-31'),
    minimumGap: 10
  }
}

export default meta
type Story = StoryObj<typeof meta>

// Default story
export const Default: Story = {
  args: {
    startDate: new Date('1800-01-01'),
    endDate: new Date('1900-12-31'),
    dataValues: [
      {
        id: '1',
        date: new Date('1850-01-01'),
        dateRange: [new Date('1850-01-01'), new Date('1855-12-31')],
        label: 'Example from 1850',
        value: 100,
        dataValues: [
          {
            id: '1.1',
            date: new Date('1850-01-01'),
            dateRange: [new Date('1850-01-01'), new Date('1850-12-31')],
            label: 'Sub Example 2',
            value: 20
          },
          {
            id: '1.3',
            date: new Date('1851-01-01'),
            dateRange: [new Date('1851-01-01'), new Date('1852-12-31')],
            label: 'Sub Example 3',
            value: 15
          },
          {
            id: '1.4',
            date: new Date('1855-01-01'),
            dateRange: [new Date('1855-01-01'), new Date('1855-12-31')],
            label: 'Sub Example 4',
            value: 25
          }
        ]
      },
      {
        id: '2',
        date: new Date('1880-01-08'),
        dateRange: [new Date('1875-01-08'), new Date('1875-12-31')],
        label: 'Example from 1880',
        value: 100,
        dataValues: [
          {
            id: '2.1',
            date: new Date('1875-01-08'),
            dateRange: [new Date('1875-01-08'), new Date('1875-12-31')],
            label: 'Sub Example 1',
            value: 35
          }
        ]
      }
    ],
    minimumGap: 8
  }
}

const moveMouseTo = async (canvasElement: HTMLElement, clientX: number, clientY: number) => {
  const container = canvasElement.querySelector('.timeline-container') as HTMLElement
  await fireEvent.mouseMove(container, { clientX, clientY })
}
const getBar = (canvasElement: HTMLElement) =>
  canvasElement.querySelector('.SourcesOverviewDateValueItem .bar') as HTMLElement

/** The tooltip and the frame show that the mouse is on a media source. */
export const MouseOnBar: Story = {
  args: Default.args,
  play: async ({ canvasElement }) => {
    const { left, top, height } = getBar(canvasElement).getBoundingClientRect()
    await moveMouseTo(canvasElement, left + 2, top + height / 2)
    const tooltip = canvasElement.querySelector('.Tooltip')
    await waitFor(() => expect(tooltip).toHaveClass('active'))
    await expect(tooltip).toHaveTextContent('Example from 1850')
    await expect(canvasElement.querySelectorAll('.highlighted')).toHaveLength(1)
  }
}

/** Next to a bar, only the year is shown. */
export const MouseNextToBar: Story = {
  args: Default.args,
  play: async ({ canvasElement }) => {
    const { right, top, height } = getBar(canvasElement).getBoundingClientRect()
    await moveMouseTo(canvasElement, right + 150, top + height / 2)
    await expect(canvasElement.querySelector('.Tooltip')).not.toHaveClass('active')
    await expect(canvasElement.querySelector('.highlighted')).toBeNull()
  }
}

export const ManyItems: Story = {
  args: {
    startDate: new Date('1800-01-01'),
    endDate: new Date('1900-12-31'),
    dataValues: MockDataValues,
    minimumGap: 10
  }
}

export const ManyItemsWithNavigator: Story = {
  args: {
    startDate: new Date('1800-01-01'),
    endDate: new Date('1900-12-31'),
    dataValues: MockDataValues,
    minimumGap: 50,
    fitToContainerWidth: false
  },
  render: args => ({
    components: { SourcesOverviewTimeline, SourceOverviewNavigator },
    setup() {
      const timelineRef = ref<InstanceType<typeof SourcesOverviewTimeline>>()
      const viewport = ref<TimelineViewport | null>(null)

      const handleScrollUpdate = (updated: TimelineViewport) => {
        viewport.value = updated
        timelineRef.value?.scrollTo(updated.scrollLeft, updated.scrollTop)
      }

      return { args, timelineRef, viewport, handleScrollUpdate }
    },

    template: `
      <div style="position: relative; overflow:scroll;">
        <SourcesOverviewTimeline 
          ref="timelineRef"
          v-bind="args" 
          style=" height: 500px; border: 1px solid purple" 
          @viewport-change="viewport = $event"
        />
        <p>
        This timeline component has fixed gap between year ticks and it needs a navigator. Note that fitToContainerWidth is false to show horizontal padding and how to use the component SourceOverviewNavigator correctly.
        </p>
        <div class="position-absolute pointer-events-none" style="top: 0; left: 0; right: 0; height: 500px">
          <SourceOverviewNavigator
            :zIndex="1038"
            :tooltipPosition="viewport"
            @update:tooltipPosition="handleScrollUpdate"
          >
            <footer class="m-2">
              <button
                class="btn btn-sm border border-dark btn-outline-secondary"
                
              >
                {{ $t('gettingStarted') }}
              </button>
            </footer>
          </SourceOverviewNavigator>
        </div>
      </div>
      `
  })
}

/** While loading, or without results: no axis and no pointer. */
export const Empty: Story = {
  args: {
    // the placeholder dates of the Corpus overview when there is no data
    startDate: new Date('2030-12-31'),
    endDate: new Date('1700-01-01'),
    dataValues: [],
    fitToContainerWidth: false
  },
  play: async ({ canvasElement, userEvent }) => {
    const timeline = canvasElement.querySelector('.timeline-container')!
    await userEvent.hover(timeline)
    await userEvent.click(timeline)
    await expect(canvasElement).not.toHaveTextContent('NaN')
    await expect(canvasElement.querySelector('svg')).toBeNull()
  }
}

const toRadioDataValue = (id: string, label: string, from: number, to: number): DataValue => ({
  id,
  label,
  date: new Date(from, 0, 1),
  dateRange: [new Date(from, 0, 1), new Date(to, 11, 31)],
  value: 100,
  item: { id, name: label, type: 'radio_broadcast', medium: 'audio' },
  dataValues: [
    {
      id: `${id}-${from}`,
      date: new Date(from, 0, 1),
      dateRange: [new Date(from, 0, 1), new Date(from, 11, 31)],
      value: 100
    }
  ]
})

/** Titles stay readable when their bars start at the left edge (issue 1964). */
export const TitlesAtTheLeftEdge: Story = {
  args: {
    startDate: new Date(1940, 0, 1),
    endDate: new Date(1945, 11, 31),
    minimumGap: 10,
    minimumVerticalGap: 50,
    fitToContainerWidth: false,
    dataValues: [
      toRadioDataValue('1', 'Chronique du jour', 1940, 1945),
      toRadioDataValue('2', 'Swiss Observer', 1940, 1945),
      toRadioDataValue(
        '3',
        "Tribune de Paris : Les hommes, les événements, les idées à l'ordre du jour",
        1940,
        1945
      ),
      toRadioDataValue('4', 'La légion des volontaires français', 1944, 1945)
    ]
  },
  play: async ({ canvas, canvasElement }) => {
    const isCut = (title: string) => {
      const label = canvas.getByTitle(title)
      return label.scrollWidth > label.clientWidth
    }
    await waitFor(() => expect(isCut('Chronique du jour')).toBe(false))
    await expect(isCut('Swiss Observer')).toBe(false)
    await expect(isCut('La légion des volontaires français')).toBe(false)

    // no title starts outside the timeline, even when it is shortened
    const left = canvasElement.querySelector('.timeline-container')!.getBoundingClientRect().left
    for (const label of canvasElement.querySelectorAll('.label')) {
      await expect(label.getBoundingClientRect().left).toBeGreaterThanOrEqual(left)
    }

    await expect(canvas.getByText('1 of 4')).toBeVisible()
    await expect(canvas.getByText('4 of 4')).toBeVisible()
  }
}

/** The tooltip shows the medium and type as readable text (issue 1980). */
export const TooltipWithMediaType: Story = {
  args: TitlesAtTheLeftEdge.args,
  play: async ({ canvas, canvasElement }) => {
    const container = canvasElement.querySelector('.timeline-container')!
    const { left, top, width } = container.getBoundingClientRect()
    await fireEvent.mouseEnter(container)
    await fireEvent.mouseMove(container, { clientX: left + width / 2, clientY: top + 90 })
    await expect(await canvas.findByText('audio · radio broadcast')).toBeVisible()
  }
}

/** The titles take at most 40% of a narrow timeline, so that the bars stay visible. */
export const NarrowContainer: Story = {
  args: { ...TitlesAtTheLeftEdge.args, fitToContainerWidth: true },
  decorators: [() => ({ template: '<div style="width: 420px"><story /></div>' })]
}
