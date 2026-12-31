import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { vueRouter } from 'storybook-vue3-router'
import { getMediaSourceHandler } from '.storybook/mswHandlers'
import TextReuseCluster from '@/models/TextReuseCluster'
import { Routes } from '@/router/routes'
import ClusterItem from './ClusterItem.vue'

const passage = {
  title: 'Bundesbeschluss über die Durchführung einer beschränkten Preiskontrolle',
  content: 'Die Bundesversammlung der Schweizerischen Eidgenossenschaft beschliesst: '.repeat(3),
  article: { id: 'waeschfra-1953-02-12-a-i0012' },
  date: '1953-02-12',
  pageNumbers: [4],
  textReuseCluster: { id: 'c1', clusterSize: 2, lexicalOverlap: 92.5, timeDifferenceDay: 1 }
}

const meta: Meta<typeof ClusterItem> = {
  component: ClusterItem,
  tags: ['autodocs'],
  parameters: { msw: { handlers: [getMediaSourceHandler] } },
  decorators: [
    vueRouter([
      { name: 'home', path: '/', component: { template: '<div />' } },
      {
        name: Routes.issuePage.children.viewer.name,
        path: `${Routes.issuePage.path}/${Routes.issuePage.children.viewer.path}`,
        component: { template: '<div />' }
      },
      {
        name: Routes.mediaSource.children.metadata.name,
        path: Routes.mediaSource.path,
        component: { template: '<div />' }
      }
    ])
  ]
}

export default meta
type Story = StoryObj<typeof meta>

/** The title opens the issue viewer on the page of the passage. */
export const Default: Story = {
  args: { item: TextReuseCluster.fromTextReusePassage(passage) },
  play: async ({ canvas }) => {
    const title = canvas.getByRole('link', { name: /Bundesbeschluss/ })
    await expect(title.getAttribute('href')).toContain('contentItemId=i0012&p=4')
    await expect(canvas.getByText(/p\.4/)).toBeVisible()
  }
}

/** A passage that continues on the next page: the title opens the first one. */
export const SeveralPages: Story = {
  args: { item: TextReuseCluster.fromTextReusePassage({ ...passage, pageNumbers: [4, 5] }) },
  play: async ({ canvas }) => {
    const title = canvas.getByRole('link', { name: /Bundesbeschluss/ })
    await expect(title.getAttribute('href')).toContain('contentItemId=i0012&p=4')
    await expect(canvas.getByText(/pp\.4,5/)).toBeVisible()
  }
}

/** The page is not known: it is left out, and the issue viewer finds the page of the article. */
export const UnknownPage: Story = {
  args: { item: TextReuseCluster.fromTextReusePassage({ ...passage, pageNumbers: [] }) },
  play: async ({ canvas, canvasElement }) => {
    const title = canvas.getByRole('link', { name: /Bundesbeschluss/ })
    await expect(title.getAttribute('href')).not.toContain('p=')
    await expect(canvasElement).not.toHaveTextContent('no pages')
  }
}
