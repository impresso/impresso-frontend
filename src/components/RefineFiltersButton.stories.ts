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

const description = () => screen.getByTestId('options-description')

/** The button opens the filter window with all options. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByTestId('add-filter-button'))
    await waitFor(() =>
      expect(screen.getAllByTestId('facet-explorer-list-item-checkbox')).toHaveLength(4)
    )
    await expect(screen.getByTestId('search-field')).toHaveValue('')
    await expect(description()).toHaveTextContent(/^4 options available$/)
    await waitFor(() =>
      expect(screen.getByPlaceholderText('Search within 4 options')).toBeVisible()
    )
    // in the same order as in the search sidebar
    const types = /^(media sources?|persons?|locations?|news agenc(y|ies)|organisations?|topics?)$/i
    const buttons = screen.getAllByRole('button', { name: types })
    await expect(
      buttons.map(button => button.textContent!.trim().slice(0, 4).toLowerCase())
    ).toEqual(['medi', 'pers', 'loca', 'news', 'orga', 'topi'])
  }
}

/** The text above the list describes the listed options, not the text being typed. */
export const SearchedOptions: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByTestId('add-filter-button'))
    await waitFor(() => expect(description()).toHaveTextContent('4 options available'))
    await userEvent.type(screen.getByTestId('search-field'), 'express')
    await expect(description()).toHaveTextContent('4 options available')
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(description()).toHaveTextContent("2 options matching 'express'"))
  }
}

/** One option matches the typed text. */
export const OneMatch: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByTestId('add-filter-button'))
    await waitFor(() => expect(description()).toHaveTextContent('4 options available'))
    await userEvent.type(screen.getByTestId('search-field'), 'gazette{Enter}')
    await waitFor(() => expect(description()).toHaveTextContent("1 option matching 'gazette'"))
  }
}

/** No option matches the typed text. */
export const NoResults: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByTestId('add-filter-button'))
    await waitFor(() => expect(description()).toHaveTextContent('4 options available'))
    await userEvent.type(screen.getByTestId('search-field'), 'qqqxyz{Enter}')
    await waitFor(() => expect(description()).toHaveTextContent("No results for 'qqqxyz'"))
    await expect(screen.queryAllByTestId('facet-explorer-list-item-checkbox')).toHaveLength(0)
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
