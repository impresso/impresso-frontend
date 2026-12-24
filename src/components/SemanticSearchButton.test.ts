import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import SemanticSearchButton from './SemanticSearchButton.vue'

const { create } = vi.hoisted(() => ({ create: vi.fn() }))
vi.mock('@/services', () => ({ embedderTextTool: { create } }))

describe('SemanticSearchButton', () => {
  it('starts the search without printing the vector', async () => {
    create.mockResolvedValue({ embedding: 'gte-768:AAAA' })
    const wrapper = mount(SemanticSearchButton, {
      props: { modelValue: 'railway strikes' },
      global: {
        mocks: { $t: (key: string) => key },
        stubs: { Teleport: true, Modal: { template: '<div><slot /></div>' }, LoadingBlock: true }
      }
    })
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.emitted('search')).toEqual([
      [{ text: 'railway strikes', embedding: 'gte-768:AAAA' }]
    ])
    expect(wrapper.text()).not.toContain('gte-768')
  })
})
