import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deserializeFilters } from '@/logic/filters'
import { useNotificationsStore } from '@/stores/notifications'
import { useUserStore } from '@/stores/user'
import { useCollectionsStore } from '@/stores/collections'
import User from '@/models/User'
import CollectionDetailPage from './CollectionDetailPage.vue'

const { getCollection, patchCollection, exportCollection } = vi.hoisted(() => ({
  getCollection: vi.fn(),
  patchCollection: vi.fn(),
  exportCollection: vi.fn()
}))
vi.mock(
  '@/services',
  () =>
    new Proxy(
      {
        collections: { get: getCollection, patch: patchCollection },
        exporter: { create: exportCollection }
      },
      { get: (target, key) => Reflect.get(target, key) ?? {} }
    )
)

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(r => {
    resolve = r
  })
  return { promise, resolve }
}

async function render(id = 'user-123') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/collections', name: 'collections', component: { template: '<div />' } },
      {
        path: '/collections/:collection_id',
        component: CollectionDetailPage,
        children: [
          { path: '', name: 'collection', component: { template: '<div>Overview</div>' } },
          {
            path: 'content-items',
            name: 'collectionContentItems',
            component: { template: '<div>Items</div>' }
          }
        ]
      },
      { path: '/search', name: 'search', component: { template: '<div />' } },
      { path: '/compare', name: 'compare', component: { template: '<div />' } }
    ]
  })
  await router.push({ name: 'collection', params: { collection_id: id } })
  const wrapper = mount(
    { template: '<RouterView />' },
    {
      global: {
        plugins: [router],
        mocks: { $t: (key: string) => key, $d: () => 'date', $n: (n: number) => n },
        stubs: {
          'i-layout-section': { template: '<div><slot name="header"/><slot/></div>' },
          SearchFacetTimeline: true,
          ContentItemIdLabel: true,
          CopyToDatalabButton: true,
          InfoButton: true,
          Modal: true,
          BDropdown: true
        }
      }
    }
  )
  await flushPromises()
  return { wrapper, router }
}

describe('CollectionDetailPage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    getCollection.mockReset()
    patchCollection.mockReset()
    exportCollection.mockReset()
  })

  it('opens search with the collection filter and does not reload when switching tabs', async () => {
    getCollection.mockResolvedValue({
      id: 'user-123',
      title: 'My collection',
      accessLevel: 'private'
    })
    const { wrapper, router } = await render()
    const link = wrapper.findAll('a').find(a => a.text() === 'actions.searchMore')!
    const query = new URL(link.attributes('href'), 'https://example.test').searchParams.get('sq')
    expect(deserializeFilters(query)).toMatchObject([{ type: 'collection', q: 'user-123' }])
    await router.push({ name: 'collectionContentItems', params: { collection_id: 'user-123' } })
    await flushPromises()
    expect(getCollection).toHaveBeenCalledTimes(1)
  })

  it('ignores an older collection response after navigation', async () => {
    const first = deferred<{ id: string; title: string }>()
    getCollection.mockImplementation(id =>
      id === 'user-123' ? first.promise : Promise.resolve({ id, title: 'New collection' })
    )
    const { wrapper, router } = await render()
    await router.push({ name: 'collection', params: { collection_id: 'user-456' } })
    await flushPromises()
    first.resolve({ id: 'user-123', title: 'Stale collection' })
    await flushPromises()
    expect(wrapper.text()).toContain('New collection')
    expect(wrapper.text()).not.toContain('Stale collection')
  })

  it('shows an error instead of stale details on a failed request', async () => {
    getCollection.mockRejectedValue(new Error('not found'))
    const { wrapper } = await render()
    expect(wrapper.get('[role="alert"]').text()).toBe('loadError')
  })

  it('waits for export acceptance before reporting success', async () => {
    getCollection.mockResolvedValue({
      id: 'user-123',
      title: 'My collection',
      accessLevel: 'private'
    })
    const pending = deferred<object>()
    exportCollection.mockReturnValue(pending.promise)
    const { wrapper } = await render()
    const button = wrapper.findAll('button').find(element => element.text() === 'export')!
    await button.trigger('click')
    expect(exportCollection).toHaveBeenCalledWith(
      { description: 'Export of collection "My collection" (user-123)' },
      {
        query: {
          group_by: 'articles',
          filters: [{ type: 'collection', q: ['user-123'] }],
          format: 'csv'
        }
      }
    )
    expect(useNotificationsStore().notifications).toHaveLength(0)
    pending.resolve({})
    await flushPromises()
    expect(useNotificationsStore().notifications).toMatchObject([{ type: 'success' }])
  })

  it('reports a failed export without a success notification', async () => {
    getCollection.mockResolvedValue({
      id: 'user-123',
      title: 'My collection',
      accessLevel: 'private'
    })
    exportCollection.mockRejectedValue(new Error('failed'))
    const { wrapper } = await render()
    await wrapper
      .findAll('button')
      .find(element => element.text() === 'export')!
      .trigger('click')
    await flushPromises()
    expect(useNotificationsStore().notifications).toMatchObject([{ type: 'error' }])
  })

  it('only offers owner controls to the owner and synchronizes visibility', async () => {
    useUserStore().setUserData(new User({ uid: 'user', username: 'owner' }))
    useCollectionsStore().collectionsValue = [{ id: 'user-123', status: 'private' }]
    getCollection.mockResolvedValue({
      id: 'user-123',
      title: 'My collection',
      accessLevel: 'private'
    })
    patchCollection.mockResolvedValue({})
    const { wrapper } = await render()
    const button = wrapper
      .findAll('button')
      .find(element => element.text() === 'collectionVisibility.makePublic')!
    await button.trigger('click')
    await flushPromises()
    expect(patchCollection).toHaveBeenCalledWith('user-123', { accessLevel: 'public' })
    expect(useCollectionsStore().collectionsValue[0]).toMatchObject({ status: 'public' })
    expect(wrapper.text()).toContain('collectionVisibility.public')
    useUserStore().setUserData(new User({ uid: 'someone-else' }))
    await flushPromises()
    expect(wrapper.text()).not.toContain('collectionVisibility.makePrivate')
  })
})
