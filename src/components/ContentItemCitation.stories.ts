import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import ContentItemCitation from './ContentItemCitation.vue'
import { MockAudioContentItem, MockContentItemPublicDomain } from '.storybook/mockData/contentItems'
import { getMediaSourceHandler } from '.storybook/mswHandlers'
import { MockDataProviders } from '.storybook/mockData/dataProviders'

const meta: Meta<typeof ContentItemCitation> = {
  title: 'components/ContentItemCitation',
  component: ContentItemCitation,
  tags: ['autodocs'],
  render: args => {
    return {
      setup() {
        // Inject the mock data into the global window object
        ;(window as any).impressoDataProviders = MockDataProviders
        return { args }
      },
      components: {
        ContentItemCitation
      },
      template: `
        <div style="height: 500px; width: 100%">
          <ContentItemCitation
              v-bind="args"
            />
        </div>
      `
    }
  },
  parameters: {
    msw: {
      handlers: [getMediaSourceHandler]
    }
  }
}

export default meta
type Story = StoryObj<typeof meta>

/** Used below the shared facsimile: without a date of access. */
export const Default: Story = {
  args: {
    contentItem: MockContentItemPublicDomain
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/8 April 1876, p\. 4\. Digitised by/)).toBeVisible()
  }
}

/** As in the "Cite as" tab. */
export const WithAccessDate: Story = {
  args: {
    ...Default.args,
    showCopyButton: true,
    showAccessDate: true
  }
}

export const WithoutTitle: Story = {
  args: {
    ...WithAccessDate.args,
    contentItem: {
      ...MockContentItemPublicDomain,
      text: { ...MockContentItemPublicDomain.text, title: undefined }
    }
  }
}

export const RadioBroadcast: Story = {
  args: {
    ...WithAccessDate.args,
    contentItem: {
      ...MockAudioContentItem,
      meta: { ...MockAudioContentItem.meta!, mediaTitle: 'La Tribune de Première' }
    }
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/14 December 1986\. Provided by/)).toBeVisible()
  }
}

export const Bibtex: Story = {
  name: 'BibTeX',
  args: {
    ...WithAccessDate.args,
    format: 'bibtex'
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/@article\{waeschfra-1876-04-08-a-i0004/)).toBeVisible()
  }
}

export const BibtexRadioBroadcast: Story = {
  name: 'BibTeX, Radio Broadcast',
  args: {
    ...RadioBroadcast.args,
    format: 'bibtex'
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/@misc\{trib_prem-1986-12-14-a-i0001/)).toBeVisible()
  }
}
