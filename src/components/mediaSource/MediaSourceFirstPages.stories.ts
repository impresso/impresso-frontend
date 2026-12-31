import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { delay, http, HttpResponse } from 'msw'
import { expect, waitFor } from 'storybook/test'
import { vueRouter } from 'storybook-vue3-router'
import { MockMediaSources } from '.storybook/mockData/mediaSources'
import MediaSourceFirstPages from './MediaSourceFirstPages.vue'

const issueIds = ['1868-05-16', '1868-05-23', '1868-05-30', '1868-06-06'].map(
  date => `waeschfra-${date}-a`
)

const pages = issueIds.map(issueId => ({
  id: `${issueId}-p0001`,
  num: 1,
  issueId,
  iiif: `/mock-iiif/${issueId}/info.json`
}))

const pagesResponse = (data: typeof pages) =>
  http.get('/api/pages', () =>
    HttpResponse.json({ data, pagination: { total: data.length, limit: 12, offset: 0 } })
  )

const iiifHandlers = [
  http.get('/mock-iiif/:id/info.json', () =>
    HttpResponse.json({ width: 2200, height: 3000, profile: 'level2' })
  ),
  http.get('/mock-iiif/:id/full/:size/0/default.jpg', ({ params }) =>
    HttpResponse.text(
      `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="300"><rect width="100%" height="100%" fill="#e8e2d0"/><text x="16" y="32" font-size="12">${params.id}</text></svg>`,
      { headers: { 'Content-Type': 'image/svg+xml' } }
    )
  )
]

const meta = {
  component: MediaSourceFirstPages,
  tags: ['autodocs'],
  args: { item: MockMediaSources[0] },
  decorators: [
    vueRouter([
      { path: '/', component: { template: '<div />' } },
      { path: '/issue/:issue_id/view', name: 'issue-viewer', component: { template: '<div />' } }
    ])
  ],
  parameters: { msw: { handlers: [pagesResponse(pages), ...iiifHandlers] } }
} satisfies Meta<typeof MediaSourceFirstPages>

export default meta
type Story = StoryObj<typeof meta>

const findLoadedImages = (canvasElement: HTMLElement) =>
  waitFor(
    () => {
      const images = [...canvasElement.querySelectorAll('img')]
      expect(images).toHaveLength(pages.length)
      images.forEach(image => expect(image.naturalWidth).toBe(220))
      return images
    },
    { timeout: 5000 }
  )

/** What the user hits with a click in the middle of the image. */
const elementAtCenter = (image: HTMLElement) => {
  image.scrollIntoView({ block: 'center' })
  const { left, top, width, height } = image.getBoundingClientRect()
  return document.elementFromPoint(left + width / 2, top + height / 2)
}

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    const images = await findLoadedImages(canvasElement)
    const links = canvas.getAllByRole('link', { name: /1868/ })
    await expect(links).toHaveLength(pages.length)
    for (const [i, link] of links.entries()) {
      await expect(link.getAttribute('href')).toContain(`/issue/${issueIds[i]}/view?p=1`)
      await expect(elementAtCenter(images[i])).toBe(link)
    }
  }
}

/** The cards are narrower than the images, which shrink instead of covering the next card. */
export const NarrowCards: Story = {
  decorators: [() => ({ template: '<div style="width: 480px"><story /></div>' })],
  play: async ({ canvasElement }) => {
    const images = await findLoadedImages(canvasElement)
    for (const image of images) {
      const card = image.closest('.FirstPageCard')!.getBoundingClientRect()
      const { left, right, width, height } = image.getBoundingClientRect()
      await expect(left).toBeGreaterThanOrEqual(card.left)
      await expect(right).toBeLessThanOrEqual(card.right)
      await expect(height / width).toBeCloseTo(300 / 220, 1)
    }
  }
}

export const Empty: Story = {
  parameters: { msw: { handlers: [pagesResponse([])] } },
  play: async ({ canvas }) => {
    await canvas.findByText('no pages')
    await expect(canvas.queryByRole('link')).not.toBeInTheDocument()
  }
}

export const Loading: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/pages', async () => {
          await delay('infinite')
        })
      ]
    }
  }
}
