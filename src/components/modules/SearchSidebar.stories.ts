import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, fn } from 'storybook/test'
import { computed, ref } from 'vue'
import { installHelpRouter, textAnalysisHelp } from '.storybook/mockData/textAnalysisHelp'
import Autocomplete from '@/components/Autocomplete.vue'
import type { SearchMode } from '@/components/SearchModeSwitch.vue'
import type { Filter } from '@/models'
import User from '@/models/User'
import { useUserStore } from '@/stores/user'
import SearchSidebar from './SearchSidebar.vue'

const similarItems = {
  type: 'embedding',
  label: 'GLCH-1850-10-16-a-i0010',
  q: ['gte-768:AAAAAA==']
} as Filter
const implicitFilter = { type: 'hasTextContents' } as Filter

const meta = {
  component: SearchSidebar,
  args: { width: '380px', withSectionLabels: true, onChanged: fn() },
  parameters: {
    msw: {
      handlers: [
        textAnalysisHelp,
        http.get('/api/suggestions', () => HttpResponse.json({ data: [] })),
        http.get('/api/collections', () => HttpResponse.json({ data: [] }))
      ]
    }
  },
  render: args => ({
    components: { Autocomplete, SearchSidebar },
    setup() {
      installHelpRouter()
      useUserStore().setUserData(new User({ uid: 'story-user' }))
      const filters = ref<Filter[]>(args.filters ?? [])
      const mode = ref<SearchMode>('keyword')
      const sidebarArgs = computed(() => ({ ...args, filters: filters.value }))
      const add = (filter: Filter | Filter[]) => {
        filters.value = filters.value.concat(filter)
      }
      const change = (newFilters: Filter[]) => {
        filters.value = newFilters
      }
      return { add, change, filters, mode, sidebarArgs }
    },
    template: `
      <div class="d-flex" style="height: 420px">
        <SearchSidebar v-bind="sidebarArgs" @changed="change">
          <template #tabs><span /></template>
          <template #header="{ focusHandler }">
            <Autocomplete
              class="mb-2"
              v-model:search-mode="mode"
              enable-mode-switch
              :filters="filters"
              @submit="add"
              @input-focus="focusHandler"
            />
          </template>
        </SearchSidebar>
      </div>`
  })
} satisfies Meta<typeof SearchSidebar>

export default meta
type Story = StoryObj<typeof meta>

/** After "Find Similar items": the switch is about the next input, not about the results. */
export const SimilarItems: Story = {
  args: { filters: [similarItems, implicitFilter] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: /keywords/i })).toBeChecked()
    const label = canvas.getByText('Add to your search')
    const current = canvas.getByText('Your current search')
    await expect(label).toBeVisible()
    const isBefore = (a: Element, b: Element) =>
      !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
    await expect(isBefore(label, canvas.getByTestId('autocomplete-input'))).toBe(true)
    await expect(isBefore(canvas.getByTestId('autocomplete-input'), current)).toBe(true)
    await expect(isBefore(current, canvas.getByTestId('search-pill-embedding'))).toBe(true)
  }
}

/** Without filters there is nothing to tell apart. The labels appear with the first keyword. */
export const FirstKeyword: Story = {
  args: { filters: [implicitFilter] },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.queryByText('Add to your search')).not.toBeInTheDocument()
    await expect(canvas.queryByText('Your current search')).not.toBeInTheDocument()
    const input = canvas.getByTestId('autocomplete-input')
    await userEvent.type(input, 'tulips{Enter}')
    await expect(await canvas.findByText('Your current search')).toBeVisible()
    await expect(canvas.getByText('Add to your search')).toBeVisible()
    // the field is moved down, not replaced
    await expect(canvas.getByTestId('autocomplete-input')).toBe(input)
  }
}

export const FrontpageOnly: Story = {
  args: { filters: [{ type: 'isFront' } as Filter, implicitFilter] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Your current search')).toBeVisible()
  }
}

/** Pages without a mode switch, such as Search Images, show no labels. */
export const WithoutLabels: Story = {
  args: { filters: [similarItems], withSectionLabels: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('search-pill-embedding')).toBeVisible()
    await expect(canvas.queryByText('Your current search')).not.toBeInTheDocument()
  }
}
