import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, waitFor } from 'storybook/test'
import { getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import TextReuseCluster from '@/models/TextReuseCluster'
import Monitor from './TextReusePassageMonitor.vue'

const cluster = new TextReuseCluster({ id: 'c123', clusterSize: 2 })
const passages = ['1919-02-04', '1919-02-03'].map((date, index) => ({
  id: 'p' + index,
  date,
  textReuseCluster: cluster,
  title: index ? 'Evening edition' : 'Morning edition',
  content: index ? 'The train arrived at noon.' : 'The train arrived at midday.',
  newspaper: { id: 'GDL', name: 'Gazette de Lausanne' },
  article: { id: 'GDL-' + date + '-a-i0001' },
  issue: { id: 'GDL-' + date + '-a' },
  pageNumbers: [1]
}))

const mocks = (items = passages) => ({
  msw: {
    handlers: [
      http.get('/api/text-reuse-clusters/:id', () =>
        HttpResponse.json({
          cluster: {
            ...cluster,
            clusterSize: items.length,
            timeCoverage: { from: items.at(-1)?.date, to: items[0].date }
          }
        })
      ),
      http.get('/api/text-reuse-passages', ({ request }) => {
        const params = new URL(request.url).searchParams
        const offset = Number(params.get('offset'))
        const ordered = params.get('order_by') === 'date' ? [...items].reverse() : items
        return HttpResponse.json({
          total: items.length,
          data: ordered.slice(offset, offset + Number(params.get('limit')))
        })
      })
    ]
  }
})
const meta = {
  component: Monitor,
  args: { item: passages[0] },
  parameters: { ...mocks(), docs: { story: { inline: false } } },
  render: args => ({
    components: { Monitor },
    setup() {
      const component = { template: '<div />' }
      const app = getCurrentInstance()!.appContext.app
      if (!app.config.globalProperties.$router)
        app.use(
          createRouter({
            history: createMemoryHistory(),
            routes: [
              { path: '/', component },
              { path: '/issue/:issue_id', name: 'issue-viewer', component },
              { path: '/newspaper/:newspaper_id', name: 'newspaper', component },
              { path: '/media-source/:media_source_id', name: 'mediaSourceMetadata', component }
            ]
          })
        )
      return { args }
    },
    template: '<Monitor v-bind="args" class="bg-dark" style="height:400px"/>'
  })
} satisfies Meta<typeof Monitor>
export default meta
type Story = StoryObj<typeof meta>
export const FirstPassage: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByRole('link', { name: 'Evening edition' })).toBeVisible()
    await userEvent.click(canvas.getByRole('menuitemradio', { name: 'Go to page 1' }))
    await waitFor(() =>
      expect(canvas.getAllByRole('link', { name: 'Morning edition' })).toHaveLength(2)
    )
    await userEvent.click(canvas.getByRole('menuitemradio', { name: 'Go to page 2' }))
  }
}
export const LaterPassage: Story = { args: { item: passages[1] } }
export const OnlyPassage: Story = { parameters: mocks(passages.slice(0, 1)) }
