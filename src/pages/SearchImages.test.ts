import { flushPromises, shallowMount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { LocationQueryRaw } from 'vue-router'
import { nextTick, type App } from 'vue'
import SearchImages from './SearchImages.vue'
import FilterFactory from '@/models/FilterFactory'
import { serializeFilters } from '@/logic/filters'
import type { Filter } from '@/models'

const { findImages, findFacets, getImage, embedText, userStore } = vi.hoisted(() => ({
  embedText: vi.fn(),
  userStore: { userData: undefined as object | undefined },
  findImages: vi.fn(),
  findFacets: vi.fn(),
  getImage: vi.fn()
}))

vi.mock('@/services', () => ({
  images: { find: findImages, get: getImage },
  searchFacetsImages: { find: findFacets },
  embedderTextTool: { create: embedText }
}))
vi.mock('@/stores/user', () => ({ useUserStore: () => userStore }))
vi.mock('@/components/modules/SearchSidebar.vue', () => ({
  default: { name: 'SearchSidebar', template: '<div />' }
}))
vi.mock('@/components/modules/FilterImageUpload.vue', () => ({ default: {} }))
vi.mock('@/components/modules/SearchResultsImageItem.vue', () => ({ default: {} }))
vi.mock('@/components/modules/SearchResultsSummary.vue', () => ({ default: {} }))
vi.mock('@/components/images/ImageContentItem.vue', () => ({ default: {} }))

function response(total = 100, offset = 0, limit = 12) {
  return { data: [], pagination: { total, offset, limit } }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(done => {
    resolve = done
  })
  return { promise, resolve }
}

async function mountSearch(query: LocationQueryRaw = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: SearchImages }]
  })
  await router.push({ path: '/', query })
  const wrapper = shallowMount(SearchImages, {
    global: {
      plugins: [
        router,
        (app: App) => {
          Object.assign(app.config.globalProperties, { $t: (key: string) => key })
        }
      ],
      renderStubDefaultSlot: true,
      stubs: {
        'i-layout': { template: '<div><slot /></div>' },
        SearchSidebar: {
          template: '<div><slot name="header" :focusHandler="() => {}" /><slot /></div>'
        },
        Autocomplete: {
          name: 'Autocomplete',
          props: [
            'allowedSuggestionTypes',
            'availableSearchModes',
            'enableModeSwitch',
            'filters',
            'keywordPlaceholder',
            'keywordTypes',
            'withoutExplorer',
            'searchMode'
          ],
          methods: { focus() {} },
          template: '<div><slot name="hint" /></div>'
        },
        'i-layout-section': { template: '<div><slot name="header" /><slot /></div>' },
        PageNavbarHeading: { template: '<div><slot name="actions" /></div>' },
        'b-button': {
          props: ['disabled'],
          template: '<button :disabled="disabled"><slot /></button>'
        },
        'b-navbar': true,
        'b-navbar-nav': true,
        'b-form-group': true,
        'b-form-checkbox': true,
        'i-dropdown': true
      }
    }
  })
  const button = () => wrapper.findAll('button').find(b => b.text() === 'actions.loadRandomPage')!
  return { wrapper, router, button }
}

const mounted: Awaited<ReturnType<typeof mountSearch>>[] = []
async function setup(query: LocationQueryRaw = {}) {
  const result = await mountSearch(query)
  mounted.push(result)
  return result
}

beforeEach(() => {
  vi.resetAllMocks()
  userStore.userData = undefined
  vi.spyOn(Math, 'random').mockReturnValue(0.25)
  findImages.mockImplementation(({ query }) =>
    Promise.resolve(response(100, query.offset, query.limit))
  )
  findFacets.mockResolvedValue({ data: [] })
  getImage.mockResolvedValue({ id: 'image-1' })
})

afterEach(() => {
  mounted.splice(0).forEach(({ wrapper }) => wrapper.unmount())
  vi.restoreAllMocks()
})

describe('SearchImages pagination', () => {
  it.each([undefined, 'garbage', '0', '-2', '2abc', '1.5'])(
    'starts on the first page for p=%s',
    async p => {
      const { router } = await setup({ p })
      await flushPromises()
      expect(findImages).toHaveBeenCalledExactlyOnceWith({
        query: { filters: serializeFilters([]), order_by: '-date', limit: 12, offset: 0 }
      })
      expect(router.currentRoute.value.query.p).toBe('1')
    }
  )

  it('preserves positive page links', async () => {
    await setup({ p: '3', limit: '12' })
    await flushPromises()
    expect(findImages).toHaveBeenCalledTimes(1)
    expect(findImages.mock.calls[0][0].query.offset).toBe(24)
  })

  it('disables random loading until a positive total has loaded', async () => {
    const pending = deferred<ReturnType<typeof response>>()
    findImages.mockReturnValueOnce(pending.promise)
    const { wrapper, button } = await setup()
    expect(button().attributes('disabled')).toBeDefined()
    await (wrapper.vm as unknown as { loadRandomPage(): Promise<void> }).loadRandomPage()
    expect(findImages).toHaveBeenCalledTimes(1)

    pending.resolve(response(1))
    await flushPromises()
    expect(button().attributes('disabled')).toBeUndefined()
  })

  it('keeps the action disabled for zero results and guards the handler', async () => {
    findImages.mockResolvedValue(response(0))
    const { wrapper, button, router } = await setup()
    await flushPromises()
    expect(button().attributes('disabled')).toBeDefined()
    await (wrapper.vm as unknown as { loadRandomPage(): Promise<void> }).loadRandomPage()
    expect(findImages).toHaveBeenCalledTimes(1)
    expect(router.currentRoute.value.query.p).toBe('1')
  })

  it('loads random pages only on clicks, synchronizes the URL, and supports repeat clicks', async () => {
    const { button, router, wrapper } = await setup({ similarTo: 'image-1', orderBy: 'date' })
    const filters = [FilterFactory.create({ type: 'isFront' })]
    await wrapper.setProps({ filtersWithItems: filters })
    await flushPromises()
    findImages.mockClear()

    await button().trigger('click')
    await flushPromises()
    expect(findImages).toHaveBeenCalledExactlyOnceWith({
      query: {
        filters: serializeFilters(filters),
        limit: 12,
        offset: 24,
        similar_to_image_id: 'image-1'
      }
    })
    expect(router.currentRoute.value.query.p).toBe('3')
    expect(wrapper.findComponent({ name: 'Pagination' }).props('currentPage')).toBe(3)

    await button().trigger('click')
    await flushPromises()
    expect(findImages).toHaveBeenCalledTimes(2)
    expect(findImages.mock.calls[1][0].query.offset).toBe(24)

    await router.push({ query: { ...router.currentRoute.value.query, p: '2' } })
    await flushPromises()
    expect(findImages).toHaveBeenCalledTimes(3)
    expect(findImages.mock.calls[2][0].query.offset).toBe(12)
  })

  it('allows another random click when the returned page is page one', async () => {
    const { button } = await setup()
    await flushPromises()
    vi.mocked(Math.random).mockReturnValue(0)
    await button().trigger('click')
    await flushPromises()
    await button().trigger('click')
    await flushPromises()
    expect(findImages).toHaveBeenCalledTimes(3)
    expect(findImages.mock.calls.slice(1).every(([{ query }]) => query.offset === 0)).toBe(true)
  })

  it.each([
    { total: 1, limit: 12, random: 0.99, offset: 0 },
    { total: 25, limit: 12, random: 0.99, offset: 24 },
    { total: 100, limit: 20, random: 0.99, offset: 80 },
    { total: 100, limit: 20, random: 0, offset: 0 }
  ])(
    'calculates an in-range random offset from $total items and limit $limit',
    async ({ total, limit, random, offset }) => {
      findImages.mockImplementation(({ query }) =>
        Promise.resolve(response(total, query.offset, query.limit))
      )
      vi.mocked(Math.random).mockReturnValue(random)
      const { button, router } = await setup({ limit: String(limit) })
      await flushPromises()
      await button().trigger('click')
      await flushPromises()
      expect(findImages).toHaveBeenCalledTimes(2)
      expect(findImages.mock.calls[1][0].query).toMatchObject({ limit, offset })
      expect(router.currentRoute.value.query.p).toBe(String(offset / limit + 1))
    }
  )

  it.each(['add', 'remove', 'edit'])(
    'resets to page one before fetching when filters %s',
    async change => {
      const { wrapper, router } = await setup({ p: '4' })
      const original = [FilterFactory.create({ type: 'title', q: 'original' })]
      await wrapper.setProps({ filtersWithItems: original })
      await flushPromises()
      await router.push({ query: { p: '4' } })
      await flushPromises()
      findImages.mockClear()

      const updated =
        change === 'remove'
          ? []
          : change === 'edit'
            ? [FilterFactory.create({ type: 'title', q: 'updated' })]
            : original.concat(FilterFactory.create({ type: 'isFront' }))
      await wrapper.setProps({ filtersWithItems: updated })
      await flushPromises()
      expect(findImages).toHaveBeenCalledExactlyOnceWith({
        query: { filters: serializeFilters(updated), order_by: '-date', limit: 12, offset: 0 }
      })
      expect(router.currentRoute.value.query.p).toBe('1')
    }
  )

  it('prevents additional random requests while a random page is loading', async () => {
    const { wrapper, button } = await setup()
    await flushPromises()
    const pending = deferred<ReturnType<typeof response>>()
    findImages.mockReturnValueOnce(pending.promise)
    await button().trigger('click')
    expect(button().attributes('disabled')).toBeDefined()
    await (wrapper.vm as unknown as { loadRandomPage(): Promise<void> }).loadRandomPage()
    expect(findImages).toHaveBeenCalledTimes(2)
    pending.resolve(response(100, 24))
    await flushPromises()
    expect(button().attributes('disabled')).toBeUndefined()
    expect(findImages).toHaveBeenCalledTimes(2)
  })

  it('disables random loading while a new search is pending', async () => {
    const { wrapper, button } = await setup()
    await flushPromises()
    const pending = deferred<ReturnType<typeof response>>()
    findImages.mockReturnValueOnce(pending.promise)
    await wrapper.setProps({ filtersWithItems: [FilterFactory.create({ type: 'isFront' })] })
    expect(button().attributes('disabled')).toBeDefined()
    await (wrapper.vm as unknown as { loadRandomPage(): Promise<void> }).loadRandomPage()
    expect(findImages).toHaveBeenCalledTimes(2)
    expect(findImages.mock.calls[1][0].query.offset).toBe(0)
    pending.resolve(response(0))
    await flushPromises()
    expect(button().attributes('disabled')).toBeDefined()
  })

  it('ignores a stale random response after a newer search has started', async () => {
    const { button, router } = await setup()
    await flushPromises()
    const pendingRandom = deferred<ReturnType<typeof response>>()
    const pendingSearch = deferred<ReturnType<typeof response>>()
    findImages.mockReturnValueOnce(pendingRandom.promise).mockReturnValueOnce(pendingSearch.promise)
    await button().trigger('click')
    await router.push({ query: { p: '2' } })
    await nextTick()
    pendingRandom.resolve(response(100, 48))
    await flushPromises()
    expect(router.currentRoute.value.query.p).toBe('2')
    expect(button().attributes('disabled')).toBeDefined()
    pendingSearch.resolve(response(100, 12))
    await flushPromises()
    expect(button().attributes('disabled')).toBeUndefined()
  })
})

describe('SearchImages similarity model', () => {
  const embeddings = ['openclip-768:b3BlbmNsaXA=', 'dinov2-1024:ZGlubw==', 'siglip2-768:c2lnbGlw']

  it.each([undefined, 'dinov2-1024', 'unknown'])(
    'lets the API compare the images for similarityModel=%s',
    async similarityModel => {
      await setup({ similarTo: 'image-1', similarityModel })
      await flushPromises()
      expect(findImages).toHaveBeenCalledExactlyOnceWith({
        query: {
          filters: serializeFilters([]),
          limit: 12,
          offset: 0,
          similar_to_image_id: 'image-1'
        }
      })
    }
  )

  it.each([
    ['openclip-768', embeddings[0]],
    ['siglip2-768', embeddings[2]]
  ])('searches with the %s embedding of the image', async (similarityModel, embedding) => {
    getImage.mockResolvedValue({ id: 'image-1', embeddings })
    const { wrapper } = await setup({ similarTo: 'image-1', similarityModel })
    const isFront = FilterFactory.create({ type: 'isFront' })
    await wrapper.setProps({ filtersWithItems: [isFront] })
    await flushPromises()
    expect(getImage).toHaveBeenCalledWith('image-1', { query: { include_embeddings: true } })
    expect(findImages).toHaveBeenLastCalledWith({
      query: {
        filters: serializeFilters([
          isFront,
          FilterFactory.create({ type: 'embedding', q: `${embedding}:12` })
        ]),
        limit: 12,
        offset: 0
      }
    })
    // The facets describe the search filters only.
    expect(findFacets.mock.calls.at(-1)![0].query.filters).toBe(serializeFilters([isFront]))
  })

  it('explains that nothing was found if the image has no embedding for the model', async () => {
    getImage.mockResolvedValue({ id: 'image-1', embeddings: [embeddings[1]] })
    const { wrapper, router } = await setup({
      similarTo: 'image-1',
      similarityModel: 'siglip2-768'
    })
    await flushPromises()
    expect(findImages).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('no_similar_images')

    await router.push({ query: { similarTo: 'image-1' } })
    await flushPromises()
    expect(findImages).toHaveBeenCalledTimes(1)
    expect(wrapper.text()).not.toContain('no_similar_images')
  })
})

describe('SearchImages similar images button', () => {
  const title = FilterFactory.create({ type: 'title', q: 'Jeep' })
  const mediaSource = FilterFactory.create({ type: 'mediaSource', q: ['luxwort'] })
  const topic = FilterFactory.create({ type: 'topic', q: ['topic-1'] })

  async function clickSimilar(filters: ReturnType<typeof FilterFactory.create>[]) {
    findImages.mockResolvedValue({ ...response(1), data: [{ id: 'image-2' }] })
    const sq = serializeFilters(filters)
    const { wrapper, router } = await setup({ sq })
    await wrapper.setProps({ filters, filtersWithItems: filters })
    await flushPromises()
    const push = vi.spyOn(router, 'push')
    await wrapper
      .findAll('button')
      .find(button => button.text() === 'actions.getSimilarImages')!
      .trigger('click')
    await flushPromises()
    return { query: () => router.currentRoute.value.query, router, push, sq }
  }

  it('removes the caption query and keeps the other filters', async () => {
    // topics are not supported here, but still apply to the other search pages
    const { query, push } = await clickSimilar([mediaSource, title, topic])
    expect(query()).toMatchObject({
      similarTo: 'image-2',
      p: '1',
      sq: serializeFilters([mediaSource, topic])
    })
    expect(push.mock.calls[0][0]).toMatchObject({
      query: { similarTo: 'image-2', sq: serializeFilters([mediaSource, topic]) }
    })
  })

  it('does not change the filters without a caption query', async () => {
    const { query, sq } = await clickSimilar([mediaSource])
    expect(query()).toMatchObject({ similarTo: 'image-2', sq })
  })
})

describe('SearchImages search input', () => {
  const autocomplete = (wrapper: VueWrapper) => wrapper.findComponent({ name: 'Autocomplete' })

  it('configures the autocomplete for captions and descriptions only', async () => {
    const { wrapper } = await setup()
    const input = autocomplete(wrapper)
    expect(input.props('keywordPlaceholder')).toBe('search_captions')
    expect(input.props('availableSearchModes')).toEqual(['keyword', 'semantic'])
    expect(input.props('allowedSuggestionTypes')).toEqual(['newspaper', 'daterange'])
    expect(input.props('keywordTypes')).toEqual(['title'])
  })

  it('adds the caption filter to the other filters', async () => {
    const { wrapper } = await setup()
    const isFront = FilterFactory.create({ type: 'isFront' })
    await wrapper.setProps({ filtersWithItems: [isFront] })
    autocomplete(wrapper).vm.$emit(
      'submit',
      FilterFactory.create({ type: 'title', q: ['Jeep'], op: 'OR', context: 'include' })
    )
    const [[filters]] = wrapper.emitted('filters-changed')!.slice(-1) as [Filter[]][]
    expect(filters.map(({ type }) => type)).toEqual(['isFront', 'title'])
    expect(filters[1].q).toEqual(['Jeep'])
  })

  it('replaces the previous caption filter', async () => {
    const { wrapper } = await setup()
    const isFront = FilterFactory.create({ type: 'isFront' })
    await wrapper.setProps({
      filtersWithItems: [isFront, FilterFactory.create({ type: 'title', q: 'old' })]
    })
    autocomplete(wrapper).vm.$emit('submit', FilterFactory.create({ type: 'title', q: 'new' }))
    const [[filters]] = wrapper.emitted('filters-changed')!.slice(-1) as [Filter[]][]
    expect(filters.map(({ type }) => type)).toEqual(['isFront', 'title'])
    expect(filters[1].q).toEqual(['new'])
  })

  it('explains the description search only in semantic mode', async () => {
    userStore.userData = { username: 'reader' }
    const { wrapper } = await setup()
    await flushPromises()
    const hint = () => wrapper.find('p.text-muted')
    expect(hint().exists()).toBe(false)
    autocomplete(wrapper).vm.$emit('update:searchMode', 'semantic')
    await flushPromises()
    expect(hint().text()).toBe('description_hint')
  })

  it('searches for the description in semantic mode', async () => {
    userStore.userData = { username: 'reader' }
    const { wrapper, router } = await setup()
    await flushPromises()
    autocomplete(wrapper).vm.$emit('submit-semantic', 'a crowd in front of a train station')
    await flushPromises()
    expect(router.currentRoute.value.query.description).toBe('a crowd in front of a train station')
  })
})

describe('SearchImages description', () => {
  const description = 'a crowd in front of a train station'

  beforeEach(() => {
    userStore.userData = { username: 'reader' }
    embedText.mockImplementation(({ model }) => Promise.resolve({ embedding: `${model}:AAAA` }))
  })

  it.each([
    [undefined, 'siglip2-768'],
    ['openclip-768', 'openclip-768'],
    // only for images
    ['dinov2-1024', 'siglip2-768']
  ])('finds images for similarityModel=%s with %s', async (similarityModel, model) => {
    const { wrapper } = await setup({ description, similarityModel })
    const isFront = FilterFactory.create({ type: 'isFront' })
    await wrapper.setProps({ filtersWithItems: [isFront] })
    await flushPromises()

    expect(embedText).toHaveBeenCalledWith({ searchTarget: 'multimodal', model, text: description })
    expect(findImages).toHaveBeenLastCalledWith({
      query: {
        filters: serializeFilters([
          isFront,
          FilterFactory.create({ type: 'embedding', q: `${model}:AAAA:50` })
        ]),
        limit: 12,
        offset: 0
      }
    })
    // The facets describe the search filters only.
    expect(findFacets.mock.calls.at(-1)![0].query.filters).toBe(serializeFilters([isFront]))
  })

  it('prepares the description once for all pages', async () => {
    const { router } = await setup({ description })
    await flushPromises()
    await router.push({ query: { description, p: '2' } })
    await flushPromises()
    expect(findImages.mock.calls.at(-1)![0].query.offset).toBe(12)
    expect(embedText).toHaveBeenCalledTimes(1)
  })

  it('replaces the image to compare with', async () => {
    const { wrapper, router } = await setup({
      similarTo: 'image-1',
      similarityModel: 'dinov2-1024'
    })
    await flushPromises()
    // the field is in the sidebar, which is mocked
    ;(wrapper.vm as unknown as { description: string }).description = description
    await flushPromises()
    const { query } = router.currentRoute.value
    expect(query.description).toBe(description)
    expect(query.similarTo ?? null).toBeNull()
    expect(query.similarityModel ?? null).toBeNull()
  })

  it('is replaced by an image to compare with', async () => {
    findImages.mockResolvedValue({ ...response(1), data: [{ id: 'image-2' }] })
    const { wrapper, router } = await setup({ description, similarityModel: 'openclip-768' })
    await flushPromises()
    await wrapper
      .findAll('button')
      .find(button => button.text() === 'actions.getSimilarImages')!
      .trigger('click')
    await flushPromises()
    const { query } = router.currentRoute.value
    expect(query.similarTo).toBe('image-2')
    expect(query.description ?? null).toBeNull()
    expect(query.similarityModel ?? null).toBeNull()
  })

  it('asks guests to log in instead of showing unrelated images', async () => {
    userStore.userData = undefined
    const { wrapper } = await setup({ description })
    await flushPromises()
    expect(embedText).not.toHaveBeenCalled()
    expect(findImages).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toBe('description_login')
  })

  it('says so when the description could not be processed', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    embedText.mockRejectedValue(new Error('Service unavailable'))
    const { wrapper } = await setup({ description })
    await flushPromises()
    expect(findImages).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toBe('description_failed')
  })
})
