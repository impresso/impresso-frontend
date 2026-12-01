import type { Meta, StoryObj } from '@storybook/vue3-vite'
import SearchQueryItem from './SearchQueryItem.vue'

const meta: Meta<typeof SearchQueryItem> = {
  title: 'Components/modules/lists/SearchQueryItem',
  component: SearchQueryItem,
  tags: ['autodocs'],
  args: {
    item: {
      id: 'sq-1',
      name: 'Spanish flu in Switzerland',
      description: 'Articles about the 1918 influenza epidemic.',
      creationDate: '2024-03-01T10:00:00Z',
      lastModifiedDate: '2025-01-15T09:30:00Z',
      countItems: 1234
    },
    showIcon: true,
    showDescription: true
  }
}

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithId: Story = { args: { showId: true } }
