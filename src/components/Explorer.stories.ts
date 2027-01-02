import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse, delay } from 'msw'
import { expect, fireEvent, fn, screen, waitFor, within } from 'storybook/test'
import Explorer from '@/components/Explorer.vue'
import { SupportedFiltersByContext } from '@/logic/filters'
import type { FacetType } from '@/models'

const options: Record<string, [value: string, count: number, item?: object][]> = {
  month: [
    ['3', 5814],
    ['10', 5718],
    ['12', 5585]
  ],
  type: [
    ['ar', 42838],
    ['ad', 12189]
  ],
  permissionGetImage: [
    ['0', 3992, { id: '0', title: 'Public Domain', bitmapPosition: 0 }],
    ['1', 224, { id: '1', title: 'Basic User Plan', bitmapPosition: 1 }]
  ]
}

const years = Array.from({ length: 200 }, (_, i) => ({
  value: String(1800 + i),
  count: 50 + ((i * 37) % 100),
  item: { y: 1800 + i }
}))

const sliderBuckets = {
  ocrQuality: Array.from({ length: 21 }, (_, i) => ({ value: i / 20, count: 10 + i * 5 })),
  contentLength: Array.from({ length: 20 }, (_, i) => ({ value: 1 + i * 50, count: 200 - i * 10 }))
}

const facetHandler = http.get('/api/search-facets/search/:type', ({ params, request }) => {
  const type = String(params.type)
  if (type in sliderBuckets) {
    const buckets = sliderBuckets[type as keyof typeof sliderBuckets]
    return HttpResponse.json({ type, numBuckets: buckets.length, buckets })
  }
  const limit = Number(new URL(request.url).searchParams.get('limit'))
  const buckets =
    type === 'daterange'
      ? years
      : (options[type] ?? []).map(([value, count, item]) => ({ value, count, item }))
  return HttpResponse.json({
    type,
    numBuckets: buckets.length,
    buckets: buckets.slice(0, limit || undefined)
  })
})

const statsHandler = http.get('/api/stats', ({ request }) => {
  const isOcrQuality = request.url.includes('ocrQuality')
  return HttpResponse.json({
    statistics: isOcrQuality ? { min: 0, max: 1 } : { min: 1, max: 1000 },
    total: 1000
  })
})

const facetHandlers = [
  facetHandler,
  statsHandler,
  http.get('/api/stats/:facet', ({ params }) =>
    HttpResponse.json({
      statistics: params.facet === 'ocrQuality' ? { min: 0, max: 1 } : { min: 1, max: 1000 },
      total: 1000
    })
  )
]

const meta = {
  component: Explorer,
  tags: ['autodocs'],
  args: {
    modelValue: [{ type: 'string', q: 'riese' }],
    searchingEnabled: false,
    isVisible: true,
    includedTypes: [...SupportedFiltersByContext.search] as FacetType[],
    'onUpdate:modelValue': fn(),
    onOnHide: fn()
  },
  parameters: {
    docs: { story: { inline: false, height: '520px' } },
    msw: { handlers: facetHandlers }
  },
  render: args => ({
    components: { Explorer },
    setup() {
      ;(window as any).impressoDocumentsDateSpan = { firstDate: '1738-01-01' }
      return { args }
    },
    // The window loads its options when it opens.
    data: () => ({ isVisible: false }),
    mounted() {
      this.isVisible = args.isVisible
    },
    template: '<Explorer v-bind="args" :is-visible="isVisible" />'
  })
} satisfies Meta<typeof Explorer>

export default meta
type Story = StoryObj<typeof meta>

const chooseType = (name: string) => screen.findByRole('button', { name })

/** The date chart shows all years, and each filter type has one button. */
export const Default: Story = {
  play: async () => {
    await waitFor(() => expect(screen.getByText('200')).toBeVisible())
    for (const name of ['year', 'media source', 'item type', 'facsimile availability']) {
      await expect(screen.getAllByRole('button', { name })).toHaveLength(1)
    }
  }
}

/** Months have names. */
export const Months: Story = {
  play: async ({ args, userEvent }) => {
    await userEvent.click(await chooseType('month'))
    await userEvent.click(await screen.findByRole('checkbox', { name: /March/ }))
    await userEvent.click(await screen.findByRole('button', { name: /add selected option/i }))
    await expect(args['onUpdate:modelValue']).toHaveBeenCalledWith([
      args.modelValue[0],
      expect.objectContaining({ type: 'month', q: ['3'] })
    ])
    await expect(args.onOnHide).toHaveBeenCalled()
  }
}

export const FacsimileAvailability: Story = {
  play: async ({ args, userEvent }) => {
    await userEvent.click(await chooseType('facsimile availability'))
    await userEvent.click(await screen.findByRole('checkbox', { name: /Public Domain/ }))
    await userEvent.click(await screen.findByRole('button', { name: /add selected option/i }))
    await expect(args['onUpdate:modelValue']).toHaveBeenCalledWith([
      args.modelValue[0],
      expect.objectContaining({ type: 'permissionGetImage', q: ['0'] })
    ])
  }
}

/** OCR quality and transcript length use the sliders of the Search sidebar. */
export const OcrQuality: Story = {
  play: async ({ args, userEvent }) => {
    await userEvent.click(await chooseType('OCR quality'))
    const [lower] = await screen.findAllByRole('slider')
    const { left, top, width } = lower.parentElement!.getBoundingClientRect()
    await fireEvent.click(lower.closest('.vue-slider')!, {
      clientX: left + width / 4,
      clientY: top
    })
    await userEvent.click(await screen.findByRole('button', { name: /apply/i }))
    await expect(args['onUpdate:modelValue']).toHaveBeenCalledWith([
      args.modelValue[0],
      expect.objectContaining({ type: 'ocrQuality' })
    ])
    await expect(args.onOnHide).toHaveBeenCalled()
  }
}

export const TranscriptLength: Story = {
  play: async ({ userEvent }) => {
    await userEvent.click(await chooseType('transcript length'))
    await waitFor(() => expect(screen.getByText(/number of tokens/)).toBeVisible())
    // The last bar starts at 951, but the range ends at 1000.
    const [lower, upper] = await screen.findAllByRole('slider')
    await expect(lower.style.left).toBe('0%')
    await expect(upper.style.left).toBe('100%')
  }
}

export const NoOptions: Story = {
  play: async ({ userEvent }) => {
    await userEvent.click(await chooseType('news agency'))
    await screen.findByText(/no available options/)
  }
}

/** Another type is chosen while the first one still loads: its late answer is ignored. */
export const TypeChangedWhileLoading: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/search-facets/search/type', async () => {
          await delay(600)
          return HttpResponse.json({
            type: 'type',
            numBuckets: 1,
            buckets: [{ value: 'ar', count: 42838 }]
          })
        }),
        ...facetHandlers
      ]
    }
  },
  play: async ({ userEvent }) => {
    await userEvent.click(await chooseType('item type'))
    await userEvent.click(await chooseType('month'))
    await screen.findByRole('checkbox', { name: /March/ })
    await new Promise(resolve => setTimeout(resolve, 900))
    const list = within(screen.getByTestId('facet-explorer-list'))
    await expect(list.getAllByRole('checkbox')).toHaveLength(3)
    await expect(list.queryByText(/article/)).toBeNull()
  }
}

export const ComparisonTitle: Story = {
  args: { title: 'Add a filter to B', initialType: 'month' },
  play: async () => {
    await waitFor(() => expect(screen.getByText('Add a filter to B')).toBeVisible())
  }
}
