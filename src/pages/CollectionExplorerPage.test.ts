import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useUserStore } from '@/stores/user'
import User from '@/models/User'
import CollectionExplorerPage from './CollectionExplorerPage.vue'

vi.mock('@/services', () => new Proxy({}, { get: () => ({}) }))

const Overview = { props: ['item', 'listFilters', 'facetTypes'], template: '<div>Overview</div>' }

async function render() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/collections',
        component: CollectionExplorerPage,
        children: [
          { path: '', name: 'collections', component: Overview },
          {
            path: '_all/views/content-items',
            name: 'collectionsContentItems',
            component: { template: '<div>Items</div>' }
          }
        ]
      }
    ]
  })
  await router.push('/collections')
  const wrapper = mount(
    { template: '<RouterView />' },
    {
      global: {
        plugins: [router],
        mocks: { $t: (key: string) => key },
        stubs: {
          'i-layout-section': { template: '<div><slot name="header"/><slot/></div>' },
          SearchFacetTimeline: true
        }
      }
    }
  )
  await flushPromises()
  return wrapper
}

describe('CollectionExplorerPage', () => {
  beforeEach(() => setActivePinia(createPinia()))
  it('does not mount data views before a user ID is available', async () => {
    const wrapper = await render()
    expect(wrapper.text()).toContain('missingUser')
    expect(wrapper.findComponent(Overview).exists()).toBe(false)
  })
  it('scopes the overview and timeline to the current user', async () => {
    useUserStore().setUserData(new User({ uid: 'user-123' }))
    const wrapper = await render()
    expect(wrapper.getComponent(Overview).props('listFilters')).toEqual([
      { type: 'collection', q: 'user-123*' }
    ])
    expect(wrapper.findComponent({ name: 'SearchFacetTimeline' }).props('filters')).toEqual([
      { type: 'collection', q: 'user-123*' }
    ])
  })
})
