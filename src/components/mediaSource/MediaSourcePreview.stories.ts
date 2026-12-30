import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { delay, http, HttpResponse } from 'msw'
import { vueRouter } from 'storybook-vue3-router'
import { expect, fn } from 'storybook/test'
import { Routes } from '@/router/routes'
import MediaSourcePreview from './MediaSourcePreview.vue'

const item = { id: 'IMP', name: "L'Impartial" }

const mediaSource = {
  ...item,
  type: 'newspaper',
  medium: 'print',
  languageCodes: ['fr'],
  publishedPeriodYears: [1881, 2018],
  properties: [
    { id: 'partnerUid', label: 'Partner', value: 'SNL' },
    {
      id: 'longTitle',
      label: 'Long title',
      value: "résumé des nouvelles & feuille d'annonces"
    },
    { id: 'publisher', label: 'Publisher', value: 'A. Courvoisier' }
  ]
}

const url = '/api/media-sources/:id'

const meta = {
  component: MediaSourcePreview,
  decorators: [
    vueRouter([
      { path: '/', component: { template: '<div />' } },
      {
        name: Routes.mediaSource.children.metadata.name,
        path: Routes.mediaSource.path,
        component: { template: '<div />' }
      }
    ])
  ],
  args: { item: item as any, itemType: 'mediaSource', onMore: fn() }
} satisfies Meta<typeof MediaSourcePreview>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  parameters: { msw: { handlers: [http.get(url, () => HttpResponse.json(mediaSource))] } },
  play: async ({ args, canvas, userEvent }) => {
    const name = await canvas.findByRole('link', { name: "L'Impartial (1881 - 2018)" })
    const button = canvas.getByRole('link', { name: 'Open media source page' })
    await expect(name).toHaveAttribute('href', expect.stringContaining('/media-source/IMP'))
    await expect(button).toHaveAttribute('href', expect.stringContaining('/media-source/IMP'))
    await expect(canvas.getByText(/résumé des nouvelles & feuille d'annonces/)).toBeVisible()

    await userEvent.click(button)
    await expect(args.onMore).toHaveBeenCalledOnce()
  }
}

export const NameAndYearsOnly: Story = {
  parameters: {
    msw: {
      handlers: [http.get(url, () => HttpResponse.json({ ...mediaSource, properties: [] }))]
    }
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole('link', { name: "L'Impartial (1881 - 2018)" })
    ).toBeVisible()
  }
}

export const Loading: Story = {
  parameters: { msw: { handlers: [http.get(url, () => delay('infinite'))] } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('link', { name: "L'Impartial" })).toBeVisible()
  }
}

export const ErrorState: Story = {
  name: 'Error',
  parameters: {
    msw: { handlers: [http.get(url, () => HttpResponse.json({}, { status: 500 }))] }
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('link', { name: "L'Impartial" })).toBeVisible()
    await expect(canvas.getByRole('link', { name: 'Open media source page' })).toBeVisible()
  }
}
