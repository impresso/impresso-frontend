import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, waitFor } from 'storybook/test'
import { http, HttpResponse } from 'msw'
import { getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import ClusterItem from '../lists/ClusterItem.vue'
import TextReusePassageItem from '../lists/TextReusePassageItem.vue'
import CompareTextReusePassageModal from '@/components/CompareTextReusePassageModal.vue'
import TextReusePassageMonitor from '@/components/TextReusePassageMonitor.vue'
import ClusterPassagesLink from './ClusterPassagesLink.vue'
import TextReuseCluster from '@/models/TextReuseCluster'

const id = 'tr-all-v1-24-c94489550979'
const passages = ['1919-02-04', '1919-02-03'].map((date, i) => ({
  id: 'p' + i,
  title: i ? 'Evening edition' : 'Morning edition',
  date,
  content: i ? 'The train arrived at midday.' : 'The train arrived at noon.',
  size: 6,
  pageNumbers: [1],
  article: { id: 'GDL-' + date + '-a-i0001' },
  issue: { id: 'GDL-' + date + '-a' },
  newspaper: { id: 'GDL', name: 'Gazette de Lausanne' },
  textReuseCluster: { id, clusterSize: 2, timeDifferenceDay: 1, lexicalOverlap: 85 }
}))
const passage = passages[0]
const cluster = TextReuseCluster.fromTextReusePassage(passage)
const meta = {
  component: ClusterPassagesLink,
  subcomponents: {
    ClusterItem,
    TextReusePassageItem,
    CompareTextReusePassageModal,
    TextReusePassageMonitor
  },
  args: { clusterId: id },
  decorators: [
    () => ({
      setup() {
        const app = getCurrentInstance()!.appContext.app
        const component = { template: '<div />' }
        if (!app.config.globalProperties.$router)
          app.use(
            createRouter({
              history: createMemoryHistory(),
              routes: [
                { path: '/', component },
                { path: '/issue/:issue_id', name: 'issue-viewer', component },
                { path: '/newspaper/:newspaper_id', name: 'newspaper', component },
                { path: '/media-source/:media_source_id', name: 'mediaSourceMetadata', component },
                { path: '/text-reuse/passages', name: 'textReusePassages', component }
              ]
            })
          )
      },
      template: '<story />'
    })
  ],
  parameters: {
    docs: { story: { inline: false } },
    msw: {
      handlers: [
        http.get(import.meta.env.VITE_FAQ_JSON_URL, () =>
          HttpResponse.json({ en: { groups: [] } })
        ),
        http.get('/api/text-reuse-clusters/:id', () =>
          HttpResponse.json({
            cluster: {
              ...passage.textReuseCluster,
              timeCoverage: { from: passages[1].date, to: passage.date }
            }
          })
        ),
        http.get('/api/text-reuse-passages', ({ request }) => {
          const params = new URL(request.url).searchParams
          const offset = Number(params.get('offset'))
          const items = params.get('order_by') === 'date' ? [...passages].reverse() : passages
          return HttpResponse.json({
            total: items.length,
            data: items.slice(offset, offset + Number(params.get('limit')))
          })
        })
      ]
    }
  }
} satisfies Meta<typeof ClusterPassagesLink>
export default meta
type Story = StoryObj<typeof meta>
export const PassageResult: Story = {
  render: () => ({
    components: { TextReusePassageItem },
    setup: () => ({ passage }),
    template: '<TextReusePassageItem :item="passage" />'
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: /Show all passages/ })).toHaveAttribute(
      'href',
      expect.stringContaining('/text-reuse/passages?')
    )
  }
}
export const ClusterResult: Story = {
  render: () => ({
    components: { ClusterItem },
    setup: () => ({ cluster }),
    template: '<ClusterItem :item="cluster" />'
  })
}
export const Comparison: Story = {
  ...ClusterResult,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Compare passages in cluster/i }))
    await waitFor(() => expect(canvas.getByText(id)).toBeVisible())
    await expect(await canvas.findByRole('link', { name: /View all 2 passages/ })).toHaveAttribute(
      'href',
      expect.stringContaining('/text-reuse/passages?')
    )
  }
}
