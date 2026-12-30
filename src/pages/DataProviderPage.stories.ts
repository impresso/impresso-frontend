import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, waitFor } from 'storybook/test'
import { getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { MockContentItemPublicDomain } from '.storybook/mockData/contentItems'
import { findDataProvidersHandler } from '.storybook/mswHandlers'
import ItemOverview from '@/components/ItemOverview.vue'
import ListOfContentItems from '@/components/ListOfContentItems.vue'
import { getImpressoMetadata } from '@/models/ImpressoMetadata'
import { Routes } from '@/router/routes'
import DataProviderPage from './DataProviderPage.vue'

const { overview, contentItems } = Routes.dataProvider.children

const bucket = (id: string, name: string, count: number) => ({
  value: id,
  count,
  item: { id, name }
})

const facets = [
  {
    type: 'year',
    numBuckets: 60,
    buckets: Array.from({ length: 60 }, (_, i) => ({
      value: String(1940 + i),
      count: 200 + ((i * 37) % 300),
      item: { y: 1940 + i }
    }))
  },
  {
    type: 'mediaSource',
    numBuckets: 2,
    buckets: [bucket('miroir', 'Miroir du monde', 9120), bucket('journal', 'Journal de midi', 4310)]
  },
  { type: 'language', numBuckets: 1, buckets: [bucket('fr', 'French', 26130)] },
  {
    type: 'location',
    numBuckets: 2,
    buckets: [bucket('geneva', 'Geneva', 3120), bucket('lausanne', 'Lausanne', 2880)]
  }
]

const facetsHandler = (available: typeof facets) =>
  http.get('/api/search-facets/search', ({ request }) => {
    const types = [...new URL(request.url).searchParams]
      .filter(([key]) => key.startsWith('facets'))
      .map(([, value]) => value)
    return HttpResponse.json({ data: available.filter(({ type }) => types.includes(type)) })
  })

const contentItemsHandler = http.get('/api/content-items', () =>
  HttpResponse.json({
    data: [MockContentItemPublicDomain],
    pagination: { total: 1, limit: 12, offset: 0 }
  })
)

interface StoryArgs {
  providerId: string
  routeName: string
}

const meta = {
  component: DataProviderPage,
  args: { providerId: 'RTS', routeName: overview.name },
  render: args => ({
    setup() {
      const component = { template: '<div />' }
      const router = createRouter({
        history: createMemoryHistory(),
        routes: [
          {
            path: Routes.dataProvider.path,
            component: DataProviderPage,
            children: [
              { ...overview, component: ItemOverview },
              { ...contentItems, component: ListOfContentItems }
            ]
          },
          { path: '/search', name: 'search', component },
          { path: '/content-item/:content_item_id', name: 'contentItem', component },
          { path: '/:catchAll(.*)', component }
        ]
      })
      getCurrentInstance()!.appContext.app.use(router)
      void router.push({ name: args.routeName, params: { provider_id: args.providerId } })
    },
    template: '<div style="height: 90vh"><router-view /></div>'
  }),
  beforeEach: () => {
    const metadata = getImpressoMetadata()
    const previous = metadata.impressoDataProviders
    metadata.impressoDataProviders = [
      {
        id: 'RTS',
        names: [{ langCode: 'en', name: 'Swiss Radio Television (RTS)' }],
        bitmapIndex: 1
      },
      { id: 'DLR', names: [{ langCode: 'en', name: 'Radio Germany (DLR)' }], bitmapIndex: 2 }
    ]
    return () => {
      metadata.impressoDataProviders = previous
    }
  },
  parameters: {
    msw: { handlers: [facetsHandler(facets), contentItemsHandler, findDataProvidersHandler] }
  }
} satisfies Meta<StoryArgs>

export default meta
type Story = StoryObj<StoryArgs>

/** Content items over time and the most frequent values, limited to one provider. */
export const Overview: Story = {
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole('heading', { level: 3, name: 'Swiss Radio Television (RTS)' })
    ).toBeVisible()
    await expect(await canvas.findByText('Miroir du monde')).toBeVisible()
    await expect(canvas.getByRole('link', { name: 'Overview' })).toHaveClass('active')
    // The sidebar lists the other providers to move on to.
    await expect(
      await canvas.findByRole('link', { name: 'National Library of Luxembourg' })
    ).toBeVisible()
  }
}

export const ContentItems: Story = {
  args: { routeName: contentItems.name },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('link', { name: 'Content items' })).toHaveClass('active')
    await expect(await canvas.findByRole('link', { name: '! Consummatum est !' })).toBeVisible()
  }
}

/** A provider from the list that has no content in Impresso yet. */
export const NoContentItems: Story = {
  args: { providerId: 'DLR' },
  parameters: {
    msw: { handlers: [facetsHandler([]), contentItemsHandler, findDataProvidersHandler] }
  },
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getAllByText(/no content items from this provider/i)).toHaveLength(1)
    )
  }
}

export const UnknownProvider: Story = {
  args: { providerId: 'nope' },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'There is no provider with the id "nope".'
    )
  }
}
