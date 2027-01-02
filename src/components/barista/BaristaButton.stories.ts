import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, fn, waitFor } from 'storybook/test'
import { ref } from 'vue'
import BaristaButton from './BaristaButton.vue'
import { getBaristaFiltersItemsHandler } from '.storybook/mswHandlers'
import {
  MockBaristaSearchFilters,
  MockBaristaSuggestedFilters
} from '.storybook/mockData/baristaFilters'
import { useBaristaStore } from '@/stores/barista'
import type { BaristaMessageItem } from '@/services/types/barista'

/**
 * BaristaButton is a floating button that opens a BaristaChat popup when clicked.
 * It is designed to be placed anywhere on the page and remains visible on top of other content.
 */
const meta = {
  title: 'Barista/BaristaButton',
  component: BaristaButton,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'A floating button that opens the BaristaChat interface in a popup.'
      }
    }
  },
  argTypes: {}
} satisfies Meta<typeof BaristaButton>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Default implementation of the BaristaButton.
 * This component is designed to be placed anywhere in any page.
 */
export const Default: Story = {
  args: {}
}

/**
 * With filters from the current search, shared with Barista.
 */
export const WithSearchFilters: Story = {
  args: {
    filters: MockBaristaSuggestedFilters
  },
  parameters: {
    msw: {
      handlers: { getFiltersItems: [getBaristaFiltersItemsHandler] }
    }
  }
}

/**
 * Barista answered with filters that differ from the current search:
 * the filters panel tells what applying them changes.
 */
export const WithBaristaSuggestion: Story = {
  args: {
    filters: MockBaristaSearchFilters
  },
  parameters: {
    msw: {
      handlers: { getFiltersItems: [getBaristaFiltersItemsHandler] }
    }
  },
  render: args => ({
    components: { BaristaButton },
    setup() {
      const baristaStore = useBaristaStore()
      baristaStore.createNewSession()
      const streamMessage = (message: Record<string, unknown>) =>
        baristaStore.parseBaristaStream({
          type: 'chunk',
          data: [{ ...message, sessionId: baristaStore.sessionId } as BaristaMessageItem]
        })
      const seedConversation = () => {
        if (baristaStore.messages.length) return
        setTimeout(() => {
          streamMessage({
            type: 'human',
            content: 'Find articles about Robert Schumann in Luxembourg newspapers'
          })
        }, 600)
        setTimeout(() => {
          streamMessage({
            type: 'ai',
            content:
              'I kept your newspaper filter and added **Robert Schumann** as a person and as a keyword.',
            structuredResponse: { searchQuery: { filters: MockBaristaSuggestedFilters } }
          })
          baristaStore.parseBaristaStream({ type: 'done', data: [] })
        }, 1200)
      }
      return { args, seedConversation }
    },
    template: `<BaristaButton v-bind="args" @click="seedConversation" />`
  })
}

/**
 * Opens Barista directly in the compact, draggable window.
 */
export const CompactWindow: Story = {
  args: {
    initialMode: 'compact'
  }
}

const PromptFromSearch = 'Articles about Robert Schumann'
const onRequest = fn()
const sendPrompt = http.post('/api/barista-proxy', async ({ request }) => {
  onRequest(await request.json())
  return HttpResponse.json({})
})

/**
 * A prompt from the search field is sent as soon as Barista opens, once,
 * with the filters of the search. Opening the full view does not send it again.
 */
export const PromptFromSearchField: Story = {
  args: { filters: MockBaristaSearchFilters },
  parameters: {
    msw: {
      handlers: {
        getFiltersItems: [getBaristaFiltersItemsHandler],
        sendBaristaMessage: [sendPrompt]
      }
    }
  },
  render: args => ({
    components: { BaristaButton },
    setup() {
      onRequest.mockClear()
      const baristaStore = useBaristaStore()
      baristaStore.createNewSession()
      baristaStore.isWorking = false
      const button = ref<InstanceType<typeof BaristaButton> | null>(null)
      const askBarista = () => button.value?.openChat(PromptFromSearch)
      return { args, button, askBarista }
    },
    template: `
      <button type="button" @click="askBarista">Ask Barista from the search field</button>
      <BaristaButton ref="button" v-bind="args" />
    `
  }),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const page = canvasElement.ownerDocument.body
    await userEvent.click(canvas.getByRole('button', { name: /from the search field/ }))
    await waitFor(() => expect(onRequest).toHaveBeenCalledTimes(1))
    await expect(onRequest.mock.lastCall![0]).toMatchObject({
      message: PromptFromSearch,
      searchQuery: { filters: [{ type: 'newspaper', q: 'luxwort' }] },
      prohibitedFilterTypes: ['topic']
    })
    await waitFor(() =>
      expect(page.querySelector('.BaristaChatMessage__content.user')).toHaveTextContent(
        PromptFromSearch
      )
    )
    await expect(page.querySelector('textarea')).toHaveValue('')

    await userEvent.click(page.querySelector('[aria-label="Open full view"]')!)
    await waitFor(() => expect(page.querySelector('.BaristaModal')).toBeVisible())
    await expect(page.querySelectorAll('.BaristaChatMessage__content.user')).toHaveLength(1)
    await expect(onRequest).toHaveBeenCalledTimes(1)
  }
}
