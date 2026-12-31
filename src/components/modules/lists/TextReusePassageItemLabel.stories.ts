import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect } from 'storybook/test'
import { vueRouter } from 'storybook-vue3-router'
import { getMediaSourceHandler } from '.storybook/mswHandlers'
import TextReusePassage from '@/models/TextReusePassage'
import { Routes } from '@/router/routes'
import TextReusePassageItemLabel from './TextReusePassageItemLabel.vue'

const passage = new TextReusePassage({
  id: 'c42949992254-NZZ-1953-02-12-a-i0012@0:420',
  title: 'Bundesbeschluss über die Durchführung einer beschränkten Preiskontrolle',
  article: { id: 'NZZ-1953-02-12-a-i0012' },
  issue: { id: 'NZZ-1953-02-12-a' },
  newspaper: { id: 'NZZ', name: 'Neue Zürcher Zeitung' },
  date: new Date('1953-02-12'),
  pageNumbers: [2]
})

const meta: Meta<typeof TextReusePassageItemLabel> = {
  component: TextReusePassageItemLabel,
  tags: ['autodocs'],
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
  args: { item: passage },
  play: async ({ canvas }) => {
    const link = canvas.getByRole('link', { name: 'Neue Zürcher Zeitung' })
    await expect(link.getAttribute('href')).toContain('/media-source/NZZ')
    const title = canvas.getByRole('link', { name: /Bundesbeschluss/ })
    await expect(title.getAttribute('href')).toContain(
      '/issue/NZZ-1953-02-12-a/viewer?contentItemId=i0012&p=2'
    )
  }
}

/** The passage has no newspaper name: it is loaded from the media sources service. */
export const NameFromMediaSource: Story = {
  args: { item: { ...passage, newspaper: { id: 'waeschfra' } } },
  parameters: { msw: { handlers: [getMediaSourceHandler] } },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole('link', { name: "D'Wäschfra" }, { timeout: 3000 })
    ).toBeVisible()
  }
}

/** The media source cannot be loaded: its id is shown instead. */
export const UnknownMediaSource: Story = {
  args: { item: { ...passage, newspaper: { id: 'NZZ' } } },
  parameters: {
    msw: {
      handlers: [http.get('/api/media-sources/:id', () => new HttpResponse(null, { status: 404 }))]
    }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'NZZ' })).toBeVisible()
  }
}

/** The page is not known: it is left out of the label and of the link. */
export const UnknownPage: Story = {
  args: { item: { ...passage, pageNumbers: [] } },
  play: async ({ canvas, canvasElement }) => {
    const title = canvas.getByRole('link', { name: /Bundesbeschluss/ })
    await expect(title.getAttribute('href')).not.toContain('p=')
    await expect(canvasElement).not.toHaveTextContent('no pages')
  }
}

/** Passage comparison shows the label on a dark background. */
export const OnDarkBackground: Story = {
  args: { item: passage },
  render: args => ({
    components: { TextReusePassageItemLabel },
    setup: () => ({ args }),
    template: '<div class="bg-dark p-3"><TextReusePassageItemLabel v-bind="args" /></div>'
  })
}
