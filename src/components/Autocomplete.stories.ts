import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'
import { http, HttpResponse } from 'msw'
import { expect, fn, screen } from 'storybook/test'
import { installHelpRouter, textAnalysisHelp } from '.storybook/mockData/textAnalysisHelp'
import Autocomplete from '@/components/Autocomplete.vue'
import type { AutocompleteProps } from '@/components/Autocomplete.vue'
import { useAutocompleteStore } from '@/stores/autocomplete'
import type { Filter } from '@/models'
import User from '@/models/User'
import { useUserStore } from '@/stores/user'
import { MockAutocompleteSuggestions } from '.storybook/mockData/suggestions'

type StoryArgs = AutocompleteProps & {
  onSubmit: (filter: Filter | Filter[]) => void
  onSubmitEmpty: () => void
  onInputFocus: (focused: boolean) => void
}

const findSuggestionsHandler = http.get('/api/suggestions', async ({ request }) => {
  const url = new URL(request.url)
  const q = (url.searchParams.get('q') || '').trim().toLowerCase()
  const limit = Number.parseInt(url.searchParams.get('limit') || '9', 10)

  await new Promise(resolve => setTimeout(resolve, 300))

  const filteredSuggestions = q.length
    ? MockAutocompleteSuggestions.filter(suggestion => {
        const searchableValues = [
          suggestion.h,
          suggestion.item.name,
          suggestion.item.label,
          suggestion.item.id,
          suggestion.q
        ]

        return searchableValues.some(value =>
          String(value || '')
            .toLowerCase()
            .includes(q)
        )
      }).slice(0, Number.isNaN(limit) ? 9 : limit)
    : []

  return HttpResponse.json({
    data: filteredSuggestions,
    pagination: {
      total: filteredSuggestions.length,
      offset: 0,
      limit: Number.isNaN(limit) ? 9 : limit
    }
  })
})

const meta: Meta<typeof Autocomplete> = {
  title: 'Components/Autocomplete',
  component: Autocomplete,
  tags: ['autodocs'],
  render: (args, { parameters }) => {
    return {
      components: {
        Autocomplete
      },
      setup() {
        installHelpRouter()
        const autocompleteStore = useAutocompleteStore()
        const userStore = useUserStore()

        // Keep story behavior deterministic across refreshes and story switches.
        autocompleteStore.$patch({
          queries: ['Swiss federal council', 'general strike 1918', 'winter tourism']
        })
        userStore.setUserData(parameters.signedIn ? new User({ uid: 'story-user' }) : false)

        const submittedPayload = ref<unknown | null>(null)

        const handleSubmit = (payload: Filter | Filter[]) => {
          submittedPayload.value = payload
          args.onSubmit(payload)
        }

        const submittedPayloadText = computed(() => {
          if (!submittedPayload.value) {
            return ''
          }
          return JSON.stringify(submittedPayload.value, null, 2)
        })

        return {
          args,
          signedIn: parameters.signedIn,
          submittedPayloadText,
          handleSubmit
        }
      },
      template: `
        <div class="bg-light p-4" style="width: 100%; max-width: 900px; min-height: 280px;">
          <p v-if="!signedIn" class="small text-muted mb-2">
            Try searching for terms like <strong>Lausanne</strong> (newspaper),
            <strong>railway</strong> (topic), <strong>Geneva</strong> (location),
            <strong>Einstein</strong> (person), <strong>strike</strong> (mention),
            <strong>Swiss federal council</strong> (string), <strong>general strike 1918</strong>
            (string), or <strong>winter tourism</strong> (string).
          </p>
          <Autocomplete
            v-bind="args"
            @submit="handleSubmit"
            @submitEmpty="args.onSubmitEmpty"
            @input-focus="args.onInputFocus"
          />
          <pre
            v-if="submittedPayloadText"
            class="mt-3 mb-0 p-3 small border rounded bg-white"
            style="white-space: pre-wrap;"
          >{{ submittedPayloadText }}</pre>
        </div>
      `
    }
  },
  parameters: {
    msw: {
      handlers: [findSuggestionsHandler, textAnalysisHelp]
    }
  }
}

export default meta
type Story = StoryObj<typeof meta>

const defaultArgs: StoryArgs = {
  bodyClass: '',
  variant: 'primary',
  filters: [],
  onSubmit: fn(),
  onSubmitEmpty: fn(),
  onInputFocus: fn()
}

export const Default: Story = {
  args: {
    ...defaultArgs
  }
}

export const DarkBackground: Story = {
  args: {
    ...defaultArgs,
    bodyClass: 'bg-dark p-2 rounded'
  }
}

export const MentionHelp: Story = {
  args: defaultArgs,
  parameters: {
    msw: {
      handlers: [
        textAnalysisHelp,
        http.get('/api/suggestions', () =>
          HttpResponse.json({
            data: [
              {
                type: 'person',
                h: '<b>Marie Curie</b>',
                item: { id: 'Q7186', name: 'Marie Curie' }
              },
              {
                type: 'mention',
                h: '<b>Marie Curie</b>',
                item: { name: 'Marie Curie', type: 'person', frequence: '12' }
              }
            ]
          })
        )
      ]
    }
  },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByTestId('autocomplete-input')
    await userEvent.type(input, 'Marie Curie')
    await userEvent.click(await canvas.findByRole('button', { name: /about mentions/i }))
    const link = await screen.findByRole('link', { name: /more info/i })
    await expect(screen.getByRole('tooltip')).toHaveTextContent('A mention is an occurrence')
    await expect(link).toHaveAttribute(
      'href',
      '/faq#what-is-the-difference-between-a-mention-and-a-linked-entity'
    )
    await expect(input).toHaveValue('Marie Curie')
    await expect(canvas.getByText('Suggested Persons')).toBeVisible()
    await expect(args.onSubmit).not.toHaveBeenCalled()
  }
}

export const TypedOperators: Story = {
  args: defaultArgs,
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByTestId('autocomplete-input')
    await userEvent.type(input, '(vente OR vins) AND prix{Enter}')
    await expect(args.onSubmit).toHaveBeenCalledWith([
      expect.objectContaining({ type: 'string', op: 'AND', q: ['prix'] }),
      expect.objectContaining({ type: 'string', op: 'OR', q: ['vente', 'vins'] })
    ])
    await expect(input).toHaveValue('')
  }
}

/** Several words are searched as a phrase, so the search box explains how to find any of them. */
export const PhraseHint: Story = {
  args: defaultArgs,
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByTestId('autocomplete-input')
    await userEvent.type(input, 'vente')
    await expect(canvas.queryByTestId('phrase-hint')).not.toBeInTheDocument()
    await userEvent.type(input, ' vins')
    await expect(canvas.getByTestId('phrase-hint')).toHaveTextContent(
      'To find either word, type vente OR vins.'
    )
    await expect(args.onSubmit).not.toHaveBeenCalled()
  }
}

/** Longer phrases show the explanation without an example. */
export const PhraseHintLongPhrase: Story = {
  args: defaultArgs,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByTestId('autocomplete-input'), 'Swiss federal council')
    await expect(canvas.getByTestId('phrase-hint')).toHaveTextContent(
      /in capital letters between them\.$/
    )
  }
}

export const UnsupportedOperators: Story = {
  args: defaultArgs,
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByTestId('autocomplete-input')
    await userEvent.type(input, 'vente AND vins OR prix{Enter}')
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Use parentheses')
    await expect(input).toHaveValue('vente AND vins OR prix')
    await expect(args.onSubmit).not.toHaveBeenCalled()
  }
}

export const IncompleteOperators: Story = {
  args: defaultArgs,
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByTestId('autocomplete-input')
    await userEvent.type(input, 'vente OR{Enter}')
    await expect(await canvas.findByRole('alert')).toHaveTextContent('is missing')
    await userEvent.type(input, 'vente OR vins')
    await expect(canvas.queryByRole('alert')).not.toBeInTheDocument()
    await expect(args.onSubmit).not.toHaveBeenCalled()
  }
}

/** Used where keywords can only become one filter, such as captions in Search Images. */
export const SingleKeywordType: Story = {
  args: {
    ...defaultArgs,
    keywordTypes: ['title'],
    keywordLabel: 'Search in captions',
    allowedSuggestionTypes: ['newspaper'],
    withoutExplorer: true
  },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByTestId('autocomplete-input')
    await userEvent.type(input, 'Lausanne')
    await expect(await canvas.findByText('Search in captions')).toBeVisible()
    await expect(canvas.queryByText('Search in article contents')).not.toBeInTheDocument()
    await expect(canvas.queryByText(/^More /)).not.toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await expect(args.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'title', q: ['Lausanne'] })
    )
  }
}

export const CollectionSuggestions: Story = {
  args: defaultArgs,
  parameters: {
    signedIn: true,
    msw: {
      handlers: [
        textAnalysisHelp,
        http.get('/api/suggestions', () =>
          HttpResponse.json({
            data: [
              { type: 'person', h: 'Marie Curie', item: { id: 'Q7186', name: 'Marie Curie' } },
              {
                type: 'organisation',
                h: 'Pierre and Marie Curie University',
                item: { id: 'university', name: 'Pierre and Marie Curie University' }
              }
            ]
          })
        ),
        http.get('/api/collections', async ({ request }) => {
          const term = new URL(request.url).searchParams.get('term')?.toLowerCase() ?? ''
          const collections = [
            { id: 'a', title: 'Marie Curie in the press' },
            { id: 'b', title: 'Winter sports' },
            { id: 'c', title: 'Radioactivity', description: 'Marie Curie and radium' }
          ]
          await new Promise(resolve => setTimeout(resolve, 120))
          return HttpResponse.json({
            data: collections.filter(item =>
              [item.title, item.description].some(value => value?.toLowerCase().includes(term))
            )
          })
        })
      ]
    }
  },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByTestId('autocomplete-input')
    await userEvent.type(input, 'Marie Cur')
    await canvas.findByText('Radioactivity')
    await userEvent.type(input, 'ie')
    await expect(await canvas.findByText('Marie Curie in the press')).toBeVisible()
    await expect(canvas.getByText('Suggested Organisations')).toBeVisible()
    await expect(canvas.queryByText('Winter sports')).not.toBeInTheDocument()
    await userEvent.click(canvas.getByText('Radioactivity'))
    await expect(args.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'collection', q: ['c'] })
    )
  }
}

export const MonthSuggestions: Story = {
  args: defaultArgs,
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByTestId('autocomplete-input')
    await userEvent.type(input, 'jui')
    await expect(canvas.getByText('Month of publication (any year)')).toBeVisible()
    await expect(canvas.getByText('June')).toBeVisible()
    await userEvent.click(canvas.getByText('July'))
    await expect(args.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'month', q: ['7'] })
    )
    await userEvent.type(input, '3')
    await expect(canvas.getByText('March')).toBeVisible()
  }
}

const dateSuggestion = (q: string, daterange: string): Story => ({
  args: defaultArgs,
  parameters: {
    msw: {
      handlers: [
        textAnalysisHelp,
        http.get('/api/suggestions', ({ request }) => {
          const isComplete = new URL(request.url).searchParams.get('q') === q
          return HttpResponse.json({
            data: isComplete ? [{ type: 'daterange', context: 'include', text: q, daterange }] : []
          })
        })
      ]
    }
  }
})

export const DateSuggestion: Story = {
  ...dateSuggestion('March 1910', '1910-03-01T00:00:00Z TO 1910-03-31T23:59:59Z'),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByTestId('autocomplete-input'), 'March 1910')
    await expect(await canvas.findByText('Filter by date of publication')).toBeVisible()
    await userEvent.click(canvas.getByText('Mar 1, 1910 – Mar 31, 1910'))
    await expect(args.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'daterange',
        q: ['1910-03-01T00:00:00Z TO 1910-03-31T23:59:59Z']
      })
    )
  }
}

export const SingleDaySuggestion: Story = {
  ...dateSuggestion('5 March 1910', '1910-03-05T00:00:00Z TO 1910-03-05T23:59:59Z'),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByTestId('autocomplete-input'), '5 March 1910')
    await expect(await canvas.findByText('Mar 5, 1910')).toBeVisible()
  }
}
