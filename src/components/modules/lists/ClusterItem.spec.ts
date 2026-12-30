import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'
import TextReuseCluster from '@/models/TextReuseCluster'
import router from '@/router'
import ClusterItem from './ClusterItem.vue'

// The router loads the services, which would open a socket to the API.
vi.mock('socket.io-client', () => ({
  default: () => ({ on: vi.fn(), emit: vi.fn(), io: { engine: {} } })
}))

const passage = {
  title: 'A passage',
  content: 'Text',
  article: { id: 'NZZ-1953-02-12-a-i0012' },
  date: '1953-02-12',
  textReuseCluster: { id: 'c1', clusterSize: 2, lexicalOverlap: 90, timeDifferenceDay: 1 }
}

const titleLink = (pageNumbers?: number[]) =>
  mount(ClusterItem, {
    props: { item: TextReuseCluster.fromTextReusePassage({ ...passage, pageNumbers }) },
    global: {
      plugins: [router, createPinia()],
      stubs: { CompareTextReusePassageModal: true },
      mocks: { $t: (key: string) => key, $d: String, $n: String }
    }
  })
    .find('h3 a')
    .attributes('href')

describe('ClusterItem', () => {
  it('links the title to the page of the sample passage', () => {
    expect(titleLink([4, 5])).toMatch(/\/issue\/NZZ-1953-02-12-a\/viewer\?contentItemId=i0012&p=4$/)
  })

  it('leaves out an unknown page', () => {
    expect(titleLink()).toMatch(/\/viewer\?contentItemId=i0012$/)
  })
})
