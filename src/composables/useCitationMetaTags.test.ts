import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import type { ContentItem } from '@/models/generated/canonical/contentItem'
import { useCitationMetaTags } from './useCitationMetaTags'

vi.mock('@/logic/citationData', () => ({
  buildCitationData: vi.fn(async (item: ContentItem) => ({
    id: item.id,
    title: item.text?.title,
    mediaName: 'Gazette de Lausanne',
    partnerName: 'Le Temps archives',
    date: new Date('1900-01-02T00:00:00Z'),
    pages: [3],
    url: `https://impresso-project.ch/app/content-item/${item.id}`,
    isBroadcast: false,
    accessDate: new Date('2026-12-23T00:00:00Z')
  }))
}))

const makeItem = (id: string, title: string) => ({ id, text: { title } }) as unknown as ContentItem

const mountWith = (item: ReturnType<typeof ref<ContentItem | null>>) =>
  mount(
    defineComponent({
      setup() {
        useCitationMetaTags(item)
        return () => h('div')
      }
    })
  )

const metaContent = (name: string) =>
  document.head.querySelector(`meta[name="${name}"]`)?.getAttribute('content')

describe('useCitationMetaTags', () => {
  afterEach(() => {
    document.head.innerHTML = ''
  })

  it('adds citation tags, replaces them on change and notifies Zotero', async () => {
    const onZoteroUpdate = vi.fn()
    document.addEventListener('ZoteroItemUpdated', onZoteroUpdate)
    const item = ref<ContentItem | null>(makeItem('GDL-1900-01-02-a-i0001', 'First'))
    const wrapper = mountWith(item)
    await flushPromises()

    expect(metaContent('citation_title')).toBe('First')
    expect(metaContent('z.itemType')).toBe('newspaperArticle')
    expect(metaContent('z.publicationTitle')).toBe('Gazette de Lausanne')
    expect(onZoteroUpdate).toHaveBeenCalledTimes(1)

    item.value = makeItem('GDL-1900-01-02-a-i0002', 'Second')
    await nextTick()
    await flushPromises()
    expect(document.head.querySelectorAll('meta[name="citation_title"]')).toHaveLength(1)
    expect(metaContent('citation_title')).toBe('Second')

    item.value = null
    await nextTick()
    await flushPromises()
    expect(document.head.querySelectorAll('meta[data-impresso-citation]')).toHaveLength(0)

    wrapper.unmount()
    document.removeEventListener('ZoteroItemUpdated', onZoteroUpdate)
  })

  it('removes the tags when the page is left', async () => {
    const wrapper = mountWith(ref<ContentItem | null>(makeItem('GDL-1900-01-02-a-i0001', 'First')))
    await flushPromises()
    expect(document.head.querySelectorAll('meta[data-impresso-citation]').length).toBeGreaterThan(0)

    wrapper.unmount()
    expect(document.head.querySelectorAll('meta[data-impresso-citation]')).toHaveLength(0)
  })
})
