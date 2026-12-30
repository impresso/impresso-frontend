import type { Meta, StoryObj } from '@storybook/vue3-vite'
import SourcesOverviewDateValueItem from './SourcesOverviewDateValueItem.vue'

const meta: Meta<typeof SourcesOverviewDateValueItem> = {
  title: 'SourceOverview/DataValueItem',
  component: SourcesOverviewDateValueItem,
  render: args => ({
    components: { SourcesOverviewDateValueItem },
    setup() {
      return { args }
    },
    template:
      '<div style="height: 500px; border: 1px solid purple"><SourcesOverviewDateValueItem style="transform: translate(100px, 0);"v-bind="args" /></div>'
  })
}

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    dataValue: {
      id: '1',
      date: new Date('2020-01-01'),
      dateRange: [new Date('2020-01-01'), new Date('2020-12-31')],
      value: 100,
      label: 'Test Item',
      dataValues: [
        {
          id: '1.1',
          date: new Date('2020-01-01'),
          dateRange: [new Date('2020-01-01'), new Date('2020-06-30')],
          value: 60,
          label: 'Sub Item 1'
        },
        {
          id: '1.2',
          date: new Date('2020-07-01'),
          dateRange: [new Date('2020-07-01'), new Date('2020-12-31')],
          value: 40,
          label: 'Sub Item 2'
        }
      ]
    },
    height: 100,
    width: 200
  }
}

export const withZeroes: Story = {
  args: {
    normalizeLocally: true,
    dataValue: {
      id: '1',
      date: new Date('2020-01-01'),
      dateRange: [new Date('2020-01-01'), new Date('2024-12-31')],
      value: 120,
      label: 'Test Item',

      dataValues: [
        {
          id: '1.1',
          date: new Date('2020-01-01'),
          dateRange: [new Date('2020-01-01'), new Date('2020-06-30')],
          value: 60,
          label: 'Sub Item 1'
        },
        {
          id: '1.2',
          date: new Date('2020-07-01'),
          dateRange: [new Date('2020-07-01'), new Date('2020-12-31')],
          value: 40,
          label: 'Sub Item 2'
        },
        {
          id: '1.3',
          date: new Date('2023-01-01'),
          dateRange: [new Date('2023-01-01'), new Date('2023-07-01')],
          value: 1,
          label: 'Sub Item 3'
        },
        {
          id: '1.4',
          date: new Date('2024-07-01'),
          dateRange: [new Date('2024-07-01'), new Date('2024-12-31')],
          value: 20,
          label: 'Sub Item 4'
        }
      ]
    },
    height: 100,
    width: 200
  }
}

/** The frame while the tooltip of the bar is shown. */
export const Highlighted: Story = {
  args: { ...Default.args, highlighted: true }
}

export const ShortenedTitleWithCounter: Story = {
  args: {
    ...Default.args,
    dataValue: {
      ...Default.args!.dataValue!,
      item: { name: 'Bulletin des séances de la Constituante', type: 'newspaper' }
    },
    height: 50,
    maxLabelWidth: 120,
    counter: '1 of 94'
  },
  render: args => ({
    components: { SourcesOverviewDateValueItem },
    setup() {
      return { args }
    },
    template:
      '<div style="height: 100px"><SourcesOverviewDateValueItem style="transform: translate(240px, 0)" v-bind="args" /></div>'
  })
}
