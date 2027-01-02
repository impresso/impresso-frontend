import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PassageDetailsPanel from '@/components/modules/textReuse/PassageDetailsPanel.vue'
import Newspaper from '@/models/Newspaper'
import router from '@/router'
import { mediaSources } from '@/services'
import { useSelectionMonitorStore } from '@/stores/selectionMonitor'
import TextReusePassageItemLabel from './TextReusePassageItemLabel.vue'

// The router loads the services, which would open a socket to the API.
vi.mock('socket.io-client', () => ({
  default: () => ({ on: vi.fn(), emit: vi.fn(), io: { engine: {} } })
}))

const item = {
  title: 'A passage',
  article: { id: 'NZZ-1953-02-12-a-i0012' },
  issue: { id: 'NZZ-1953-02-12-a' },
  newspaper: { id: 'NZZ', name: 'Neue Zürcher Zeitung' },
  date: new Date('1953-02-12'),
  pageNumbers: [2]
}

// The application's own router, so that a link to a removed route fails here.
const global = {
  plugins: [router, createPinia()],
  stubs: { LazyOpenSeadragonArticlePageViewer: true },
  mocks: { $t: (key: string) => key, $d: (value: Date) => value.toISOString() }
}

const detailsLink = (wrapper: ReturnType<typeof mount>) => wrapper.find('button.ItemSelector')

const viewerLink = /\/issue\/NZZ-1953-02-12-a\/viewer\?contentItemId=i0012&p=2$/

describe('TextReusePassageItemLabel', () => {
  const mountLabel = (newspaper?: { id: string; name?: string }, article = item.article) =>
    mount(TextReusePassageItemLabel, { props: { item: { ...item, newspaper, article } }, global })

  afterEach(() => vi.restoreAllMocks())

  it('links the title to the content item in the issue viewer', () => {
    expect(mountLabel(item.newspaper).find('h3 a').attributes('href')).toMatch(viewerLink)
  })

  it('leaves out an unknown page', () => {
    const wrapper = mount(TextReusePassageItemLabel, {
      props: { item: { ...item, pageNumbers: [] } },
      global
    })
    expect(wrapper.find('h3 a').attributes('href')).toMatch(/\/viewer\?contentItemId=i0012$/)
    expect(wrapper.text()).not.toContain('–')
  })

  it('opens the details from the name sent with the passage without loading the media source', async () => {
    const get = vi.spyOn(mediaSources, 'get')
    const link = detailsLink(mountLabel(item.newspaper))
    expect(link.text()).toBe('Neue Zürcher Zeitung')
    await link.trigger('click')
    expect(useSelectionMonitorStore()).toMatchObject({
      isActive: true,
      type: 'newspaper',
      item: { id: 'NZZ', name: 'Neue Zürcher Zeitung' }
    })
    expect(get).not.toHaveBeenCalled()
  })

  it('loads a missing name once for all labels, showing the id meanwhile', async () => {
    const get = vi
      .spyOn(mediaSources, 'get')
      .mockResolvedValue({ id: 'IMP', name: "L'Impartial" } as never)
    const labels = [mountLabel({ id: 'IMP' }), mountLabel({ id: 'IMP' })]
    expect(labels.map(label => detailsLink(label).text())).toEqual(['IMP', 'IMP'])
    await flushPromises()
    expect(labels.map(label => detailsLink(label).text())).toEqual(["L'Impartial", "L'Impartial"])
    expect(get).toHaveBeenCalledOnce()
    expect(get).toHaveBeenCalledWith('IMP')
  })

  it('keeps the id from the content item when the media source cannot be loaded', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(mediaSources, 'get').mockRejectedValue(new Error('Not found'))
    const wrapper = mountLabel(undefined, { id: 'GDL-1953-02-12-a-i0012' })
    await flushPromises()
    expect(detailsLink(wrapper).text()).toBe('GDL')
  })
})

describe('PassageDetailsPanel', () => {
  it.each([
    ['Neue Zürcher Zeitung', 'Neue Zürcher Zeitung'],
    ['', 'NZZ']
  ])('opens the details of the newspaper named "%s"', async (name, expected) => {
    const wrapper = mount(PassageDetailsPanel, {
      props: {
        passage: {
          title: 'A passage',
          content: 'Text',
          articleId: 'NZZ-1953-02-12-a-i0012',
          date: '1953-02-12',
          pageNumbers: [2],
          pageRegions: []
        },
        newspaper: new Newspaper({ id: 'NZZ', name }),
        iiifUrl: ''
      },
      global
    })
    const link = detailsLink(wrapper)
    expect(link.text()).toBe(expected)
    await link.trigger('click')
    expect(useSelectionMonitorStore()).toMatchObject({ type: 'newspaper', item: { id: 'NZZ' } })
    expect(wrapper.find('h2 a').attributes('href')).toMatch(viewerLink)
  })
})
