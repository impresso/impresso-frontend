import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import PlansModalFeatureCard from './PlansModalFeatureCard.vue'

/** One cell in the table of user plans: is the feature part of the plan? */
const meta: Meta<typeof PlansModalFeatureCard> = {
  component: PlansModalFeatureCard,
  tags: ['autodocs'],
  args: {
    iconLabels: { 'by-collection': 'Subject to partner conditions – see Corpus Catalogue' }
  },
  decorators: [() => ({ template: '<div class="d-flex p-5"><story /></div>' })]
}

export default meta

type Story = StoryObj<typeof meta>

export const Available: Story = {
  args: { feature: { ref: 'transcripts-public-domain' } }
}

export const NotAvailable: Story = {
  args: { feature: undefined }
}

/** The tooltip explains the exclamation mark. */
export const Restricted: Story = {
  args: { feature: { ref: 'transcripts', icon: 'by-collection' } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByText(/Subject to partner conditions/))
    await expect(await canvas.findByRole('tooltip')).toHaveTextContent(
      'Subject to partner conditions – see Corpus Catalogue'
    )
  }
}

/** Some labels contain HTML tags. The tooltip shows only their text. */
export const LabelWithHtml: Story = {
  args: {
    feature: { ref: 'facsimiles', icon: 'no-download' },
    iconLabels: { 'no-download': 'Access Granted, <b>Download Not Available</b>' }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Access Granted, Download Not Available')).toBeInTheDocument()
  }
}
