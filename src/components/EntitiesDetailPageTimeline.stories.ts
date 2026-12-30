import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, waitFor } from 'storybook/test'
import { getCurrentInstance, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { getImpressoMetadata } from '@/models/ImpressoMetadata'
import EntitiesDetailPage from './EntitiesDetailPage.vue'

const emptyPage = { template: '<div />' }

const withEntityRoute = () => ({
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
    router.push('/entities/Q90').then(() => (ready.value = true))
    return { ready }
  },
  template: '<story v-if="ready" />'
})

const getEntity = http.get('/api/entities/:id', ({ params }) =>
  HttpResponse.json({
    id: params.id,
    name: 'Paris',
    type: 'location',
    countItems: 10280995,
    countMentions: 25260276
  })
)

const allYears = Array.from({ length: 200 }, (_, i) => 1800 + i)
const countOf = (year: number) => Math.round(180000 * Math.exp(-(((year - 1928) / 40) ** 2)))

/** Like the API: the largest buckets first, and only 10 if the request has no limit. */
const findYears = (years: number[]) =>
  http.get('/api/search-facets/search', ({ request }) => {
    const params = new URL(request.url).searchParams
    if (![...params.values()].includes('year')) return HttpResponse.json({ data: [], total: 0 })
    const buckets = years
      .map(y => ({ value: String(y), count: countOf(y), item: { y } }))
      .sort((a, b) => b.count - a.count)
      .slice(0, Number(params.get('limit') ?? 10))
    return HttpResponse.json({
      data: [{ type: 'year', numBuckets: years.length, buckets }],
      total: 1
    })
  })

const meta = {
  component: EntitiesDetailPage,
  decorators: [withEntityRoute],
  beforeEach: () => {
    // the first and last year of the timeline
    const metadata = getImpressoMetadata()
    const previous = metadata.impressoDocumentsYearSpan
    metadata.impressoDocumentsYearSpan = { firstYear: 1738, lastYear: 2023 }
    return () => {
      metadata.impressoDocumentsYearSpan = previous
    }
  },
  parameters: { layout: 'fullscreen' }
} satisfies Meta<typeof EntitiesDetailPage>

export default meta
type Story = StoryObj<typeof meta>

/** The timeline covers every year, not only the 10 years with the most content items. */
export const AllYears: Story = {
  parameters: { msw: { handlers: [getEntity, findYears(allYears)] } },
  play: async ({ canvas }) => {
    const timeline = await canvas.findByTestId('timeline')
    await waitFor(() => {
      const area = timeline.querySelector<SVGGraphicsElement>('path.area')
      expect(area!.getBBox().width).toBeGreaterThan(timeline.getBoundingClientRect().width / 2)
    })
  }
}

export const NoYears: Story = {
  parameters: { msw: { handlers: [getEntity, findYears([])] } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/no content items for this entity/)).toBeVisible()
  }
}

export const TimelineError: Story = {
  parameters: {
    msw: {
      handlers: [
        getEntity,
        http.get('/api/search-facets/search', () => new HttpResponse(null, { status: 500 }))
      ]
    }
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Unable to load timeline data.')).toBeVisible()
  }
}
