import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn } from 'storybook/test'
import { vueRouter } from 'storybook-vue3-router'
import RecentSearchesModal from './RecentSearchesModal.vue'
import { sampleEntries } from './RecentSearchesList.stories'
import { useSearchQueriesStore } from '@/stores/searchQueries'
import type { SearchQueryHashEntry } from '@/stores/searchQueries'

const renderWith = (entries: SearchQueryHashEntry[]): Story['render'] => {
  return args => ({
    components: { RecentSearchesModal },
    setup() {
      useSearchQueriesStore().$patch({ entries })
      return { args }
    },
    template: '<RecentSearchesModal v-bind="args" />'
  })
}

const meta = {
  component: RecentSearchesModal,
  decorators: [
    vueRouter([
      { path: '/', name: 'home', component: { template: '<div />' } },
      { path: '/search', name: 'search', component: { template: '<div />' } },
      { path: '/sources', name: 'sources', component: { template: '<div />' } }
    ])
  ],
  args: { isVisible: true, onDismiss: fn() }
} satisfies Meta<typeof RecentSearchesModal>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: renderWith(sampleEntries()),
  play: async ({ args, canvas, userEvent }) => {
    await expect(await canvas.findByText(/^Your last 10 searches in Search Text/)).toBeVisible()
    await userEvent.click(canvas.getAllByRole('link', { name: 'Search Text' })[0])
    await expect(args.onDismiss).toHaveBeenCalledOnce()
  }
}

export const Empty: Story = {
  render: renderWith([]),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Your recent searches will appear here.')).toBeVisible()
  }
}
