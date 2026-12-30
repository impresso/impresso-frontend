import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import datetimeFormats from '@/i18n/dateTimeFormats'
import messages from '@/i18n/messages'
import Daterange from '@/models/Daterange'
import FilterFactory from '@/models/FilterFactory'
import { Routes } from '@/router/routes'
import FilterLabel from './FilterLabel.vue'

describe('FilterLabel', () => {
  it('links to the issue before the API has returned the filter items', () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: '/issue/:issue_id/viewer',
          name: Routes.issuePage.children.viewer.name,
          component: { template: '<div />' }
        }
      ]
    })
    const wrapper = mount(FilterLabel, {
      props: { filter: FilterFactory.create({ type: 'issue', q: 'AS-2015-01-01-a' }) },
      global: { plugins: [router], mocks: { $t: (key: string) => key } }
    })

    const link = wrapper.get('a')
    expect(link.text()).toBe('AS-2015-01-01-a')
    expect(link.attributes('href')).toBe('/issue/AS-2015-01-01-a/viewer')
  })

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

  describe.each(['Europe/Zurich', 'America/New_York', 'UTC'])('date range in %s', timeZone => {
    const originalTimeZone = process.env.TZ

    beforeEach(() => {
      process.env.TZ = timeZone
    })

    afterEach(() => {
      if (originalTimeZone === undefined) delete process.env.TZ
      else process.env.TZ = originalTimeZone
    })

    it('shows the selected start and end dates', () => {
      const { start, end, id } = new Daterange({
        daterange: '1918-01-01T00:00:00Z TO 1920-01-01T23:59:59Z'
      })
      const wrapper = mount(FilterLabel, {
        props: {
          filter: {
            ...FilterFactory.create({ type: 'daterange', q: [id] }),
            items: [{ id, label: id, start, end }]
          }
        },
        global: {
          plugins: [
            createI18n({
              legacy: true,
              globalInjection: true,
              locale: 'en',
              datetimeFormats: datetimeFormats as any,
              messages: messages as any,
              warnHtmlMessage: false
            })
          ]
        }
      })

      expect(wrapper.findAll('.date').map(date => date.text())).toEqual([
        'Tue, Jan 1, 1918',
        'Thu, Jan 1, 1920'
      ])
    })
  })
})
