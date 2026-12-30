import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect } from 'storybook/test'
import { getCurrentInstance, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { getImpressoMetadata } from '@/models/ImpressoMetadata'
import EntitiesDetailPage from './EntitiesDetailPage.vue'

const emptyPage = { template: '<div />' }

// `storybook-vue3-router` has its own copy of vue-router, so `useRouter()` in `BNavItem`
// does not find its router and the tabs are not links. This uses the router of the app.
const withRoute = (path: string) => () => ({
  setup() {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/entities/:entity_id', name: 'entity', component: emptyPage },
        { path: '/search', name: 'search', component: emptyPage }
      ]
    })
    const ready = ref(false)
    getCurrentInstance()!.appContext.app.use(router)
    router.push(path).then(() => (ready.value = true))
    return { ready }
  },
  template: '<story v-if="ready" />'
})

const meta = {
  component: EntitiesDetailPage,
  beforeEach: () => {
    // the first and last year of the timeline
    const metadata = getImpressoMetadata()
    const previous = metadata.impressoDocumentsYearSpan
    metadata.impressoDocumentsYearSpan = { firstYear: 1890, lastYear: 1910 }
    return () => {
      metadata.impressoDocumentsYearSpan = previous
    }
  },
  parameters: {
    layout: 'fullscreen',
    msw: {
      handlers: [
        http.get('/api/entities/:id', ({ params }) =>
          HttpResponse.json({
            id: params.id,
            name: 'Paris',
            type: 'location',
            countItems: 10280995,
            countMentions: 25260276
          })
        ),
        http.get('/api/search-facets/search/year', () =>
          HttpResponse.json({
            type: 'year',
            numBuckets: 3,
            buckets: [1900, 1901, 1902].map((y, i) => ({
              val: String(y),
              count: 100 * (i + 1),
              item: { y, refs: { c: 100 * (i + 1), a: 100 * (i + 1) } }
            }))
          })
        ),
        http.get('/api/search-facets/search', () => HttpResponse.json({ data: [], total: 0 })),
        http.get('/api/content-items', () =>
          HttpResponse.json({ data: [], pagination: { total: 0, offset: 0, limit: 10 } })
        )
      ]
    }
  }
} satisfies Meta<typeof EntitiesDetailPage>

export default meta
type Story = StoryObj<typeof meta>

export const Overview: Story = {
  decorators: [withRoute('/entities/Q90')],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('link', { name: /^overview$/i })).toBeVisible()
    await expect(canvas.getByRole('link', { name: /related content items/ })).toBeVisible()
    await expect(canvas.queryByRole('link', { name: /mentioned/i })).toBeNull()
  }
}

export const ContentItems: Story = {
  decorators: [withRoute('/entities/Q90?tab=content-items')],
  play: async ({ canvas }) => {
    const tab = await canvas.findByRole('link', { name: /related content items/ })
    await expect(tab.closest('.active')).not.toBeNull()
  }
}

/** Old links with `tab=mentions` open the overview. */
export const OldMentionsLink: Story = {
  decorators: [withRoute('/entities/Q90?tab=mentions')],
  play: async ({ canvas }) => {
    const tab = await canvas.findByRole('link', { name: /^overview$/i })
    await expect(tab.closest('.active')).not.toBeNull()
    await expect(canvas.queryByRole('link', { name: /mentioned/i })).toBeNull()
  }
}
