import { mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import RecentSearchesList from './RecentSearchesList.vue'
import { useSearchQueriesStore } from '@/stores/searchQueries'

const mountList = () =>
  mount(RecentSearchesList, {
    global: {
      mocks: { $t: (key: string) => key },
      stubs: { RouterLink: RouterLinkStub, TimeAgo: true }
    }
  })

describe('RecentSearchesList', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('says that there are no searches yet', () => {
    expect(mountList().text()).toBe('noRecentSearches')
  })

  it('lists the last used search first, with links to Search Text and the Corpus overview', () => {
    const store = useSearchQueriesStore()
    store.recordHash('a', 'containing adam')
    store.recordHash('b', 'containing riese')
    store.recordHash('a')

    const wrapper = mountList()
    expect(wrapper.findAll('li').map(li => li.text())).toEqual([
      expect.stringContaining('containing adam'),
      expect.stringContaining('containing riese')
    ])
    expect(wrapper.findAllComponents(RouterLinkStub).map(link => link.props('to'))).toEqual([
      { name: 'search', query: { sq: 'a' } },
      { name: 'sources', query: { sq: 'a' } },
      { name: 'search', query: { sq: 'b' } },
      { name: 'sources', query: { sq: 'b' } }
    ])
  })

  it('tells its parent when a search is opened', async () => {
    useSearchQueriesStore().recordHash('a', 'containing adam')
    const wrapper = mountList()
    await wrapper.getComponent(RouterLinkStub).trigger('click')
    expect(wrapper.emitted('select')).toHaveLength(1)
  })
})
