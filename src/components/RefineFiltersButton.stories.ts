import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { http, HttpResponse } from 'msw'
import { expect, fn, screen, waitFor } from 'storybook/test'
import Autocomplete from '@/components/Autocomplete.vue'
import RefineFiltersButton from '@/components/RefineFiltersButton.vue'

const names = ['Daily Express', "L'Express", 'Gazette de Lausanne', 'Le Petit Journal']
const mediaSources = names.map(name => ({ id: name, uid: name, name, type: 'newspaper' }))
const topics = ['railway express train', 'theatre'].map(label => ({
  id: label,
  uid: label,
  label,
  language: 'en'
}))

const find = (rows: Record<string, unknown>[], term: string | null) => {
  const data = rows.filter(row =>
    String(row.name ?? row.label)
      .toLowerCase()
      .includes((term ?? '').toLowerCase())
  )
  return HttpResponse.json({ data, pagination: { total: data.length, offset: 0, limit: 20 } })
}

const meta = {
  component: RefineFiltersButton,
  tags: ['autodocs'],
  args: { filters: [], onFiltersChanged: fn() },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/search-facets/search/:type', ({ params }) =>
          HttpResponse.json({ type: params.type, numBuckets: 0, buckets: [] })
        ),
        http.get('/api/media-sources', ({ request }) =>
          find(mediaSources, new URL(request.url).searchParams.get('term'))
        ),
        http.get('/api/topics', ({ request }) =>
          find(topics, new URL(request.url).searchParams.get('q'))
        ),
        http.get('/api/suggestions', () =>
          HttpResponse.json({
            data: [
              { type: 'newspaper', h: "L'Express", item: mediaSources[1] },
              { type: 'topic', h: 'railway express train', item: topics[0] }
            ]
          })
        )
      ]
    }
  }
} satisfies Meta<typeof RefineFiltersButton>

export default meta
type Story = StoryObj<typeof meta>

/** The button opens the filter window with all options. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByTestId('add-filter-button'))
    await waitFor(() =>
      expect(screen.getAllByTestId('facet-explorer-list-item-checkbox')).toHaveLength(4)
    )
    await expect(screen.getByTestId('search-field')).toHaveValue('')
  }
}

/** The "More ..." rows of the search box open the same window with the typed text. */
export const OpenedFromSuggestions: Story = {
  render: args => ({
    components: { Autocomplete, RefineFiltersButton },
    setup: () => ({ args, button: ref<InstanceType<typeof RefineFiltersButton> | null>(null) }),
    template: `
      <div style="max-width: 400px; min-height: 320px">
        <Autocomplete @open-explorer="button.openExplorer($event)">
          <template #extra-actions><RefineFiltersButton ref="button" v-bind="args" /></template>
        </Autocomplete>
      </div>
    `
  }),
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByTestId('autocomplete-input')
    const field = () => screen.getByTestId('search-field')
    const options = () => screen.queryAllByTestId('facet-explorer-list-item-checkbox')

    await userEvent.type(input, 'railway')
    await userEvent.click(await canvas.findByTitle('More Topics ...'))
    await waitFor(() => expect(options()).toHaveLength(1))
    await expect(field()).toHaveValue('railway')
    await userEvent.click(screen.getAllByRole('button', { name: /close/i }).at(-1)!)

    // The window is reused: the second search must not keep the first text or type.
    await userEvent.type(input, 'express')
    await userEvent.click(await canvas.findByTitle('More media sources ...'))
    await waitFor(() => expect(options()).toHaveLength(2))
    await expect(field()).toHaveValue('express')
  }
}

export const EmptyComparison: Story = {
  args: { comparisonSide: 'B', filters: [{ type: 'hasTextContents', q: 'true' }] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Add filter/i }))
    await waitFor(() => expect(screen.getByText('Add a filter to B')).toBeVisible())
    await expect(screen.getByRole('radio', { name: /Current results/ })).toBeDisabled()
    await expect(screen.getByRole('radio', { name: /Entire corpus/ })).toBeChecked()
  }
}

export const Comparison: Story = {
  args: {
    comparisonSide: 'A',
    resultTypes: ['mediaSource', 'language'],
    filters: [{ type: 'string', q: 'railway' }]
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Add filter/i }))
    const current = await screen.findByRole('radio', { name: /Current results/ })
    const all = screen.getByRole('radio', { name: /Entire corpus/ })
    await expect(current).toBeChecked()
    await userEvent.click(screen.getByRole('button', { name: /language/i }))
    await userEvent.click(all)
    await expect(screen.queryByRole('button', { name: /language/i })).toBeNull()
    await userEvent.type(screen.getByTestId('search-field'), 'express')
    await userEvent.click(current)
    await expect(screen.queryByTestId('search-field')).toBeNull()
    await userEvent.click(all)
    await expect(screen.getByTestId('search-field')).toHaveValue('express')
    await userEvent.click(await screen.findByRole('checkbox', { name: /Daily Express/ }))
    await userEvent.click(await screen.findByRole('button', { name: /add selected option/i }))
    await expect(args.onFiltersChanged).toHaveBeenCalledWith([
      ...args.filters!,
      expect.objectContaining({ type: 'mediaSource' })
    ])
  }
}

export const ComparisonFromSuggestions: Story = {
  ...OpenedFromSuggestions,
  args: Comparison.args
}
