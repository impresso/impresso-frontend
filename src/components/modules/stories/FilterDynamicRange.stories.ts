import type { Meta, StoryObj } from '@storybook/vue3-vite'
import FilterDynamicRange, {
  type StatsDataProvider,
  type FacetSearchDataProvider
} from '@/components/modules/FilterDynamicRange.vue'
import type { Facet } from '@/models'
import { serializeFilters } from '@/logic/filters'
import { expect, fn } from 'storybook/test'
import { ref } from 'vue'

const statsProvider: StatsDataProvider = async (type: string, { query }) => {
  return Promise.resolve({
    statistics: {
      min: 0,
      max: 100
    },
    total: 100
  })
}

const generateFacetWithBuckets = (numBuckets: number, totalBuckets?: number): Facet => ({
  buckets: Array.from({ length: numBuckets }, (_, i) => ({
    value: String(i),
    count: Math.floor(Math.random() * 100),
    upper: i + 1,
    lower: i
  })),
  type: 'textReuseClusterSize',
  numBuckets: totalBuckets ?? numBuckets
})

const facetSearchProvider = (index: string): FacetSearchDataProvider => {
  return async (type: string, { query }) => {
    return generateFacetWithBuckets(100, 300)
  }
}

const noUpperLowerFacetSearchProvider = (index: string): FacetSearchDataProvider => {
  return async (type: string, { query }) => {
    const facet = generateFacetWithBuckets(100, 300)
    facet.buckets.forEach(bucket => {
      delete bucket['upper']
      delete bucket['lower']
    })
    return facet
  }
}

const meta = {
  title: 'Components/Modules/FilterDynamicRange',
  component: FilterDynamicRange,
  tags: ['autodocs'],
  argTypes: {},
  args: {
    statsProvider,
    facetSearchProvider,
    facetType: 'textReuseClusterSize',
    onClicked: fn(),
    onChanged: fn()
  }
} satisfies Meta<typeof FilterDynamicRange>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {}
}

export const NoUpperLower: Story = {
  args: {
    facetSearchProvider: noUpperLowerFacetSearchProvider
  }
}

export const Loading: Story = {
  args: {
    statsProvider: async (type, { query }) => {
      const result = await statsProvider(type, { query })
      await new Promise(resolve => setTimeout(resolve, 2000))
      return result
    }
  }
}

export const LexicalOverlapMaximum: Story = {
  args: {
    facetType: 'textReuseClusterLexicalOverlap',
    isPercentage: true,
    valueLabel: 'textReuseClusterLexicalOverlapValueLabel',
    valuePercentageLabel: 'textReuseClusterLexicalOverlapValuePercentageLabel',
    countLabel: 'numbers.passages',
    facetSearchProvider: (): FacetSearchDataProvider => async () => ({
      type: 'textReuseClusterLexicalOverlap',
      numBuckets: 51,
      buckets: Array.from({ length: 51 }, (_, i) => ({
        value: String(i * 2),
        count: i === 50 ? 2400 : 100 + i * 20
      }))
    })
  },
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    const maximum = await canvas.findByText(/max:/)
    await expect(maximum).toHaveTextContent(/\[100\]/)
    const lastBar = canvasElement.querySelector<SVGRectElement>('.hit-areas rect:last-child')!
    await userEvent.hover(lastBar)
    await expect(await canvas.findByText('100%')).toBeVisible()
    await userEvent.click(lastBar)
    await expect(args.onClicked).toHaveBeenCalledWith(expect.objectContaining({ q: [100, 100] }))
    await userEvent.unhover(lastBar)
  }
}

/** The filter is removed while its data is loading, and its slower response arrives last. */
export const FilterRemovedWhileLoading: Story = {
  args: {
    facetType: 'contentLength',
    facetFilters: [{ type: 'language', q: ['lb'] }],
    statsProvider: async (_type, { query }) => {
      const isFiltered = query.filters !== serializeFilters([])
      await new Promise(resolve => setTimeout(resolve, isFiltered ? 600 : 100))
      return { statistics: { min: 1, max: isFiltered ? 36544 : 298177 }, total: 100 }
    },
    facetSearchProvider:
      (): FacetSearchDataProvider =>
      async (_type, { query }) => ({
        type: 'contentLength',
        numBuckets: 50,
        buckets: Array.from({ length: 50 }, (_, i) => ({
          value: String(query.rangeStart + i * query.rangeGap),
          count: 5000 - i * 100
        }))
      })
  },
  render: args => ({
    components: { FilterDynamicRange },
    setup() {
      const facetFilters = ref(args.facetFilters)
      const removeFilter = () => {
        facetFilters.value = []
      }
      return { args, facetFilters, removeFilter }
    },
    template: `
      <button type="button" @click="removeFilter">Remove filter</button>
      <FilterDynamicRange v-bind="args" :facet-filters="facetFilters" />
    `
  }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Remove filter' }))
    await expect(await canvas.findByText('298,177', { selector: '.number' })).toBeVisible()
    await new Promise(resolve => setTimeout(resolve, 800))
    await expect(canvas.getByText('298,177', { selector: '.number' })).toBeVisible()
    await expect(canvas.queryByText('36,544', { selector: '.number' })).not.toBeInTheDocument()
  }
}
