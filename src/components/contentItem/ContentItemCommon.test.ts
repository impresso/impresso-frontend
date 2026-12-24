import { shallowMount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import AddToCollectionButton from './AddToCollectionButton.vue'
import CollectionLinks from './CollectionLinks.vue'
import ContentItemCommon from './ContentItemCommon.vue'
import type { ContentItem } from '@/models/generated/canonical/contentItem'

vi.mock('@/services', () => ({}))

const item = (id: string, collections: { id: string; title: string }[]) =>
  ({ id, meta: {}, text: {}, semanticEnrichments: { collections } }) as unknown as ContentItem

describe('ContentItemCommon collections', () => {
  it('shows a change from the menu at once, and drops it when a new item arrives', async () => {
    const wrapper = shallowMount(ContentItemCommon, {
      props: {
        contentItem: item('item-1', [{ id: 'a', title: 'A' }]),
        showCollections: true,
        enableAddToCollection: true
      },
      global: { mocks: { $t: (key: string) => key }, stubs: { RouterLink: true } }
    })
    const shown = () =>
      wrapper
        .getComponent(CollectionLinks)
        .props('collections')
        .map(c => c.id)
    const menu = () => wrapper.getComponent(AddToCollectionButton)
    expect(shown()).toEqual(['a'])

    await menu().vm.$emit('change', {
      items: [{ itemId: 'item-1', collectionIds: ['b', 'a'] }],
      collection: { id: 'b', name: 'B' }
    })
    expect(shown()).toEqual(['a', 'b'])
    // the menu gets the new state too, so a second click removes the item again
    expect(
      menu()
        .props('contentItem')
        ?.semanticEnrichments?.collections?.map(c => c.id)
    ).toEqual(['a', 'b'])
    expect(wrapper.emitted('update:contentItem')).toHaveLength(1)

    await wrapper.setProps({ contentItem: item('item-2', []) })
    expect(shown()).toEqual([])
  })
})
