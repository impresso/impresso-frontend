import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it } from 'vitest'
import FilterFactory from '@/models/FilterFactory'
import FilterLabel from './FilterLabel.vue'

describe('FilterLabel', () => {
  it('links a content-item embedding label to the item page without exposing the embedding', () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: '/content-item/:content_item_id',
          name: 'contentItem',
          component: { template: '<div />' }
        }
      ]
    })
    const filter = {
      ...FilterFactory.create({
        type: 'embedding',
        label: 'content-item/item-123',
        q: ['private-embedding-value']
      }),
      items: []
    }

    const wrapper = mount(FilterLabel, {
      props: { filter },
      global: { plugins: [router] }
    })

    const link = wrapper.get('[data-testid="content-item-id-link"]')
    expect(link.text()).toBe('item-123')
    expect(link.attributes('href')).toBe('/content-item/item-123')
    expect(wrapper.text()).not.toContain('private-embedding-value')
  })

  it.each(['industrial revolution', undefined])(
    'renders an ordinary embedding label safely: %s',
    label => {
      const wrapper = mount(FilterLabel, {
        props: {
          filter: {
            ...FilterFactory.create({ type: 'embedding', label, q: ['private-embedding-value'] }),
            items: []
          }
        },
        global: { mocks: { $t: (key: string) => key } }
      })

      expect(wrapper.text().trim()).toBe(label ?? 'label.embedding.unnamed')
      expect(wrapper.find('[data-testid="content-item-id-link"]').exists()).toBe(false)
      expect(wrapper.text()).not.toContain('private-embedding-value')
    }
  )
})
