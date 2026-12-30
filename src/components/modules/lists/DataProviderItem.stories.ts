import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { vueRouter } from 'storybook-vue3-router'
import { expect, fn } from 'storybook/test'
import { MockDataProviders } from '.storybook/mockData/dataProviders'
import { getImpressoMetadata } from '@/models/ImpressoMetadata'
import { Routes } from '@/router/routes'
import DataProviderItem from './DataProviderItem.vue'
import type { DataProviderItemProps } from './DataProviderItem.vue'

const [swissNationalLibrary] = MockDataProviders

const baseArgs = {
  dataProviderItem: {
    ...swissNationalLibrary,
    name: swissNationalLibrary.names[0].name
  },
  showTitle: true,
  showLink: true,
  showId: false
} satisfies DataProviderItemProps

const meta: Meta<typeof DataProviderItem> = {
  component: DataProviderItem,
  decorators: [
    vueRouter([
      {
        name: Routes.dataProvider.children.overview.name,
        path: Routes.dataProvider.path,
        redirect: '/provider/mock',
        beforeEnter: fn(() => false)
      }
    ])
  ],
  // The name shown is the one of the list loaded at startup, in the language of the browser.
  beforeEach: () => {
    const metadata = getImpressoMetadata()
    const previous = metadata.impressoDataProviders
    metadata.impressoDataProviders = MockDataProviders
    return () => {
      metadata.impressoDataProviders = previous
    }
  },
  render: args => ({
    components: { DataProviderItem },
    setup() {
      return { args }
    },
    template: '<DataProviderItem v-bind="args" />'
  })
}

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: baseArgs,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Swiss National Library' })).toHaveAttribute(
      'href',
      '/provider/SNL'
    )
  }
}

/** In a list, for the provider that is already open: there is nowhere to go. */
export const WithoutLink: Story = {
  args: { ...baseArgs, showLink: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('link')).toBeNull()
    await expect(canvas.getByText('Swiss National Library')).toBeVisible()
  }
}

/** Providers whose name says little on its own are easier to tell apart by their id. */
export const WithId: Story = {
  args: { ...baseArgs, showId: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('SNL')).toBeVisible()
  }
}

/** A provider missing from the list loaded at startup falls back to the name it came with. */
export const UnknownToTheGlobalList: Story = {
  args: {
    ...baseArgs,
    dataProviderItem: {
      id: 'ACME',
      name: 'Acme Newspaper Archive',
      names: [{ langCode: 'en', name: 'Acme Newspaper Archive' }]
    }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Acme Newspaper Archive' })).toBeVisible()
  }
}
