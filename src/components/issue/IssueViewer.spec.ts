import { flushPromises, shallowMount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import OpenSeadragonArticleViewer from '@/components/modules/OpenSeadragonArticleViewer.vue'
import { contentItems, issues } from '@/services'
import IssueViewer from './IssueViewer.vue'

vi.mock('@/services', () => ({
  contentItems: { get: vi.fn(), find: vi.fn() },
  issues: { get: vi.fn() }
}))

const issueId = 'IMP-2018-01-22-a'

const mountViewer = async (query: string) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/issue/:issue_id/viewer', component: IssueViewer }]
  })
  await router.push(`/issue/${issueId}/viewer${query}`)
  const wrapper = shallowMount(IssueViewer, {
    global: { plugins: [router], mocks: { $t: (key: string) => key } }
  })
  await flushPromises()
  return {
    router,
    pageIndex: () =>
      wrapper.findComponent(OpenSeadragonArticleViewer).props('defaultCurrentPageIndex')
  }
}

describe('IssueViewer', () => {
  beforeEach(() => {
    vi.mocked(issues.get).mockResolvedValue({
      id: issueId,
      pages: [1, 2, 3, 4].map(num => ({
        uid: `${issueId}-p000${num}`,
        num,
        iiif: `https://iiif.example.org/${num}/info.json`
      }))
    } as never)
    vi.mocked(contentItems.find).mockResolvedValue({ data: [] } as never)
    vi.mocked(contentItems.get).mockImplementation((async (id: string) => ({
      id,
      facsimile: { pages: [{ number: 3 }, { number: 4 }] }
    })) as never)
  })

  it.each([
    ['opens the first page without a content item', '', 0],
    ['opens the page of the content item when the link has no page', '?contentItemId=i0205', 2],
    ['does the same for older links', '?articleId=i0205', 2],
    ['keeps the page of the link', '?contentItemId=i0205&p=4', 3],
    ['keeps a page of the link without the content item', '?contentItemId=i0205&p=1', 0]
  ])('%s', async (_name, query, expected) => {
    const { pageIndex } = await mountViewer(query)
    expect(pageIndex()).toBe(expected)
  })

  it('stays on the first page when the page of the content item is unknown', async () => {
    vi.mocked(contentItems.get).mockResolvedValue({ id: `${issueId}-i0205` } as never)
    const { pageIndex, router } = await mountViewer('?contentItemId=i0205')
    expect(pageIndex()).toBe(0)
    expect(router.currentRoute.value.query.p).toBeUndefined()
  })
})
