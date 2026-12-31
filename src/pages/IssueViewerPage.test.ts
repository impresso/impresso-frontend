import { flushPromises, shallowMount } from '@vue/test-utils'
import { reactive } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import IssueViewerBookmarker from '@/components/IssueViewerBookmarker.vue'
import IssueViewerText from '@/components/modules/IssueViewerText.vue'
import IssueViewerPage from '@/pages/IssueViewerPage.vue'

const { route, replace } = vi.hoisted(() => ({
  route: { params: {}, query: {} } as {
    params: Record<string, string>
    query: Record<string, string>
  },
  replace: vi.fn()
}))

vi.mock('vue-router', async importOriginal => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRoute: () => reactive(route),
  useRouter: () => ({ replace })
}))
vi.mock('@/services', () => ({
  issues: { get: async () => ({ uid: 'EXP-1945-01-16-a', pages: [] }) },
  tableOfContents: { get: async () => ({ articles: [] }) },
  contentItems: { get: async () => ({ id: 'EXP-1945-01-16-a-i0001' }) }
}))
vi.mock('@/stores/user', () => ({ useUserStore: () => ({ userData: null }) }))
vi.mock('@/stores/collections', () => ({ useCollectionsStore: () => ({}) }))
vi.mock('@/stores/notifications', () => ({ useNotificationsStore: () => ({}) }))

const mountPage = async (text: string) => {
  route.params = { issue_id: 'EXP-1945-01-16-a' }
  route.query = { contentItemId: 'i0001', p: '1', text }
  const slots = { template: '<div><slot name="header" /><slot /></div>' }
  const wrapper = shallowMount(IssueViewerPage, {
    global: {
      mocks: { $t: (key: string) => key },
      stubs: { 'i-layout': slots, 'i-layout-section': slots }
    }
  })
  await flushPromises()
  return wrapper
}

describe('IssueViewerPage transcript', () => {
  beforeEach(() => replace.mockReset())

  it('opens the transcript with the button "Read Transcript"', async () => {
    const wrapper = await mountPage('0')
    expect(wrapper.findComponent(IssueViewerText).exists()).toBe(false)

    wrapper.getComponent(IssueViewerBookmarker).vm.$emit('click-full-text')
    expect(replace).toHaveBeenCalledWith({
      query: { contentItemId: 'i0001', p: '1', text: '2' }
    })
    wrapper.unmount()
  })

  it.each(['1', '2'])('shows the transcript for links with text=%s', async text => {
    const wrapper = await mountPage(text)
    expect(wrapper.getComponent(IssueViewerText).props('withIIIFViewer')).toBe(true)
    wrapper.unmount()
  })
})
