import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { describe, expect, it } from 'vitest'
import messages from '@/i18n/messages'
import SearchResultsSummary from './SearchResultsSummary.vue'

describe('SearchResultsSummary', () => {
  it.each([
    { total: 80, embedding: true, expected: 'Top 80 content items retrieved' },
    { total: 1, embedding: true, expected: 'Top 1 content item retrieved' },
    { total: 0, embedding: true, expected: 'Sorry, no content items retrieved' },
    { total: 80, embedding: false, expected: '80 content items found' }
  ])('summarizes results for $total items (embedding: $embedding)', ({ total, embedding, expected }) => {
    const wrapper = mount(SearchResultsSummary, {
      props: {
        groupBy: 'articles',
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
        stubs: { SearchQuerySummary: true }
      }
    })

    expect(wrapper.text()).toContain(expected)
  })
})
