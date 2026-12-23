import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PassageDetailsPanel from '@/components/modules/textReuse/PassageDetailsPanel.vue'
import Newspaper from '@/models/Newspaper'
import router from '@/router'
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

const mediaSourceLink = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll('a').find(a => a.attributes('href')?.includes('/media-source/'))

describe('TextReusePassageItemLabel', () => {
  afterEach(() => {
    delete (window as any).impressoNewspapers
  })

  it.each([
    ['the name sent with the passage', item.newspaper, {}, 'Neue Zürcher Zeitung'],
    ['the cached name', { id: 'NZZ' }, { NZZ: { name: 'Cached NZZ' } }, 'Cached NZZ'],
    ['the id when no name is known', { id: 'NZZ' }, {}, 'NZZ'],
    ['the id from the content item when there is no newspaper', undefined, {}, 'NZZ']
  ])('links to the media source page with %s', (_, newspaper, cache, expected) => {
    ;(window as any).impressoNewspapers = cache
    const wrapper = mount(TextReusePassageItemLabel, {
      props: { item: { ...item, newspaper } },
      global
    })
    const link = mediaSourceLink(wrapper)
    expect(link?.text()).toBe(expected)
    expect(link?.attributes('href')).toMatch(/\/media-source\/NZZ\/?$/)
  })
})

describe('PassageDetailsPanel', () => {
  it.each([
    ['Neue Zürcher Zeitung', 'Neue Zürcher Zeitung'],
    ['', 'NZZ']
  ])('links the newspaper named "%s" to its media source page', (name, expected) => {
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
    const link = mediaSourceLink(wrapper)
    expect(link?.text()).toBe(expected)
    expect(link?.attributes('href')).toMatch(/\/media-source\/NZZ\/?$/)
  })
})
