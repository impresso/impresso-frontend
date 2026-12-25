import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, waitFor } from 'storybook/test'
import { getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { MockContentItemPublicDomain } from '.storybook/mockData/contentItems'
import { Routes } from '@/router/routes'
import IssueViewer from './IssueViewer.vue'

const { id, issueId } = MockContentItemPublicDomain
const shortId = id.split('-').pop()

// Each page is a plain sheet with its number, so that the visible page can be recognised.
const pageImage = (num: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="#f4efe4"/><text x="300" y="440" font-size="120" font-family="serif" text-anchor="middle">p. ${num}</text></svg>`

const handlers = [
  http.get('/api/issues/:id', () =>
    HttpResponse.json({
      id: issueId,
      pages: [1, 2, 3, 4].map(num => ({
        uid: `${issueId}-p000${num}`,
        num,
        iiif: `https://iiif.example.org/${num}/info.json`
      }))
    })
  ),
  http.get('/api/content-items/:id', () => HttpResponse.json(MockContentItemPublicDomain)),
  http.get('/api/content-items', () =>
    HttpResponse.json({ data: [], pagination: { total: 0, limit: 500, offset: 0 } })
  ),
  http.get('https://iiif.example.org/:num/info.json', ({ params }) =>
    HttpResponse.json({
      '@context': 'http://iiif.io/api/image/2/context.json',
      '@id': `https://iiif.example.org/${params.num}`,
      protocol: 'http://iiif.io/api/image',
      width: 600,
      height: 800,
      profile: ['http://iiif.io/api/image/2/level2.json'],
      tiles: [{ width: 1024, scaleFactors: [1] }]
    })
  ),
  http.get(
    'https://iiif.example.org/:num/*',
    ({ params }) =>
      new HttpResponse(pageImage(String(params.num)), {
        headers: { 'Content-Type': 'image/svg+xml' }
      })
  )
]

let router: ReturnType<typeof createRouter>

const meta: Meta<typeof IssueViewer> = {
  component: IssueViewer,
  tags: ['autodocs'],
  parameters: { msw: { handlers } }
}

export default meta
type Story = StoryObj<typeof meta>

const renderAt =
  (query: string): Story['render'] =>
  () => ({
    components: { IssueViewer },
    setup() {
      router = createRouter({
        history: createMemoryHistory(),
        routes: [
          { path: '/', component: { template: '<div />' } },
          {
            path: `${Routes.issuePage.path}/${Routes.issuePage.children.viewer.path}`,
            component: IssueViewer
          },
          {
            name: Routes.contentItem.name,
            path: Routes.contentItem.path,
            component: { template: '<div />' }
          },
          { path: '/:rest(.*)*', component: { template: '<div />' } }
        ]
      })
      getCurrentInstance()!.appContext.app.use(router)
      void router.push(`/issue/${issueId}/viewer${query}`)
    },
    template: '<div style="height: 600px"><router-view /></div>'
  })

/** The link names a content item without its page: the viewer opens the page it starts on. */
export const PageOfContentItem: Story = {
  render: renderAt(`?contentItemId=${shortId}`),
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(MockContentItemPublicDomain.text!.title!, {}, { timeout: 5000 })
    ).toBeVisible()
    await waitFor(() => expect(router.currentRoute.value.query.p).toBe('4'))
  }
}

/** A page in the link is kept, also when the content item is on another page. */
export const PageOfLink: Story = {
  render: renderAt(`?contentItemId=${shortId}&p=2`),
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(MockContentItemPublicDomain.text!.title!, {}, { timeout: 5000 })
    ).toBeVisible()
    await expect(router.currentRoute.value.query.p).toBe('2')
  }
}
