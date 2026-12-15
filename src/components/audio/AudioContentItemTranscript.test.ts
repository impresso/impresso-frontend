import { shallowMount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'
import { MockContentItemPublicDomain } from '.storybook/mockData/contentItems'
import AudioContentItem from './AudioContentItem.vue'
import AudioContentItemTranscript from './AudioContentItemTranscript.vue'

vi.mock('@/services', () => new Proxy({}, { get: () => ({}) }))

describe('AudioContentItemTranscript', () => {
  it('shows the player and passes the content item regardless of its access bitmaps', async () => {
    const pinia = createPinia()
    const wrapper = shallowMount(AudioContentItemTranscript, {
      props: { contentItem: MockContentItemPublicDomain },
      global: { plugins: [pinia] }
    })
    const playerEnabled = () => wrapper.getComponent(AudioContentItem).props('showPlayer')

    expect(playerEnabled()).toBe(true)
    expect(wrapper.getComponent(AudioContentItem).props('contentItem')).toEqual(MockContentItemPublicDomain)

    const restrictedContentItem = {
      ...MockContentItemPublicDomain,
      access: { ...MockContentItemPublicDomain.access, accessBitmaps: { getImages: 'Ag==' } }
    }
    await wrapper.setProps({ contentItem: restrictedContentItem })
    expect(playerEnabled()).toBe(true)
    expect(wrapper.getComponent(AudioContentItem).props('contentItem')).toEqual(restrictedContentItem)

    await wrapper.setProps({
      contentItem: {
        ...MockContentItemPublicDomain,
        access: { ...MockContentItemPublicDomain.access, accessBitmaps: undefined }
      }
    })
    expect(playerEnabled()).toBe(true)
    wrapper.unmount()
  })

  it('does not render an audio item before content is available', () => {
    const wrapper = shallowMount(AudioContentItemTranscript, {
      global: { plugins: [createPinia()] }
    })
    expect(wrapper.findComponent(AudioContentItem).exists()).toBe(false)
    wrapper.unmount()
  })
})
