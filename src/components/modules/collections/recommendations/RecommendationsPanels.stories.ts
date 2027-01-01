import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { useMonitorStore } from '@/stores/monitor'
import NamedEntitiesRecommendationsPanel from './NamedEntitiesRecommendationsPanel.vue'
import TextReuseClustersRecommendationsPanel from './TextReuseClustersRecommendationsPanel.vue'
import TopicsRecommendationsPanel from './TopicsRecommendationsPanel.vue'

const meta = {
  component: NamedEntitiesRecommendationsPanel
} satisfies Meta<typeof NamedEntitiesRecommendationsPanel>

export default meta
type Story = StoryObj<typeof meta>

/** A name opens the details, without the buttons that change filters. */
export const NamedEntities: Story = {
  args: {
    recommendations: {
      pers_counts: [['Q7322', 'Pierre de Coubertin', 12]],
      loc_counts: [['Q90', 'Paris', 7]]
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Paris (7)' }))
    await expect(useMonitorStore()).toMatchObject({
      item: { id: 'Q90' },
      type: 'location',
      disableFilterModification: true
    })
  }
}

export const TextReuseClusters: Story = {
  args: { recommendations: { cluster_weights: [['tr-nobp-all-v01-c42949992254', 0.83]] } },
  render: args => ({
    components: { TextReuseClustersRecommendationsPanel },
    setup: () => ({ args }),
    template: '<TextReuseClustersRecommendationsPanel v-bind="args" />'
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: '#c42949992254 (0.83)' })).toBeVisible()
  }
}

export const Topics: Story = {
  args: {
    recommendations: {
      topic_weights: [['tm-fr-all-v2.0_tp01_fr', 'olympique · jeux · athlète', 0.41]]
    }
  },
  render: args => ({
    components: { TopicsRecommendationsPanel },
    setup: () => ({ args }),
    template: '<TopicsRecommendationsPanel v-bind="args" />'
  }),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: /olympique · jeux · athlète \(0\.41\)/ })
    ).toBeVisible()
  }
}
