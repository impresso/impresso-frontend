import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import MediaSourcePreview from './MediaSourcePreview.vue'
import type { ItemPreviewProps } from './MediaSourcePreview.vue'

const { getMediaSource } = vi.hoisted(() => ({ getMediaSource: vi.fn() }))
vi.mock('@/services', () => ({ mediaSources: { get: getMediaSource } }))

const item = { id: 'IMP', name: "L'Impartial" } as ItemPreviewProps['item']

const mountPreview = async () => {
  const wrapper = mount(MediaSourcePreview, {
    props: { item, itemType: 'mediaSource' },
    global: {
      mocks: { $t: (key: string) => key },
      stubs: { RouterLink: RouterLinkStub, DataProviderLabel: true }
    }
  })
  await flushPromises()
  return wrapper
}

describe('MediaSourcePreview', () => {
  beforeEach(() => {
    getMediaSource.mockReset()
    getMediaSource.mockResolvedValue({
      ...item,
      publishedPeriodYears: [1881, 2018],
      properties: [
        { id: 'longTitle', value: "résumé des nouvelles & feuille d'annonces" },
        { id: 'description', value: 'See https://example.com/?a=1&b=2 <b>now</b>' }
      ]
    })
  })

  it('shows special characters, links and markup in the metadata as plain text', async () => {
    const wrapper = await mountPreview()

    expect(wrapper.text()).toContain("résumé des nouvelles & feuille d'annonces")
    expect(wrapper.text()).toContain('See https://example.com/?a=1&b=2 <b>now</b>')
    expect(wrapper.find('b').exists()).toBe(false)
  })

  it('links the name and the button to the media source page and reports the click', async () => {
    const wrapper = await mountPreview()
    const links = wrapper.findAllComponents(RouterLinkStub)

    expect(links.map(link => link.text())).toEqual([
      "L'Impartial (1881 - 2018)",
      'actions.openMediaSourcePage'
    ])
    for (const link of links) {
      expect(link.props('to')).toEqual({
        name: 'mediaSourceMetadata',
        params: { media_source_id: 'IMP' }
      })
      await link.trigger('click')
    }
    expect(wrapper.emitted('more')).toHaveLength(2)
  })
})
