import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, waitFor } from 'storybook/test'
import { http, HttpResponse } from 'msw'
import MediaSourceMetadata from './MediaSourceMetadata.vue'
import { MockMediaSources } from '.storybook/mockData/mediaSources'

const meta: Meta<typeof MediaSourceMetadata> = {
  title: 'components/mediaSource/MediaSourceMetadata',
  component: MediaSourceMetadata,
  tags: ['autodocs'],
  render: args => ({
    components: { MediaSourceMetadata },
    setup() {
      return { args }
    },
    template: `
      <div style="width: 100%; max-width: 1200px;">
        <MediaSourceMetadata v-bind="args" />
      </div>
    `
  })
}

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    item: MockMediaSources[0]
  }
}

export const Loading: Story = {
  args: {
    item: undefined
  }
}

const WideLogo =
  '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="100"><rect width="900" height="100" fill="#ccc"/></svg>'

/** Long links wrap and wide logos shrink, so that no value covers the next field. */
export const LongLinks: Story = {
  args: {
    item: {
      ...MockMediaSources[0],
      id: 'EXP',
      name: "L'Express",
      properties: [
        {
          id: 'bibRecLink',
          label: 'bibliographical record link',
          value:
            'http://www.lexpressarchives.ch/Olive/APA/SwissSNP_Fr/default.aspx?panel=home&collection=express'
        },
        {
          id: 'dhsLink',
          label: 'DHS link',
          value: 'http://www.hls-dhs-dss.ch/textes/f/F24786.php'
        },
        {
          id: 'permalink',
          label: 'permalink',
          value: 'http://permalink.snl.ch/bib/sz001590211'
        },
        {
          id: 'institutionLogos',
          label: 'institution logos',
          value: 'wide-logo.png'
        },
        {
          id: 'institutionNames',
          label: 'institution names',
          value: 'ArcInfo, Bibliothèque publique et universitaire de Neuchâtel, RERO, SNL'
        }
      ]
    }
  },
  parameters: {
    msw: {
      handlers: [
        http.get(
          'https://impresso-project.ch/assets/images/:name',
          () => new HttpResponse(WideLogo, { headers: { 'Content-Type': 'image/svg+xml' } })
        )
      ]
    }
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('link', { name: /lexpressarchives/ })).toBeVisible()
    const logo = canvasElement.querySelector<HTMLImageElement>('img.logo')!
    await waitFor(() => expect(logo.naturalWidth).toBe(900))

    const values = canvasElement.querySelectorAll('.MediaSourceMetadata__value')
    await expect(values).toHaveLength(5)
    for (const value of values) {
      const field = value.parentElement!.getBoundingClientRect()
      await expect(value.getBoundingClientRect().right).toBeLessThanOrEqual(field.right + 1)
      await expect(value.scrollWidth).toBeLessThanOrEqual(value.clientWidth)
    }
  }
}
