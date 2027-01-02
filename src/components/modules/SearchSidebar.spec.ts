import { shallowMount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import type { Filter } from '@/models'
import SearchSidebar from './SearchSidebar.vue'

// The real components connect to the API.
vi.mock('@/components/SearchFacets.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@/components/SearchPills.vue', () => ({ default: { template: '<div />' } }))

const text = (types: string[], withSectionLabels?: boolean) =>
  shallowMount(SearchSidebar, {
    props: { filters: types.map(type => ({ type }) as Filter), withSectionLabels },
    global: {
      mocks: { $t: (key: string) => key },
      stubs: { 'i-layout-section': { template: '<div><slot name="header" /><slot /></div>' } }
    }
  }).text()

describe('section labels of the search sidebar', () => {
  it.each([[['embedding', 'hasTextContents']], [['isFront']], [['string']]])(
    'appear with the filters %j',
    types => {
      expect(text(types, true)).toContain('addToSearch')
      expect(text(types, true)).toContain('currentSearch')
    }
  )

  it('are left out without visible filters', () => {
    expect(text([], true)).not.toContain('Search')
    expect(text(['hasTextContents'], true)).not.toContain('Search')
  })

  it('are left out on pages that do not ask for them', () => {
    expect(text(['string'])).not.toContain('Search')
  })
})

describe('ignored keyword notice', () => {
  it.each(['search-ngrams', 'search-images', 'search'])('shows one notice in %s', contextTag => {
    const wrapper = shallowMount(SearchSidebar, {
      props: { contextTag, ignoredFilterTypes: ['string'] },
      global: {
        mocks: { $t: (key: string) => key, $n: String },
        stubs: {
          'i-layout-section': { template: '<div><slot name="header" /></div>' },
          InfoIgnoredFilters: false
        }
      }
    })
    expect(wrapper.get('.InfoIgnoredFilters').text()).toBe(
      contextTag === 'search-ngrams' ? 'ignoredNgramKeywords' : 'numbers.ignoredFilters'
    )
  })
})
