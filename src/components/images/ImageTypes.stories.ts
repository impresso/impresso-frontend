import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, screen } from 'storybook/test'
import { vueRouter } from 'storybook-vue3-router'
import ImageTypes from './ImageTypes.vue'

const lettering = {
  imageTypes: {
    visualContent: 'Possible non-image region',
    technique: 'Photographic',
    communicationGoal: 'Informative or illustrative',
    visualContentType: 'Scene with people'
  },
  imageTypeValues: {
    visualContent: 'not_image',
    technique: 'photograph',
    communicationGoal: 'informative_or_illustrative',
    visualContentType: 'human_rep_scene'
  }
}

/**
 * The automatic classification of an image: one line per field, with the name of the
 * field in front. The button shows all fields and the original category names.
 */
const meta = {
  component: ImageTypes,
  tags: ['autodocs'],
  decorators: [vueRouter([{ path: '/faq', name: 'faq', component: { template: '<div />' } }])]
} satisfies Meta<typeof ImageTypes>

export default meta
type Story = StoryObj<typeof meta>

/** "Image" is left out, because it applies to nearly all results. */
export const Illustration: Story = {
  args: {
    image: {
      imageTypes: {
        visualContent: 'Image',
        technique: 'Non-photographic',
        communicationGoal: 'Decorative',
        visualContentType: 'Other'
      },
      imageTypeValues: {
        visualContent: 'image',
        technique: 'not_photograph',
        communicationGoal: 'decorative',
        visualContentType: 'other'
      }
    }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Other').parentElement).toHaveTextContent('visual category Other')
    await expect(canvas.queryByText('Image')).not.toBeInTheDocument()
  }
}

/** The other categories say little about such a region. They are in the details. */
export const NonImageRegion: Story = {
  args: { image: lettering },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Possible non-image region')).toBeVisible()
    await expect(canvas.queryByText('Scene with people')).not.toBeInTheDocument()
  }
}

/** A category the user filters by stays visible: it explains why the image was found. */
export const NonImageRegionFoundByCategory: Story = {
  args: { image: lettering, filters: [{ type: 'imageContentType', q: ['human_rep_scene'] }] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Scene with people')).toBeVisible()
    await expect(canvas.queryByText('Photographic')).not.toBeInTheDocument()
  }
}

export const DetailsOpen: Story = {
  args: { image: lettering },
  decorators: [() => ({ template: '<div style="min-height: 420px"><story /></div>' })],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Automatic classification' }))
    await expect(await screen.findByText('human_rep_scene')).toBeVisible()
    await expect(screen.getByText('Photographic')).toBeVisible()
  }
}

/** A long name wraps below its field, and a missing field is left out. */
export const LongNameInNarrowCard: Story = {
  args: {
    image: {
      imageTypes: {
        visualContent: 'Image',
        technique: 'Non-photographic',
        visualContentType: 'Caricature, editorial cartoon or humoristic drawing'
      },
      imageTypeValues: {
        visualContent: 'image',
        technique: 'not_photograph',
        visualContentType: 'caricature_humoristic_drawing'
      }
    }
  },
  decorators: [() => ({ template: '<div style="width: 210px"><story /></div>' })],
  play: async ({ canvas }) => {
    await expect(canvas.getByText('technique')).toBeVisible()
    await expect(canvas.queryByText('purpose')).not.toBeInTheDocument()
  }
}
