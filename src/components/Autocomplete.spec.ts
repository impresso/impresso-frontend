import { flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'
import Autocomplete from './Autocomplete.vue'

const { collections, suggestions, userStore } = vi.hoisted(() => ({
  userStore: { user: { uid: 'reader' } as { uid: string } | null },
  collections: { find: vi.fn() },
  suggestions: { find: vi.fn() }
}))
vi.mock('@/services', () => ({ collections, suggestions }))
vi.mock('@/stores/user', () => ({ useUserStore: () => userStore }))

function deferred() {
  let resolve!: (value: unknown) => void
  const promise = new Promise(done => {
    resolve = done
  })
  return { promise, resolve }
}

function setup() {
  const wrapper = shallowMount(Autocomplete, {
    global: {
      plugins: [createPinia()],
      mocks: {
        $t: (key: string, values?: { example?: string }) =>
          [key, values?.example].filter(Boolean).join(' '),
        $d: (date: Date) => date.toISOString().slice(0, 10)
      }
    }
  })
  const input = wrapper.findComponent({ name: 'SearchInput' })
  const type = (value: string) => {
    const general = deferred()
    const personal = deferred()
    suggestions.find.mockReturnValueOnce(general.promise)
    collections.find.mockReturnValueOnce(personal.promise)
    input.vm.$emit('update:modelValue', value)
    return {
      general: async (name: string) => {
        general.resolve({ data: [{ type: 'person', item: { id: 'Q1', name }, h: name }] })
        await flushPromises()
      },
      personal: async (...titles: string[]) => {
        const data = titles.map((title, i) => ({ id: String(i), title }))
        // Repeated IDs collapse, but distinct collections may share a title.
        personal.resolve({ data: data.length ? [...data, data[0]] : [] })
        await flushPromises()
      }
    }
  }
  return { wrapper, type }
}

describe('collection suggestions', () => {
  it('skips private lookups for guests and overlong terms', async () => {
    const { wrapper } = setup()
    const input = wrapper.findComponent({ name: 'SearchInput' })
    collections.find.mockClear()
    suggestions.find.mockResolvedValue({ data: [] })
    input.vm.$emit('update:modelValue', 'a'.repeat(201))
    userStore.user = null
    input.vm.$emit('update:modelValue', 'Marie')
    await flushPromises()
    expect(collections.find).not.toHaveBeenCalled()
    userStore.user = { uid: 'reader' }
    wrapper.unmount()
  })

  it.each([true, false])('replaces prior results, general first: %s', async generalFirst => {
    const { wrapper, type } = setup()
    const previous = type('Marie')
    await previous.personal('Previous')
    await previous.general('Previous person')
    const current = type(' Marie Curie ')
    expect(collections.find).toHaveBeenLastCalledWith({ query: { term: 'Marie Curie', limit: 3 } })
    if (generalFirst) await current.general('Scientist')
    await current.personal('Archive', 'Archive')
    if (!generalFirst) await current.general('Scientist')
    expect(wrapper.text()).not.toContain('Previous')
    expect(wrapper.text()).toContain('Scientist')
    expect(wrapper.text().match(/Archive/g)).toHaveLength(2)
    wrapper.unmount()
  })

  it('ignores late responses after rapid edits, empty matches and clearing', async () => {
    const { wrapper, type } = setup()
    const stale = type('Marie')
    const current = type('Marie Curie')
    await current.personal()
    await current.general('Scientist')
    await stale.personal('Stale archive')
    await stale.general('Stale person')
    expect(wrapper.text()).toContain('Scientist')
    expect(wrapper.text()).not.toContain('Stale')
    const pending = type('Pierre')
    wrapper.findComponent({ name: 'SearchInput' }).vm.$emit('update:modelValue', '')
    await pending.personal('Stale archive')
    await pending.general('Stale person')
    wrapper.findComponent({ name: 'SearchInput' }).vm.$emit('update:modelValue', 'P')
    await flushPromises()
    expect(wrapper.text()).not.toContain('Stale')
    wrapper.unmount()
  })
})

describe('month suggestions', () => {
  it('suggests a month without waiting for the server and submits it as a filter', async () => {
    const { wrapper, type } = setup()
    type('mars')
    await flushPromises()
    const month = wrapper.findAll('.suggestion').find(row => row.text() === 'buckets.month.3')
    await month?.trigger('click')
    expect(wrapper.emitted('submit')).toEqual([
      [expect.objectContaining({ type: 'month', q: ['3'] })]
    ])
    wrapper.unmount()
  })

  it('suggests no month for a month with a year', async () => {
    const { wrapper, type } = setup()
    type('March 1910')
    await flushPromises()
    expect(wrapper.text()).not.toContain('buckets.month')
    wrapper.unmount()
  })
})

describe('date suggestions', () => {
  it('submits the suggested period as a date filter', async () => {
    const { wrapper } = setup()
    const daterange = '1910-03-01T00:00:00Z TO 1910-03-31T23:59:59Z'
    suggestions.find.mockResolvedValueOnce({ data: [{ type: 'daterange', daterange }] })
    collections.find.mockResolvedValueOnce({ data: [] })
    wrapper.findComponent({ name: 'SearchInput' }).vm.$emit('update:modelValue', 'March 1910')
    await flushPromises()
    const suggestion = wrapper.findAll('.suggestion').at(-1)
    expect(suggestion?.text()).toMatch(/^1910-03-01\s+– 1910-03-31$/)
    await suggestion?.trigger('click')
    expect(wrapper.emitted('submit')).toEqual([
      [expect.objectContaining({ type: 'daterange', q: [daterange] })]
    ])
    wrapper.unmount()
  })
})

describe('"More ..." rows', () => {
  const suggest = async (type: string) => {
    const { wrapper } = setup()
    collections.find.mockResolvedValue({ data: [] })
    suggestions.find.mockResolvedValue({ data: [{ type, item: { id: '1', name: 'A' }, h: 'A' }] })
    wrapper.findComponent({ name: 'SearchInput' }).vm.$emit('update:modelValue', ' express ')
    await flushPromises()
    return wrapper
  }

  it.each([
    ['newspaper', 'mediaSource'],
    ['topic', 'topic']
  ])('opens the explorer for %s with the typed text', async (type, initialType) => {
    const wrapper = await suggest(type)
    await wrapper.get(`[title="label.${type}.moreLikeThis"]`).trigger('click')
    expect(wrapper.emitted('openExplorer')).toEqual([[{ initialQ: 'express', initialType }]])
    wrapper.unmount()
  })

  it.each(['mention', 'newsagency', 'radiostation'])('has no row for %s', async type => {
    const wrapper = await suggest(type)
    expect(wrapper.text()).toContain(`label.${type}.title`)
    expect(wrapper.find('[title$="moreLikeThis"]').exists()).toBe(false)
    wrapper.unmount()
  })
})

describe('configuration for other searches', () => {
  const mountWith = (props: Record<string, unknown>) =>
    shallowMount(Autocomplete, {
      props,
      global: {
        plugins: [createPinia()],
        mocks: { $t: (key: string) => key, $d: (date: Date) => date.toISOString().slice(0, 10) }
      }
    })

  it('offers only the allowed suggestion types', async () => {
    collections.find.mockResolvedValue({ data: [] })
    suggestions.find.mockResolvedValue({
      data: [
        { type: 'person', item: { id: 'Q1', name: 'Marie' }, h: 'Marie' },
        { type: 'newspaper', item: { id: 'luxwort', name: 'Luxwort' }, h: 'Luxwort' }
      ]
    })
    const wrapper = mountWith({ allowedSuggestionTypes: ['newspaper', 'daterange'] })
    wrapper.findComponent({ name: 'SearchInput' }).vm.$emit('update:modelValue', 'Marie')
    await flushPromises()
    expect(wrapper.text()).toContain('label.newspaper.title')
    expect(wrapper.text()).not.toContain('label.person.title')
    expect(wrapper.text()).not.toContain('label.month.title')
    wrapper.unmount()
  })

  it('offers every suggestion type by default', async () => {
    collections.find.mockResolvedValue({ data: [] })
    suggestions.find.mockResolvedValue({
      data: [{ type: 'person', item: { id: 'Q1', name: 'Marie' }, h: 'Marie' }]
    })
    const wrapper = mountWith({})
    wrapper.findComponent({ name: 'SearchInput' }).vm.$emit('update:modelValue', 'Marie')
    await flushPromises()
    expect(wrapper.text()).toContain('label.person.title')
    wrapper.unmount()
  })

  it('replaces the placeholder only in keyword mode', async () => {
    const wrapper = mountWith({ keywordPlaceholder: 'Search in captions ...' })
    const input = () => wrapper.findComponent({ name: 'SearchInput' })
    expect(input().props('placeholder')).toBe('Search in captions ...')
    await wrapper.setProps({ searchMode: 'semantic' })
    expect(input().props('placeholder')).toBe('searchModes.semantic.placeholder')
    wrapper.unmount()
  })
})

describe('keyword types', () => {
  const mountWith = (props: Record<string, unknown>, text: string) => {
    suggestions.find.mockResolvedValue({
      data: [{ type: 'newspaper', item: { id: 'luxwort', name: 'Luxwort' }, h: 'Luxwort' }]
    })
    collections.find.mockResolvedValue({ data: [] })
    const wrapper = shallowMount(Autocomplete, {
      props,
      global: { plugins: [createPinia()], mocks: { $t: (key: string) => key } }
    })
    const input = wrapper.findComponent({ name: 'SearchInput' })
    input.vm.$emit('update:modelValue', text)
    return { wrapper, input }
  }

  it.each(['string', 'title'])('submits only %s, with its label', async type => {
    const { wrapper, input } = mountWith(
      { keywordTypes: [type], keywordLabel: 'My label' },
      'vente'
    )
    await flushPromises()
    const rows = wrapper.findAll('.suggestion').filter(row => row.text().includes('↵'))
    expect(rows.map(row => row.text())).toEqual([expect.stringContaining('My label')])
    input.vm.$emit('submit')
    expect(wrapper.emitted('submit')).toMatchObject([[{ type, q: ['vente'] }]])
    wrapper.unmount()
  })

  it('submits recent queries with the default type', async () => {
    const { wrapper, input } = mountWith({ keywordTypes: ['title'] }, 'vente')
    input.vm.$emit('submit')
    input.vm.$emit('update:modelValue', 'ven')
    await flushPromises()
    await wrapper.findAll('.suggestion')[1].trigger('click')
    expect(wrapper.emitted('submit')?.[1]).toMatchObject([{ type: 'title', q: ['vente'] }])
    wrapper.unmount()
  })

  it('shows a hint for alternatives that title filters would merge', async () => {
    const { wrapper, input } = mountWith({ keywordTypes: ['title'] }, '(a OR b) AND (c OR d)')
    input.vm.$emit('submit')
    await flushPromises()
    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.find('[role=alert]').text()).toBe('queryHint.mixed')
    wrapper.unmount()
  })

  it('leaves out the "More ..." rows without an explorer', async () => {
    const { wrapper } = mountWith({ withoutExplorer: true }, 'lux')
    await flushPromises()
    expect(wrapper.text()).toContain('label.newspaper.title')
    expect(wrapper.find('[title$="moreLikeThis"]').exists()).toBe(false)
    wrapper.unmount()
  })
})

describe('typed operators', () => {
  const submit = (type: string, text: string) => {
    suggestions.find.mockResolvedValue({ data: [] })
    collections.find.mockResolvedValue({ data: [] })
    const { wrapper } = setup()
    const input = wrapper.findComponent({ name: 'SearchInput' })
    input.vm.$emit('update:modelValue', text)
    if (type === 'string') input.vm.$emit('submit')
    else (wrapper.vm as any).submit({ type, q: text })
    return wrapper
  }

  it('emits one filter for a plain phrase and several for combined conditions', () => {
    expect(submit('string', 'vente, vins').emitted('submit')).toMatchObject([
      [{ type: 'string', q: ['vente, vins'] }]
    ])
    expect(submit('string', 'vente NOT vins').emitted('submit')).toMatchObject([
      [
        [
          { type: 'string', q: ['vente'], context: 'include' },
          { type: 'string', q: ['vins'], context: 'exclude' }
        ]
      ]
    ])
  })

  it('keeps the text and shows a hint when the query is not supported', async () => {
    const wrapper = submit('string', 'a AND b OR c')
    await flushPromises()
    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.find('[role=alert]').text()).toBe('queryHint.mixed')
    expect(wrapper.findComponent({ name: 'SearchInput' }).props('modelValue')).toBe('a AND b OR c')
  })

  it.each([
    ['vente vins', 'queryHint.phraseExample vente OR vins'],
    ['Swiss federal council', 'queryHint.phrase'],
    ['5 March', 'queryHint.phrase'],
    ['vente', undefined],
    ['"vente vins"', undefined],
    ['vente OR vins', undefined]
  ])('explains the phrase search for %s', async (text, hint) => {
    const { wrapper } = setup()
    suggestions.find.mockResolvedValue({ data: [] })
    collections.find.mockResolvedValue({ data: [] })
    wrapper.findComponent({ name: 'SearchInput' }).vm.$emit('update:modelValue', text)
    await flushPromises()
    const element = wrapper.find('[data-testid=phrase-hint]')
    expect(element.exists() ? element.text() : undefined).toBe(hint)
    wrapper.unmount()
  })

  it('does not merge two groups of alternatives in titles', () => {
    expect(submit('title', '(a OR b) AND (c OR d)').emitted('submit')).toBeUndefined()
    expect(submit('title', '(a OR b) AND c').emitted('submit')).toHaveLength(1)
  })

  it('reads the name of a mention literally', () => {
    expect(submit('mention', 'NOT AND').emitted('submit')).toMatchObject([
      [{ type: 'mention', q: ['NOT AND'] }]
    ])
  })
})
