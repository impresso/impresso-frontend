import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, fn, screen } from 'storybook/test'
import { getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import QueryHeaderPanel from './QueryHeaderPanel.vue'

const faq = [
  {
    id: 'what-is-the-intersection-in-inspect-and-compare',
    title: 'What does the intersection in Inspect &amp; Compare mean?',
    summary:
      'The intersection contains the content items that match both queries or belong to both collections. Two sets can share a newspaper, person or topic without sharing any documents.',
    description: ['Full answer']
  },
  {
    id: 'what-compare-and-inspect',
    title: 'What is Inspect &amp; Compare?',
    summary:
      'Inspect &amp; Compare lets you explore the characteristics of a search result or collection and compare it with another. You can investigate publication dates, media sources, languages, named entities, topics and other metadata.',
    description: ['Full answer']
  }
]

const meta = {
  component: QueryHeaderPanel,
  args: { comparable: { type: 'intersection' }, mode: 'inspect' },
  parameters: {
    msw: {
      handlers: [
        http.get(import.meta.env.VITE_FAQ_JSON_URL, () =>
          HttpResponse.json({ en: { groups: [{ title: 'Inspect & Compare', faq }] } })
        )
      ]
    }
  },
  render: args => ({
    components: { QueryHeaderPanel },
    setup() {
      const component = { template: '<div />' }
      getCurrentInstance()!.appContext.app.use(
        createRouter({
          history: createMemoryHistory(),
          routes: [
            { path: '/', component },
            { path: '/faq', name: 'faq', component },
            { path: '/search', name: 'search', component }
          ]
        })
      )
      return { args }
    },
    template:
      '<div class="bg-light mx-auto" style="max-width: 440px; height: 280px"><QueryHeaderPanel v-bind="args" /></div>'
  })
} satisfies Meta<typeof QueryHeaderPanel>

export default meta
type Story = StoryObj<typeof meta>

export const ResultsInCommon: Story = {
  args: { total: 42 },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText(/Three separate lists/)).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'About results in common' }))
    const link = await screen.findByRole('link', { name: /more info/i })
    await expect(screen.getByRole('tooltip')).toHaveTextContent('match both queries')
    await expect(link).toHaveAttribute(
      'href',
      '/faq#what-is-the-intersection-in-inspect-and-compare'
    )
  }
}

export const NoOverlap: Story = {
  args: { total: 0, mode: 'compare' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'About results in common' }))
    await screen.findByRole('link', { name: /more info/i })
    await expect(screen.getByRole('tooltip')).toHaveTextContent('match both queries')
  }
}

export const CompareView: Story = {
  args: { total: 42, mode: 'compare' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/One chart for each category/)).toBeVisible()
  }
}

export const Overview: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'About Inspect & Compare' }))
    const link = await screen.findByRole('link', { name: /more info/i })
    await expect(link).toHaveAttribute('href', '/faq#what-compare-and-inspect')
  }
}

/** The front page filter has a switch, as in Search. */
export const QueryPanel: Story = {
  args: {
    comparable: { type: 'query', query: { filters: [{ type: 'string', q: 'riese' }] } },
    left: true,
    total: 65431,
    'onComparable-changed': fn()
  },
  play: async ({ args, canvas, userEvent }) => {
    const toggle = canvas.getByRole('checkbox', { name: 'Frontpage' })
    await expect(toggle).not.toBeChecked()
    await userEvent.click(toggle)
    await expect(args['onComparable-changed']).toHaveBeenCalledWith(
      expect.objectContaining({
        query: {
          filters: [
            expect.objectContaining({ type: 'string' }),
            expect.objectContaining({ type: 'isFront' })
          ]
        }
      })
    )
  }
}

/** The filter is shown once, in its own pill. */
export const QueryPanelFrontpageOnly: Story = {
  args: {
    comparable: {
      type: 'query',
      query: { filters: [{ type: 'string', q: 'riese' }, { type: 'isFront' }] }
    },
    left: true,
    total: 1267
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox', { name: 'Frontpage' })).toBeChecked()
    await expect(canvas.getByTestId('remove-frontpage-filter-button')).toBeVisible()
    await expect(canvas.queryByTestId('search-pill-isFront')).toBeNull()
  }
}
