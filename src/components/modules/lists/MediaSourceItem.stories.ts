import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { vueRouter } from 'storybook-vue3-router'
import { expect, fn } from 'storybook/test'
import type { MediaSourceItemProps } from './MediaSourceItem.vue'
import MediaSourceItem from './MediaSourceItem.vue'
import { GDL, MockMediaSources } from '../../../../.storybook/mockData/mediaSources'
import { Routes } from '@/router/routes'

const baseArgs = {
  mediaSourceItem: {
    ...MockMediaSources[0],
    medium: 'print'
  },
  showTitle: true,
  showLink: true,
  showProvider: false,
  showType: true,
  showMedium: true
} satisfies MediaSourceItemProps & {
  showProvider?: boolean
  showType?: boolean
  showMedium?: boolean
}

const meta: Meta<typeof MediaSourceItem> = {
  title: 'Components/Modules/lists/MediaSourceItem',
  component: MediaSourceItem,
  tags: ['autodocs'],
  decorators: [
    vueRouter([
      {
        name: Routes.mediaSource.children.metadata.name,
        path: Routes.mediaSource.children.metadata.path,
        redirect: '/media-source/mock',
        beforeEnter: fn(() => false)
      }
    ])
  ],
  render: args => ({
    components: { MediaSourceItem },
    setup() {
      return { args }
    },
    template: '<MediaSourceItem v-bind="args" />'
  })
}

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: baseArgs
}

export const WithoutLink: Story = {
  args: {
    ...baseArgs,
    showLink: false
  }
}

export const WithTypeAndMedium: Story = {
  args: {
    ...baseArgs,
    showType: true,
    showMedium: true
  }
}

export const WithProvider: Story = {
  args: {
    ...baseArgs,
    showProvider: true
  }
}

export const ArticleSegmentationAvailable: Story = {
  args: { ...baseArgs, mediaSourceItem: GDL, showArticleSegmentation: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Article segmentation: Available')).toBeVisible()
  }
}

export const ArticleSegmentationNotAvailable: Story = {
  args: {
    ...baseArgs,
    mediaSourceItem: { ...GDL, properties: [{ id: 'olr', label: 'olr', value: 'n' }] },
    showArticleSegmentation: true
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Article segmentation: Not available')).toBeVisible()
  }
}

/** The metadata do not say whether the newspaper is segmented. */
export const ArticleSegmentationUnknown: Story = {
  args: { ...baseArgs, showArticleSegmentation: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Article segmentation: Unknown')).toBeVisible()
  }
}

/** Article segmentation does not apply to radio. */
export const Radio: Story = {
  args: {
    ...baseArgs,
    mediaSourceItem: {
      ...GDL,
      name: 'Radio-Genève',
      type: 'radio_broadcast',
      medium: 'audio',
      properties: [{ id: 'olr', label: 'olr', value: 'n' }]
    },
    showArticleSegmentation: true
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('radio broadcast')).toBeVisible()
    await expect(canvas.queryByText(/Article segmentation/)).toBeNull()
  }
}
