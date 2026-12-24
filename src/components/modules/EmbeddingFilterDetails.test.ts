import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import EmbeddingFilterDetails from './EmbeddingFilterDetails.vue'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/services', () => ({ contentItems: { get } }))

const vector = 'gte-768:DHiRveAPTD1n'

const render = (label?: string) =>
  mount(EmbeddingFilterDetails, {
    props: { filter: { label, q: [vector] } },
    global: {
      mocks: { $t: (key: string) => key },
      plugins: [
        createRouter({
          history: createMemoryHistory(),
          routes: [
            {
              path: '/content-item/:content_item_id',
              name: 'contentItem',
              component: { template: '<div />' }
            }
          ]
        })
      ],
      stubs: {
        ContentItemCommon: { props: ['contentItem'], template: '<b>{{ contentItem.id }}</b>' },
        ContentItemIdLabel: { props: ['id'], template: '<i>{{ id }}</i>' }
      }
    }
  })

describe('EmbeddingFilterDetails', () => {
  beforeEach(() => {
    get.mockReset()
  })

  it('loads the content item the filter is based on and hides the vector', async () => {
    get.mockResolvedValue({ id: 'item-1' })
    const wrapper = render('content-item/item-1')
    await flushPromises()

    expect(get).toHaveBeenCalledExactlyOnceWith('item-1')
    expect(wrapper.get('b').text()).toBe('item-1')
    expect(wrapper.get('i').text()).toBe('item-1')
    expect(wrapper.text()).not.toContain(vector)
  })

  it('keeps the ID and a link when the content item cannot be loaded', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    get.mockRejectedValue(new Error('not found'))
    const wrapper = render('content-item/item-1')
    await flushPromises()

    expect(wrapper.get('i').text()).toBe('item-1')
    expect(wrapper.get('[data-testid="embedding-content-item-link"]').attributes('href')).toBe(
      '/content-item/item-1'
    )
  })

  it('ignores a late response for a previous content item', async () => {
    let resolveFirst: (item: unknown) => void = () => {}
    get.mockReturnValueOnce(new Promise(resolve => (resolveFirst = resolve)))
    get.mockResolvedValueOnce({ id: 'item-2' })
    const wrapper = render('content-item/item-1')
    await wrapper.setProps({ filter: { label: 'content-item/item-2', q: [vector] } })
    await flushPromises()
    resolveFirst({ id: 'item-1' })
    await flushPromises()

    expect(wrapper.get('b').text()).toBe('item-2')
  })

  it('shows the text or a note without a request', () => {
    expect(render('railway strikes').get('[data-testid="embedding-text"]').text()).toBe(
      '“railway strikes”'
    )
    expect(render().find('[data-testid="embedding-unnamed"]').exists()).toBe(true)
    expect(get).not.toHaveBeenCalled()
  })

  it('shows and copies the vector on demand', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const wrapper = render('railway strikes')
    expect(wrapper.find('[data-testid="embedding-vector"]').exists()).toBe(false)

    await wrapper.get('button').trigger('click')
    expect(wrapper.get('pre').text()).toBe(vector)
    await wrapper.get('[data-testid="embedding-vector"] button').trigger('click')
    expect(writeText).toHaveBeenCalledWith(vector)
    vi.unstubAllGlobals()
  })
})
