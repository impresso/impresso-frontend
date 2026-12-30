import { beforeEach, describe, expect, it, vi } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import Monitor from '@/components/TextReusePassageMonitor.vue'
import Label from '@/components/modules/lists/TextReusePassageItemLabel.vue'
import Pagination from '@/components/modules/Pagination.vue'
import TextReuseCluster from '@/models/TextReuseCluster'

const find = vi.hoisted(() => vi.fn())
vi.mock('@/services', () => ({
  textReusePassages: { find },
  textReuseClusters: { get: async () => ({ cluster: { id: 'cluster', timeCoverage: {} } }) }
}))

const first = {
  id: 'one',
  article: { id: 'article' },
  content: 'Identical text',
  textReuseCluster: new TextReuseCluster({ id: 'cluster' })
}
const second = { ...first, id: 'two' }
const mount = (item = first) =>
  shallowMount(Monitor, {
    props: { item },
    global: { stubs: { 'i-dropdown': true }, mocks: { $n: String, $t: (key: string) => key } }
  })
const ids = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAllComponents(Label).map(label => label.props('item').id)

describe('passage comparison', () => {
  beforeEach(() => {
    find.mockReset().mockImplementation(({ query: { offset, limit } }) =>
      Promise.resolve({
        total: 2,
        data: [first, second].slice(offset, offset + limit)
      })
    )
  })

  it('opens on page two even for identical text and the same article, then honours manual paging', async () => {
    const wrapper = mount()
    await flushPromises()
    expect(ids(wrapper)).toEqual(['one', 'two'])
    expect(wrapper.getComponent(Pagination).props('currentPage')).toBe(2)
    wrapper.getComponent(Pagination).vm.$emit('change', 1)
    await flushPromises()
    expect(ids(wrapper)).toEqual(['one', 'one'])
  })

  it('keeps a non-first source on the left and resets when the source changes within a cluster', async () => {
    const wrapper = mount(second)
    await flushPromises()
    expect(ids(wrapper)).toEqual(['two', 'one'])
    await wrapper.setProps({ item: first })
    await flushPromises()
    expect(ids(wrapper)).toEqual(['one', 'two'])
  })

  it('recognises a cluster sample supplied with its article ID', async () => {
    const wrapper = mount({ ...first, id: first.article.id })
    await flushPromises()
    expect(ids(wrapper)).toEqual(['article', 'two'])
  })

  it('does not duplicate the only available passage', async () => {
    find.mockResolvedValueOnce({ total: 1, data: [first] })
    const wrapper = mount()
    await flushPromises()
    expect(ids(wrapper)).toEqual(['one'])
    expect(wrapper.text()).toContain('noOtherPassage')
    expect(find).toHaveBeenCalledTimes(1)
  })
})
