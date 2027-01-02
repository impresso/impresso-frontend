import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import JobCard from './JobCard.vue'
import Job from '@/models/Job'

const meta: Meta<typeof JobCard> = {
  title: 'Components/Lists/JobCard',
  component: JobCard,
  tags: ['autodocs'],
  render: args => ({
    setup() {
      return { args }
    },
    components: { JobCard },
    template: `
      <div style="width: 350px; background: var(--clr-grey-100); padding: 8px;">
        <JobCard v-bind="args" />
      </div>
    `
  })
}

export default meta
type Story = StoryObj<typeof meta>

const runningJob = new Job({
  id: 101,
  type: 'EXP',
  status: 'RUN',
  progress: 0.42,
  description:
    'Search export - newspaper: Gazette de Lausanne; date range: Jan 1, 1920 to Dec 31, 1921 (1,280 content items)',
  creationDate: new Date(Date.now() - 90_000),
  lastModifiedDate: new Date(),
  extra: {
    progress: 0.42,
    total: 1280,
    message: 'Writing CSV…',
    sq: 'abc123'
  }
})

const doneJob = new Job({
  id: 102,
  type: 'EXP',
  status: 'DON',
  progress: 1,
  description: 'Export of 12 selected content items',
  creationDate: new Date(Date.now() - 3600_000),
  lastModifiedDate: new Date(),
  extra: {
    progress: 1,
    total: 12
  }
})

const cancelledJob = new Job({
  id: 103,
  type: 'EXC',
  status: 'STO',
  progress: 0.15,
  description: 'Export of collection "My Collection"',
  creationDate: new Date(Date.now() - 600_000),
  lastModifiedDate: new Date(),
  extra: {
    progress: 0.15,
    total: 400,
    collection: { id: 'c1', name: 'My Collection', status: 'ACT' }
  }
})

export const Running: Story = {
  args: { item: runningJob }
}

export const Done: Story = {
  args: { item: doneJob }
}

export const Cancelled: Story = {
  args: { item: cancelledJob }
}

const collection = { id: 'local-cholera', name: 'Cholera in the press', status: 'PRI' }

const additionStory = (status: string, extra: Record<string, unknown>): Story => ({
  args: {
    item: new Job({
      id: 104,
      type: 'BCQ',
      status,
      creationDate: new Date(Date.now() - 60_000),
      lastModifiedDate: new Date(),
      extra: { collection, total: 1300, ...extra }
    })
  }
})

export const AdditionRunning: Story = {
  ...additionStory('RUN', {}),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('in progress')).toBeVisible()
    await expect(canvas.queryByRole('button', { name: 'Stop' })).toBeNull()
    await expect(canvas.queryByRole('progressbar')).toBeNull()
  }
}

export const AdditionCompleted: Story = {
  ...additionStory('DON', { added: 1247 }),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('1,247 items added to your collection. 53 items were already in it.')
    ).toBeVisible()
  }
}

export const AdditionRejected: Story = {
  ...additionStory('ERR', {
    message:
      'No items were added. This operation would exceed the limit of 50,000 distinct items. Narrow your search or select fewer items.'
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/exceed the limit of 50,000 distinct items/)).toBeVisible()
  }
}

/** The description contains what users typed, so it is shown as text and never as HTML. */
export const DescriptionWithMarkup: Story = {
  args: {
    item: new Job({
      ...doneJob,
      id: 105,
      description: 'Search export - query: <b>Somme</b> (25 content items)'
    })
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('Search export - query: <b>Somme</b> (25 content items)')
    ).toBeVisible()
  }
}

export const CollectionDescriptionWithMarkup: Story = {
  args: {
    item: new Job({
      ...cancelledJob,
      id: 106,
      extra: {
        total: 400,
        collection: {
          id: 'c1',
          name: 'My Collection',
          status: 'PRI',
          description: 'containing <b>Somme</b>'
        }
      }
    })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('containing <b>Somme</b>')).toBeVisible()
  }
}
