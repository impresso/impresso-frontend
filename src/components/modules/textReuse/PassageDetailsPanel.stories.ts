import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect } from 'storybook/test'
import { vueRouter } from 'storybook-vue3-router'
import Newspaper from '@/models/Newspaper'
import { Routes } from '@/router/routes'
import PassageDetailsPanel from './PassageDetailsPanel.vue'

const meta: Meta<typeof PassageDetailsPanel> = {
  component: PassageDetailsPanel,
  tags: ['autodocs'],
  parameters: {
    msw: {
      // no facsimile: the stories are about the passage and its newspaper
      handlers: [
        http.get('https://iiif.example.org/*', () => new HttpResponse(null, { status: 404 }))
      ]
    }
  },
  args: {
    passage: {
      title: 'Bundesbeschluss über die Durchführung einer beschränkten Preiskontrolle',
      content: 'Die Mietpreiskontrolle ist schrittweise zu lockern.',
      articleId: 'NZZ-1953-02-12-a-i0012',
      date: '1953-02-12',
      pageNumbers: [2],
      pageRegions: []
    },
    iiifUrl: 'https://iiif.example.org/NZZ-1953-02-12-a-p0002/info.json'
  },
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

export const Default: Story = {
  args: { newspaper: new Newspaper({ id: 'NZZ', name: 'Neue Zürcher Zeitung' }) },
  play: async ({ canvas }) => {
    const link = canvas.getByRole('link', { name: 'Neue Zürcher Zeitung' })
    await expect(link.getAttribute('href')).toContain('/media-source/NZZ')
    const title = canvas.getByRole('link', { name: /Bundesbeschluss/ })
    await expect(title.getAttribute('href')).toContain(
      '/issue/NZZ-1953-02-12-a/viewer?contentItemId=i0012&p=2'
    )
  }
}

/** The API sent the newspaper without its name: the id is shown instead. */
export const WithoutNewspaperName: Story = {
  args: { newspaper: new Newspaper({ id: 'NZZ' }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'NZZ' })).toBeVisible()
  }
}
