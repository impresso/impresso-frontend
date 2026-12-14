import { shallowMount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'
import { MockContentItemPublicDomain } from '.storybook/mockData/contentItems'
import AudioContentItem from './AudioContentItem.vue'
import AudioContentItemTranscript from './AudioContentItemTranscript.vue'
import { useUserStore } from '@/stores/user'
import type User from '@/models/User'

vi.mock('@/services', () => new Proxy({}, { get: () => ({}) }))

describe('AudioContentItemTranscript', () => {
  it('updates player access as the content item and user permissions change', async () => {
    const pinia = createPinia()
    const wrapper = shallowMount(AudioContentItemTranscript, {
      props: { contentItem: MockContentItemPublicDomain },
      global: { plugins: [pinia] }
    })
    const playerEnabled = () => wrapper.getComponent(AudioContentItem).props('enablePlayer')

    expect(playerEnabled()).toBe(true)

    await wrapper.setProps({
      contentItem: {
        ...MockContentItemPublicDomain,
        access: { ...MockContentItemPublicDomain.access, accessBitmaps: { getImages: 'Ag==' } }
      }
    })
    expect(playerEnabled()).toBe(false)

    const userStore = useUserStore(pinia)
    userStore.userData = {} as User
    userStore.bitmap = 'Ag=='
    await wrapper.vm.$nextTick()
    expect(playerEnabled()).toBe(true)

    await wrapper.setProps({
      contentItem: {
        ...MockContentItemPublicDomain,
        access: { ...MockContentItemPublicDomain.access, accessBitmaps: undefined }
      }
    })
    expect(playerEnabled()).toBe(false)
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
