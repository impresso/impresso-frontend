import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, waitFor } from 'storybook/test'
import { vueRouter } from 'storybook-vue3-router'
import TextReuseStatistics from './TextReuseStatistics.vue'

const newspapers = [
  { label: 'Journal de Genève', count: 6000, mean: 12, max: 90 },
  { label: 'La Liberté', count: 4000, mean: 30, max: 60 },
  { label: 'Le Matin', count: 2000, mean: 20, max: 75 },
  { label: 'Der Zugerbieter', count: 10, mean: 5, max: 9 }
]

/** Like the server: sorts first, then sends only the first newspapers. */
const statsHandler = http.get('/api/stats', ({ request }) => {
  const [statistic, direction] = new URL(request.url).searchParams.get('sort')!.split(' ')
  const key = statistic as 'count' | 'mean' | 'max'
  const items = [...newspapers]
    .sort((a, b) => (direction === 'desc' ? b[key] - a[key] : a[key] - b[key]))
    .slice(0, 3)
    .map(({ label, ...value }) => ({
      domain: { label, value: label },
      value: { min: 2, ...value }
    }))
  return HttpResponse.json({
    items,
    itemsDictionary: {},
    meta: { domain: 'newspaper', facetType: 'numeric' }
  })
})

/** The newspapers of the chart, from top to bottom. */
const shownNewspapers = (canvasElement: HTMLElement) =>
  [...canvasElement.querySelectorAll('svg .tick text')]
    .filter(({ textContent }) => newspapers.some(({ label }) => label === textContent))
    .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
    .map(({ textContent }) => textContent)

const meta = {
  component: TextReuseStatistics,
  parameters: { msw: { handlers: [statsHandler] } },
  decorators: [
    vueRouter([{ path: '/', name: 'home', component: { template: '<div />' } }], {
      initialRoute: '/?vis=trcsize_vs_newspaper'
    })
  ],
  render: args => ({
    components: { TextReuseStatistics },
    setup: () => ({ args }),
    template: '<div style="height: 500px"><TextReuseStatistics v-bind="args" /></div>'
  })
} satisfies Meta<typeof TextReuseStatistics>

export default meta
type Story = StoryObj<typeof meta>

/** The newspaper with the most passages is at the top, also when not all newspapers are sent. */
export const ByNewspaper: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(
      await canvas.findByRole('button', { name: 'Number of passages (most first)' })
    ).toBeVisible()
    await waitFor(() =>
      expect(shownNewspapers(canvasElement)).toEqual([
        'Journal de Genève',
        'La Liberté',
        'Le Matin'
      ])
    )
  }
}

/** The order menu changes which newspapers are shown, and which one is at the top. */
export const FewestFirst: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Number of passages (most first)' })
    )
    await userEvent.click(canvas.getByText('Number of passages (fewest first)'))
    await waitFor(() =>
      expect(shownNewspapers(canvasElement)).toEqual(['Der Zugerbieter', 'Le Matin', 'La Liberté'])
    )
  }
}
