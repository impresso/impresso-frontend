import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import ListOfFindResponseItems from './ListOfFindResponseItems.vue'

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(r => {
    resolve = r
  })
  return { promise, resolve }
}

describe('ListOfFindResponseItems pagination', () => {
  it('starts at the controlled page and updates it without duplicate requests', async () => {
    const find = vi
      .fn()
      .mockImplementation(({ query }) =>
        Promise.resolve({
          data: [],
          pagination: { total: 100, offset: query.offset, limit: query.limit }
        })
      )
    const wrapper = mount(ListOfFindResponseItems, {
      props: { service: { find }, currentPage: 3, params: { query: { limit: 10 } } },
      global: { stubs: { List: { template: '<div><slot name="header"/><slot/></div>' } } }
    })
    await flushPromises()
    expect(find).toHaveBeenCalledTimes(1)
    expect(find.mock.calls[0][0].query.offset).toBe(20)
    await wrapper.setProps({ currentPage: 2 })
    await flushPromises()
    expect(find).toHaveBeenCalledTimes(2)
    expect(find.mock.calls[1][0].query.offset).toBe(10)
  })

  it('ignores a stale response after filters change and resets the page', async () => {
    const first = deferred<{
      data: { id: string }[]
      pagination: { total: number; offset: number; limit: number }
    }>()
    const find = vi
      .fn()
      .mockReturnValueOnce(first.promise)
      .mockResolvedValueOnce({
        data: [{ id: 'new' }],
        pagination: { total: 1, offset: 0, limit: 10 }
      })
    const wrapper = mount(ListOfFindResponseItems, {
      props: {
        service: { find },
        currentPage: 3,
        params: { query: { limit: 10, filters: [{ type: 'collection', q: 'old' }] } }
      },
      slots: {
        default:
          '<template #default="{ items }"><span v-for="item in items" :key="item.id">{{ item.id }}</span></template>'
      },
      global: { stubs: { List: { template: '<div><slot name="header"/><slot/></div>' } } }
    })
    await wrapper.setProps({
      params: { query: { limit: 10, filters: [{ type: 'collection', q: 'new' }] } }
    })
    await flushPromises()
    first.resolve({ data: [{ id: 'old' }], pagination: { total: 1, offset: 20, limit: 10 } })
    await flushPromises()
    expect(wrapper.text()).toContain('new')
    expect(wrapper.text()).not.toContain('old')
    expect(wrapper.emitted('page-changed')).toEqual([[1]])
    expect(find.mock.calls[1][0].query.offset).toBe(0)
  })
})
