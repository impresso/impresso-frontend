import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import SemanticSearchButton from './SemanticSearchButton.vue'

const { create } = vi.hoisted(() => ({ create: vi.fn() }))
vi.mock('@/services', () => ({ embedderTextTool: { create } }))

const Modal = {
  name: 'Modal',
  props: ['show'],
  template: '<div v-if="show" role="dialog"><slot /></div>'
}

const openDialog = async (text: string) => {
  const wrapper = mount(SemanticSearchButton, {
    global: {
      mocks: { $t: (key: string) => key },
      stubs: { Teleport: true, Modal, LoadingBlock: true }
    }
  })
  ;(wrapper.vm as unknown as { openModal: (text: string) => void }).openModal(text)
  await flushPromises()
  return wrapper
}

describe('SemanticSearchButton', () => {
  beforeEach(() => {
    create.mockReset()
  })

  it('starts the search without printing the vector', async () => {
    create.mockResolvedValue({ embedding: 'gte-768:AAAA' })
    const wrapper = await openDialog('railway strikes')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.emitted('search')).toEqual([
      [{ text: 'railway strikes', embedding: 'gte-768:AAAA' }]
    ])
    expect(wrapper.text()).not.toContain('gte-768')
  })

  it('closes only when the search starts, not while it is prepared', async () => {
    let respond: (result: { embedding: string }) => void = () => {}
    create.mockReturnValue(new Promise(resolve => (respond = resolve)))
    const wrapper = await openDialog('railway strikes')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)

    respond({ embedding: 'gte-768:AAAA' })
    await flushPromises()
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('stays open with a message when the request fails', async () => {
    create.mockRejectedValue(new Error('Service unavailable'))
    const wrapper = await openDialog('railway strikes')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.get('.alert-danger').text()).toBe('Service unavailable')
    expect(wrapper.emitted('search')).toBeUndefined()
  })
})
