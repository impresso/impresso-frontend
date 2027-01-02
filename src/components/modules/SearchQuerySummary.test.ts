import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SearchQuerySummary from './SearchQuerySummary.vue'
import FilterFactory from '@/models/FilterFactory'

describe('SearchQuerySummary', () => {
  it('summarizes embedding filters as a similarity search without exposing the embedding', () => {
    const wrapper = mount(SearchQuerySummary, {
      props: {
        searchQuery: {
          filters: [
            FilterFactory.create({
              type: 'embedding',
              label: 'content-item/item-123',
              q: ['private-embedding-value']
            })
          ]
        }
      },
      global: {
        stubs: { FilterLabel: true },
        mocks: {
          $t: (key: string) => (          key === 'similarity' ? 'similar to:' : key)
        }
      }
    })

    expect(wrapper.get('[data-testid="embedding-similarity-summary"]').text()).toBe(
      'similar to:'
    )
    expect(wrapper.text()).not.toContain('private-embedding-value')
  })
})
