import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { describe, expect, it } from 'vitest'
import ContentItemSimilarityScore from './ContentItemSimilarityScore.vue'

const mountScore = (score?: number) =>
  mount(ContentItemSimilarityScore, {
    props: { score },
    global: { plugins: [createI18n({ legacy: false, locale: 'en', messages: { en: {} } })] }
  })

describe('ContentItemSimilarityScore', () => {
  it('shows the score with three decimals', () => {
    expect(mountScore(0.87251).text()).toContain('0.873')
    expect(mountScore(0.9).text()).toContain('0.900')
  })

  it('shows a score of zero', () => {
    expect(mountScore(0).text()).toContain('0.000')
  })

  it('shows nothing without a score', () => {
    expect(mountScore().text()).toBe('')
  })
})
