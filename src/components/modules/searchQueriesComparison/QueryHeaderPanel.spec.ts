import { shallowMount, RouterLinkStub } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import QueryHeaderPanel from '@/components/modules/searchQueriesComparison/QueryHeaderPanel.vue'
import SearchPills from '@/components/SearchPills.vue'
import Autocomplete from '@/components/Autocomplete.vue'
import type { Filter } from '@/models'
import { serializeFilters } from '@/logic/filters'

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

vi.mock('@/components/Autocomplete.vue', async () => {
  const { defineComponent } = await import('vue')
  return {
    default: defineComponent({ name: 'AutocompleteStub', emits: ['submit'], template: '<div />' })
  }
})

const global = {
  stubs: { RouterLink: RouterLinkStub },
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
    expect(pills.props('enableAddFilter')).toBe(true)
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
