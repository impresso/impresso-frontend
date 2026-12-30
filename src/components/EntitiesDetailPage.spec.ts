import { flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import EntitiesDetailPage from './EntitiesDetailPage.vue'
import { contentItems, mentions, searchFacets } from '@/services'

vi.mock('@/services', () => ({
  entities: {
    get: vi.fn().mockResolvedValue({
      id: 'Q90',
      name: 'Paris',
      type: 'location',
      countItems: 12,
      countMentions: 34
    })
  },
  contentItems: { find: vi.fn().mockResolvedValue({ data: [], pagination: { total: 0 } }) },
  mentions: { find: vi.fn() },
  searchFacets: {
    find: vi.fn().mockResolvedValue({ data: [] }),
    get: vi.fn().mockResolvedValue({ buckets: [] })
  }
}))
vi.mock('@/models/ImpressoMetadata', () => ({ getImpressoMetadata: () => ({}) }))

const slots = { template: '<div><slot name="header" /><slot name="tabs-end" /><slot /></div>' }

const mountPage = async (tab?: string) => {
  const wrapper = shallowMount(EntitiesDetailPage, {
    global: {
      stubs: {
        ILayoutSection: slots,
        BTabs: slots,
        BNavItem: { template: '<a class="tab"><slot /></a>' }
      },
      mocks: {
        $t: (key: string) => key,
        $n: String,
        $route: { params: { entity_id: 'Q90' }, query: { tab } }
      }
    }
  })
  await flushPromises()
  return wrapper
}

describe('EntitiesDetailPage tabs', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('shows no mentions tab', async () => {
    const wrapper = await mountPage()
    expect(wrapper.findAll('.tab').map(tab => tab.text())).toEqual([
      'tabs.overview',
      'tabs.contentItems'
    ])
  })

  it('opens the overview for old links with tab=mentions', async () => {
    const wrapper = await mountPage('mentions')
    expect(wrapper.find('.tab.active').text()).toBe('tabs.overview')
    expect(searchFacets.find).toHaveBeenCalled()
    expect(mentions.find).not.toHaveBeenCalled()
  })

  it('still opens the content items tab', async () => {
    const wrapper = await mountPage('content-items')
    expect(wrapper.find('.tab.active').text()).toBe('tabs.contentItems')
    expect(contentItems.find).toHaveBeenCalled()
  })
})
