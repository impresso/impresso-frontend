import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, fn, screen, waitFor } from 'storybook/test'
import SemanticSearchButton from './SemanticSearchButton.vue'

const embedder = '/api/tools/embedder/text'

const meta = {
  component: SemanticSearchButton,
  tags: ['autodocs'],
  args: { onSearch: fn() },
  parameters: {
    msw: {
      handlers: [http.post(embedder, () => HttpResponse.json({ embedding: 'gte-768:AAAA' }))]
    }
  }
} satisfies Meta<typeof SemanticSearchButton>

export default meta
type Story = StoryObj<typeof meta>

/** The dialog closes when the search starts, so that the results are visible. */
export const Search: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByTestId('semantic-search-button'))
    await userEvent.type(await screen.findByTestId('semantic-search-input'), 'railway strikes')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() =>
      expect(args.onSearch).toHaveBeenCalledWith({
        text: 'railway strikes',
        embedding: 'gte-768:AAAA'
      })
    )
    await waitFor(() => expect(screen.queryByTestId('semantic-search-input')).toBeNull())
  }
}

/** The dialog stays open and shows what went wrong. */
export const RequestFails: Story = {
  parameters: {
    msw: {
      handlers: [
        http.post(embedder, () =>
          HttpResponse.json(
            { name: 'Unavailable', message: 'Service unavailable', code: 503 },
            { status: 503 }
          )
        )
      ]
    }
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByTestId('semantic-search-button'))
    await userEvent.type(await screen.findByTestId('semantic-search-input'), 'railway strikes')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveTextContent('Service unavailable'))
    await expect(args.onSearch).not.toHaveBeenCalled()
  }
}
