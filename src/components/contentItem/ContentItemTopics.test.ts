import { shallowMount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ContentItemTopics from './ContentItemTopics.vue'
import ContentItemTopicItem from '../modules/lists/ContentItemTopicItem.vue'

const render = (relevances: number[], compact = true) => {
  const wrapper = shallowMount(ContentItemTopics, {
    props: {
      compact,
      topics: relevances.map(relevance => ({
        id: `t${relevance}`,
        label: `Topic ${relevance}`,
        relevance,
        languageCode: 'en'
      }))
    },
    global: {
      mocks: { $t: (key: string, args?: { n: number }) => (args ? `${key} ${args.n}` : key) },
      stubs: { BBadge: true }
    }
  })
  const shown = () =>
    wrapper.findAllComponents(ContentItemTopicItem).map(c => c.props('item').relevance)
  return { wrapper, shown }
}

describe('ContentItemTopics', () => {
  it.each([
    { name: 'the two strongest topics', all: [0.23, 0.19, 0.15, 0.06], shown: [0.23, 0.19] },
    { name: 'the strongest topics in any order', all: [0.12, 0.3, 0.2], shown: [0.3, 0.2] },
    { name: 'no second topic below 10%', all: [0.86, 0.095], shown: [0.86] },
    { name: 'a topic of exactly 10%', all: [0.5, 0.1], shown: [0.5, 0.1] },
    { name: 'one topic if all are below 10%', all: [0.09, 0.08], shown: [0.09] }
  ])('compact: shows $name', ({ all, shown: expected }) => {
    const { wrapper, shown } = render(all)
    expect(shown()).toEqual(expected)
    const hidden = all.length - expected.length
    expect(wrapper.find('button').exists()).toBe(hidden > 0)
    if (hidden) expect(wrapper.get('button').text()).toBe(`showMoreTopics ${hidden}`)
  })

  it('shows the other topics on request and hides them again', async () => {
    const { wrapper, shown } = render([0.23, 0.19, 0.15])
    await wrapper.get('button').trigger('click')
    expect(shown()).toEqual([0.23, 0.19, 0.15])
    expect(wrapper.get('button').attributes('aria-expanded')).toBe('true')
    await wrapper.get('button').trigger('click')
    expect(shown()).toEqual([0.23, 0.19])
  })

  it('shows all topics without a button by default', () => {
    const { wrapper, shown } = render([0.23, 0.19, 0.05], false)
    expect(shown()).toEqual([0.23, 0.19, 0.05])
    expect(wrapper.find('button').exists()).toBe(false)
  })
})
