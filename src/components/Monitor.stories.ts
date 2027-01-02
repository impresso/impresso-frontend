import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { vueRouter } from 'storybook-vue3-router'
import type { FilterType } from '@/models'
import { Routes } from '@/router/routes'
import pinia from '@/plugins/pinia'
import { useMonitorStore } from '@/stores/monitor'
import Monitor from './Monitor.vue'

/** Fills the store directly: `activate()` would also request the timeline. */
const showItem = (type: FilterType, item: { id: string; name: string }) => () => {
  const monitor = useMonitorStore(pinia)
  monitor.$patch({
    isActive: true,
    timeline: [
      { t: 1951, w: 12 },
      { t: 1952, w: 30 },
      { t: 1953, w: 21 }
    ],
    itemCountRelated: 63
  })
  // not part of the initial state, so `$patch` would not expose them
  monitor.type = type
  monitor.item = item
  return () => monitor.$reset()
}

const meta: Meta<typeof Monitor> = {
  component: Monitor,
  tags: ['autodocs'],
  parameters: { docs: { story: { inline: false, iframeHeight: 500 } } },
  decorators: [
    vueRouter([
      { name: 'home', path: '/', component: { template: '<div />' } },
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

export const MediaSource: Story = {
  beforeEach: showItem('mediaSource', { id: 'NZZ', name: 'Neue Zürcher Zeitung' }),
  play: async ({ canvas }) => {
    const link = await canvas.findByRole('link')
    await expect(link.getAttribute('href')).toContain('/media-source/NZZ')
  }
}
