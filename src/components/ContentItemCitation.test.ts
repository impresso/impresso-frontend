import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MockContentItemPublicDomain } from '../../.storybook/mockData/contentItems'
import ContentItemCitation from './ContentItemCitation.vue'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/services', () => ({ mediaSources: { get } }))

enableAutoUnmount(afterEach)

const mountCitation = (props = {}) =>
  mount(ContentItemCitation, {
    props: { contentItem: MockContentItemPublicDomain, ...props },
    global: { mocks: { $t: (key: string) => key } }
  })

describe('ContentItemCitation', () => {
  beforeEach(() => {
    get.mockReset().mockResolvedValue({ name: "D'Wäschfra" })
  })

  it('emits the citation once the name of the media source is loaded', async () => {
    const wrapper = mountCitation()
    expect(wrapper.text()).toBe('...')
    expect(wrapper.emitted('citationGenerated')).toBeUndefined()

    await flushPromises()
    expect(wrapper.text()).toContain("D'Wäschfra, 8 April 1876, p. 4.")
    expect(wrapper.emitted('citationGenerated')).toHaveLength(1)
  })

  it('follows a changed title without loading the media source again', async () => {
    const wrapper = mountCitation()
    await flushPromises()
    await wrapper.setProps({
      contentItem: { ...MockContentItemPublicDomain, text: { title: 'My title' } as any }
    })
    expect(wrapper.text()).toContain('“My title.”')
    expect(get).toHaveBeenCalledTimes(1)
  })

  it('falls back to the id of the media source when it cannot be loaded', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    get.mockRejectedValue(new Error('offline'))
    const wrapper = mountCitation()
    await flushPromises()
    expect(wrapper.text()).toContain('waeschfra, 8 April 1876')
  })

  it('shows the date of access only on request', async () => {
    const year = String(new Date().getFullYear())
    const wrapper = mountCitation()
    await flushPromises()
    expect(wrapper.text()).not.toContain(year)
    await wrapper.setProps({ showAccessDate: true })
    expect(wrapper.text()).toContain(`${year}.`)
  })
})
