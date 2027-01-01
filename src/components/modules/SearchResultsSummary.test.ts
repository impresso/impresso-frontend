import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { describe, expect, it } from 'vitest'
import messages from '@/i18n/messages'
import SearchResultsSummary from './SearchResultsSummary.vue'

describe('SearchResultsSummary', () => {
  it.each([
    { total: 80, embedding: true, expected: 'The 80 most similar content items', info: true },
    { total: 1, embedding: true, expected: 'The most similar content item', info: true },
    { total: 0, embedding: true, expected: 'Sorry, no content items found', info: false },
    { total: 80, embedding: false, expected: '80 content items found', info: false },
    {
      total: 24,
      embedding: true,
      groupBy: 'images',
      expected: 'The 24 most similar images',
      info: true
    },
    {
      total: 24,
      embedding: true,
      groupBy: 'issues',
      expected: 'The 24 most similar results',
      info: true
    },
    { total: 80, embedding: true, isLoading: true, expected: '... loading', info: false }
  ])('says "$expected"', ({ total, embedding, expected, info, groupBy, isLoading }) => {
    const wrapper = mount(SearchResultsSummary, {
      props: {
        groupBy: groupBy ?? 'articles',
        isLoading,
        totalRows: total,
        searchQuery: { filters: embedding ? [{ type: 'embedding', q: 'vector' }] : [] }
      },
      global: {
        plugins: [
          createI18n({
            legacy: true,
            locale: 'en',
            sharedMessages: messages,
            warnHtmlInMessage: 'off'
          })
        ],
        stubs: { SearchQuerySummary: true, SimilarityInfoButton: true }
      }
    })

    expect(wrapper.text()).toContain(expected)
    expect(wrapper.find('similarity-info-button-stub').exists()).toBe(info)
  })
})
