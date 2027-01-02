import InfoButton from '@/components/base/InfoButton.vue'
import { shallowMount, RouterLinkStub, type VueWrapper } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import QueryHeaderPanel from '@/components/modules/searchQueriesComparison/QueryHeaderPanel.vue'
import SearchPills from '@/components/SearchPills.vue'
import Autocomplete from '@/components/Autocomplete.vue'
import RefineFiltersButton from '@/components/RefineFiltersButton.vue'
import type { Filter } from '@/models'
import { serializeFilters } from '@/logic/filters'
import type { Comparable } from '@/logic/queryComparison'

vi.mock('vue-router', async importOriginal => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRoute: () => ({ query: { mode: 'inspect' } })
}))

vi.mock('@/components/SearchPills.vue', async () => {
  const { defineComponent } = await import('vue')
  return {
    default: defineComponent({
      name: 'SearchPills',
      props: ['filters', 'includedFilterTypes', 'enableAddFilter'],
      emits: ['changed'],
      template: '<div />'
    })
  }
})

const openExplorer = vi.hoisted(() => vi.fn())

vi.mock('@/components/Autocomplete.vue', async () => {
  const { defineComponent } = await import('vue')
  return {
    default: defineComponent({
      name: 'AutocompleteStub',
      emits: ['submit', 'openExplorer'],
      template: '<div><slot name="extra-actions" /></div>'
    })
  }
})

vi.mock('@/components/RefineFiltersButton.vue', async () => {
  const { defineComponent } = await import('vue')
  return {
    default: defineComponent({
      name: 'RefineFiltersButton',
      props: ['filters', 'comparisonSide', 'resultTypes'],
      emits: ['filtersChanged'],
      setup(_, { expose }) {
        expose({ openExplorer })
      },
      template: '<button />'
    })
  }
})

const global = {
  components: { BFormCheckbox: { props: ['modelValue'], template: '<input />' } },
  stubs: { RouterLink: RouterLinkStub, Autocomplete: false, RefineFiltersButton: false },
  mocks: { $t: (key: string) => key, $n: (value: number) => String(value) }
}

describe('QueryHeaderPanel', () => {
  it('displays supported filters and emits changes while preserving comparable data', () => {
    const filters: Filter[] = [
      { type: 'string', q: ['history'] },
      { type: 'hasTextContents', q: ['true'] }
    ]
    const comparable = { type: 'query', query: { filters }, id: 'old' }
    const wrapper = shallowMount(QueryHeaderPanel, { props: { comparable, left: true }, global })
    const pills = wrapper.getComponent(SearchPills)

    expect(pills.props('filters')).toEqual([filters[0]])
    expect(pills.props('includedFilterTypes')).toContain('collection')
    expect(pills.props('enableAddFilter')).toBeFalsy()
    expect(wrapper.getComponent(RefineFiltersButton).props('resultTypes')).toContain('language')
    expect(wrapper.get('ul').classes()).toContain('justify-content-start')

    const nextFilters: Filter[] = [{ type: 'collection', q: ['collection-1'] }]
    pills.vm.$emit('changed', nextFilters)
    expect(wrapper.emitted('comparable-changed')?.[0]).toEqual([
      { ...comparable, id: undefined, query: { filters: nextFilters } }
    ])

    const suggestion: Filter = { type: 'person', q: ['person-1'] }
    wrapper.getComponent(Autocomplete).vm.$emit('submit', suggestion)
    expect(wrapper.emitted('comparable-changed')?.[1]).toEqual([
      { ...comparable, id: undefined, query: { filters: [...filters, suggestion] } }
    ])

    expect(wrapper.getComponent(RouterLinkStub).props('to')).toEqual({
      name: 'search',
      query: { mode: 'inspect', sq: serializeFilters(filters) }
    })
  })

  it('uses the search refine button for empty and populated queries', async () => {
    const hiddenFilter: Filter = { type: 'hasTextContents', q: 'true' }
    const wrapper = shallowMount(QueryHeaderPanel, {
      props: { comparable: { type: 'query' } },
      global
    })
    const refine = wrapper.getComponent(RefineFiltersButton)
    expect(refine.props('filters')).toEqual([])

    await wrapper.setProps({
      comparable: { type: 'query', query: { filters: [hiddenFilter] } }
    })
    expect(refine.props('filters')).toEqual([hiddenFilter])
    const filters: Filter[] = [hiddenFilter, { type: 'collection', q: 'collection-1' }]
    refine.vm.$emit('filtersChanged', filters)
    expect(wrapper.emitted('comparable-changed')?.[0]?.[0]).toMatchObject({
      type: 'query',
      query: { filters }
    })

    const options = { initialQ: 'geneva', initialType: 'location' }
    wrapper.getComponent(Autocomplete).vm.$emit('openExplorer', options)
    expect(openExplorer).toHaveBeenCalledWith(options)
  })

  it('adds and removes the front page filter with the switch', async () => {
    const filters: Filter[] = [{ type: 'string', q: 'riese' }]
    const wrapper = shallowMount(QueryHeaderPanel, {
      props: { comparable: { type: 'query', query: { filters } } },
      global
    })
    const toggle = wrapper.getComponent('[data-testid="is-frontpage-toggle"]') as VueWrapper
    const lastFilters = () =>
      (wrapper.emitted('comparable-changed')?.at(-1)?.[0] as Comparable).query?.filters

    toggle.vm.$emit('update:modelValue', true)
    expect(lastFilters()).toEqual([filters[0], expect.objectContaining({ type: 'isFront' })])

    await wrapper.setProps({ comparable: { type: 'query', query: { filters: lastFilters() } } })
    // its own pill already shows it
    expect(wrapper.getComponent(SearchPills).props('includedFilterTypes')).not.toContain('isFront')
    toggle.vm.$emit('update:modelValue', false)
    expect(lastFilters()).toEqual(filters)
  })

  it('matches the help to the heading as the intersection count changes', async () => {
    const wrapper = shallowMount(QueryHeaderPanel, {
      props: { comparable: { type: 'intersection' }, mode: 'inspect' },
      global
    })
    const helpId = () => wrapper.getComponent(InfoButton).props('name')
    expect(helpId()).toBe('what-compare-and-inspect')
    for (const total of [0, 1, 42]) {
      await wrapper.setProps({ total, mode: 'compare' })
      expect(helpId()).toBe('what-is-the-intersection-in-inspect-and-compare')
    }
    await wrapper.setProps({ total: NaN })
    expect(helpId()).toBe('what-compare-and-inspect')
  })

  it('renders intersection controls and emits the chosen mode', async () => {
    const wrapper = shallowMount(QueryHeaderPanel, {
      props: { comparable: { type: 'intersection', filters: [] }, mode: 'inspect', total: 3 },
      global
    })

    expect(wrapper.findComponent(SearchPills).exists()).toBe(false)
    const controls = wrapper.findAll('ul.nav a')
    expect(controls).toHaveLength(2)
    expect(controls[0].classes()).toContain('active')
    await controls[1].trigger('click')
    expect(wrapper.emitted('mode-changed')).toEqual([['compare']])
  })
})
