import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { deserializeFilters, serializeFilters } from '@/logic/filters'
import ClusterItem from '@/components/modules/lists/ClusterItem.vue'
import TextReusePassageItem from '@/components/modules/lists/TextReusePassageItem.vue'
import CompareModal from '@/components/CompareTextReusePassageModal.vue'
import TextReuseCluster from '@/models/TextReuseCluster'

vi.mock('@/services', () => ({}))
const cluster = new TextReuseCluster({
  id: 'tr-all-v1-24-c94489550979',
  clusterSize: 5,
  textSampleArticle: { id: 'IMP-2017-12-15-a-i0104' }
})
const passage = { id: 'sample', content: 'Sample text', size: 2, textReuseCluster: cluster }

async function setup() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        name: 'textReusePassages',
        path: '/text-reuse/passages',
        component: { template: '<div />' }
      }
    ]
  })
  await router.push({
    name: 'textReusePassages',
    query: { p: '4', sq: serializeFilters([{ type: 'string', q: 'grippe' }]), sort: 'date' }
  })
  const global = {
    plugins: [router],
    mocks: { $t: (key: string) => key, $n: String },
    stubs: {
      'b-button': true,
      ClusterPassagesLink: false,
      RouterLink: false,
      ContentItemIdLabel: false,
      Modal: { template: '<div><slot /></div>' },
      TextReusePassageMonitor: { template: '<div><slot name="cluster" /></div>' }
    }
  }
  const checkRoute = async () => {
    await flushPromises()
    const { name, query } = router.currentRoute.value
    expect(name).toBe('textReusePassages')
    expect(query).toEqual({ p: '1', sq: expect.any(String) })
    expect(deserializeFilters(String(query.sq))).toEqual([
      { type: 'textReuseCluster', context: 'include', q: cluster.id }
    ])
  }
  return { global, checkRoute }
}

describe('show all passages in a cluster', () => {
  afterEach(() => vi.unstubAllGlobals())
  it.each(['passage', 'cluster'])(
    'replaces the query with the full cluster ID from the %s card',
    async kind => {
      const { global, checkRoute } = await setup()
      const wrapper =
        kind === 'passage'
          ? shallowMount(TextReusePassageItem, { global, props: { item: passage } })
          : shallowMount(ClusterItem, { global, props: { item: cluster } })
      await wrapper.get('a').trigger('click')
      await checkRoute()
    }
  )
  it('hides the link when passage actions are suppressed', async () => {
    const { global } = await setup()
    const wrapper = shallowMount(TextReusePassageItem, {
      global,
      props: { item: passage, hideCompareButton: true }
    })
    expect(wrapper.find('a').exists()).toBe(false)
  })
  it('copies the full ID and dismisses the comparison when following the link', async () => {
    const { global, checkRoute } = await setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const wrapper = shallowMount(CompareModal, {
      global,
      props: { item: passage, isVisible: true }
    })
    await wrapper.get('.ContentItemIdLabel').trigger('click')
    expect(writeText).toHaveBeenCalledWith(cluster.id)
    expect(wrapper.emitted('dismiss')).toBeUndefined()
    await wrapper.get('a').trigger('click')
    await checkRoute()
    expect(wrapper.emitted('dismiss')).toHaveLength(1)
  })
})
