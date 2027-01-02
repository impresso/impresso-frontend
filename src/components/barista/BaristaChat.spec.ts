import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Filter } from '@/models'
import { barista, baristaConversations } from '@/services'
import type { BaristaMessageItem, BaristaRequest } from '@/services/types/barista'
import { useBaristaStore } from '@/stores/barista'
import BTextarea from '@/components/legacy/bootstrap/BTextarea.vue'
import BaristaChat from './BaristaChat.vue'

vi.mock('@/services', () => ({
  barista: { create: vi.fn() },
  baristaConversations: { get: vi.fn(), patch: vi.fn() }
}))

const prompt = 'articles about honolulu'
const language = { type: 'language', q: ['fr'], context: 'include', op: 'OR' } as Filter

const mountChat = (filters: Filter[] = []) =>
  mount(BaristaChat, {
    props: { filters },
    global: {
      components: { BTextarea },
      mocks: { $t: (key: string) => key },
      stubs: { Icon: true, WithTooltip: true, TimeAgo: true }
    }
  })
const sentMessages = () =>
  vi.mocked(barista.create).mock.calls.map(([request]) => (request as BaristaRequest).message)
const shownMessages = (wrapper: ReturnType<typeof mountChat>) =>
  wrapper.findAll('.BaristaChatMessage__content.user .message-content').map(m => m.text())

describe('BaristaChat with a prompt from the search field', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(barista.create)
      .mockReset()
      .mockResolvedValue({} as never)
    vi.mocked(baristaConversations.get).mockResolvedValue({} as never)
    Element.prototype.scrollTo = vi.fn()
  })

  it('sends the prompt once when it opens, with the filters of the search', async () => {
    const store = useBaristaStore()
    store.pendingPrompt = prompt
    const wrapper = mountChat([language])
    await flushPromises()

    expect(barista.create).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        message: prompt,
        searchQuery: { filters: [language] },
        sessionId: store.sessionId,
        prohibitedFilterTypes: ['topic']
      })
    )
    expect(shownMessages(wrapper)).toEqual([prompt])
    expect(wrapper.find('textarea').element.value).toBe('')
  })

  it('does not send it again in the other view', async () => {
    useBaristaStore().pendingPrompt = prompt
    mountChat().unmount()
    const wrapper = mountChat()
    await flushPromises()
    expect(sentMessages()).toEqual([prompt])
    expect(shownMessages(wrapper)).toEqual([prompt])
  })

  it('sends the same prompt again when the user enters it again', async () => {
    const store = useBaristaStore()
    const wrapper = mountChat()
    for (let i = 0; i < 2; i++) {
      store.pendingPrompt = prompt
      await flushPromises()
      store.parseBaristaStream({ type: 'done', data: [] })
      await flushPromises()
    }
    expect(sentMessages()).toEqual([prompt, prompt])
    expect(shownMessages(wrapper)).toEqual([prompt, prompt])
  })

  it('keeps the prompt in the input while Barista is still answering', async () => {
    const store = useBaristaStore()
    store.isWorking = true
    const wrapper = mountChat()
    store.pendingPrompt = prompt
    await flushPromises()
    expect(barista.create).not.toHaveBeenCalled()
    expect(wrapper.find('textarea').element.value).toBe(prompt)
  })

  it('calls media sources newspapers when it talks to Barista', async () => {
    const store = useBaristaStore()
    const mediaSource = { type: 'mediaSource', q: 'GDL', context: 'include', op: 'OR' } as Filter
    const wrapper = mountChat([mediaSource])
    store.pendingPrompt = prompt
    await flushPromises()
    expect(vi.mocked(barista.create).mock.calls[0][0]).toMatchObject({
      searchQuery: { filters: [{ type: 'newspaper', q: 'GDL' }] }
    })

    const answer = {
      type: 'ai',
      content: '',
      sessionId: store.sessionId,
      structuredResponse: { searchQuery: { filters: [{ ...mediaSource, type: 'newspaper' }] } }
    } as BaristaMessageItem
    store.parseBaristaStream({ type: 'done', data: [answer] })
    await flushPromises()
    expect(wrapper.emitted('suggestFilters')).toEqual([[[mediaSource]]])

    // Barista already knows the filters it suggested
    store.pendingPrompt = 'only in 1900'
    await flushPromises()
    expect(vi.mocked(barista.create).mock.calls[1][0]).toHaveProperty('searchQuery', undefined)
  })

  it('sends nothing without a prompt', async () => {
    const wrapper = mountChat()
    await flushPromises()
    expect(barista.create).not.toHaveBeenCalled()
    expect(wrapper.find('.BaristaChatPanel__empty').exists()).toBe(true)
  })
})
