import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn } from 'storybook/test'
import { vueRouter } from 'storybook-vue3-router'
import RecentSearchesList from './RecentSearchesList.vue'
import { useSearchQueriesStore } from '@/stores/searchQueries'
import type { SearchQueryHashEntry } from '@/stores/searchQueries'

const Hour = 60 * 60 * 1000

export const sampleEntries = (): SearchQueryHashEntry[] => [
  {
    hash: 'Cg0IARACGAcqBXJpZXNl',
    timestamp: Date.now() - Hour / 3,
    summary: 'containing riese · written in German OR French'
  },
  {
    hash: 'ChEQAhgHKgV2ZW50ZSoEdmlucw==',
    timestamp: Date.now() - Hour,
    summary: 'containing vente OR vins'
  },
  {
    hash: 'CgoQAhgHKgRnb2xm',
    timestamp: Date.now() - 5 * Hour,
    summary: 'containing golf · tagged with topic General sports results'
  }
]

const renderWith = (entries: SearchQueryHashEntry[]): Story['render'] => {
  return args => ({
    components: { RecentSearchesList },
    setup() {
      useSearchQueriesStore().$patch({ entries })
      return { args }
    },
    template:
      '<div style="width: 700px; padding: 1rem; background: #fff"><RecentSearchesList v-bind="args" /></div>'
  })
}

const meta = {
  component: RecentSearchesList,
  decorators: [
    vueRouter([
      { path: '/', name: 'home', component: { template: '<div />' } },
      { path: '/search', name: 'search', component: { template: '<div />' } },
      { path: '/sources', name: 'sources', component: { template: '<div />' } }
    ])
  ],
  excludeStories: ['sampleEntries'],
  args: { onSelect: fn() }
} satisfies Meta<typeof RecentSearchesList>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: renderWith(sampleEntries()),
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3)
    await userEvent.click(canvas.getAllByRole('link', { name: 'Corpus overview' })[0])
    await expect(args.onSelect).toHaveBeenCalledOnce()
  }
}

export const Empty: Story = {
  render: renderWith([]),
  play: async ({ args, canvas }) => {
    await expect(canvas.getByText('Your recent searches will appear here.')).toBeVisible()
    await expect(canvas.queryByRole('link')).toBeNull()
    await expect(args.onSelect).not.toHaveBeenCalled()
  }
}
