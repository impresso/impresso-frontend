import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createI18n } from 'vue-i18n'
import ContentItemAccessDimensions from './ContentItemAccessDimensions.vue'
import InfoButton from './base/InfoButton.vue'

const state = vi.hoisted(() => ({ loggedIn: false, loaded: true }))
const id = 'why-is-access-to-an-item-restricted'
vi.mock('@/stores/user', () => ({
  useUserStore: () => ({ userData: state.loggedIn ? {} : null })
}))
vi.mock('@/stores/settings', () => ({ useSettingsStore: () => ({ language_code: 'en' }) }))
vi.mock('@/composables/useFaqContent', () => ({
  useFaqContent: () => ({
    loadFaqContent: vi.fn(),
    faqContent: { value: null },
    faqContentsMap: {
      value: state.loaded
        ? {
            en: {
              [id]: {
                id,
                title: 'Access restrictions',
                summary: 'General help',
                description: ['Details']
              }
            }
          }
        : {}
    }
  })
}))

function options() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/faq', name: 'faq', component: { template: '<div />' } }
    ]
  })
  const i18n = createI18n({
    legacy: true,
    locale: 'en',
    messages: { en: { more_info: 'More info' } }
  })
  return {
    plugins: [router, i18n],
    stubs: { Icon: true, WithTooltip: { template: '<span><slot /></span>' } }
  }
}

describe('Access FAQ help', () => {
  afterEach(() => {
    state.loaded = true
    state.loggedIn = false
  })

  it.each([
    { compact: true, loggedIn: false, granted: false, expected: 'Log in or create an account' },
    { compact: false, loggedIn: true, granted: false, expected: 'Your current user plan' },
    { compact: true, loggedIn: true, granted: true, expected: 'Web App viewer' },
    { compact: false, loggedIn: false, granted: true, expected: 'Web App viewer' }
  ])('keeps item-specific help for %o', async ({ compact, loggedIn, granted, expected }) => {
    state.loggedIn = loggedIn
    const wrapper = mount(ContentItemAccessDimensions, {
      props: {
        compact,
        exploreGranted: false,
        transcriptGranted: false,
        facsimileGranted: granted,
        accessDimensions: ['facsimile']
      },
      global: options()
    })
    await wrapper.get('.info-button-trigger').trigger('click')
    const help = wrapper.get('.info-button-popover')
    expect(help.text()).toContain(expected)
    expect(help.text()).not.toMatch(/General help|CSV|Datalab/)
    expect(help.get('a').attributes('href')).toBe('/faq#' + id)
    wrapper.unmount()
  })

  it('still shows local help without a broken link when the FAQ is unavailable', async () => {
    state.loaded = false
    const wrapper = mount(InfoButton, {
      props: { name: 'Transcript', defaultContent: 'Local details', relatedFaqId: id },
      global: options()
    })
    await wrapper.get('.info-button-trigger').trigger('click')
    expect(wrapper.text()).toContain('Local details')
    expect(wrapper.find('a').exists()).toBe(false)
    wrapper.unmount()
  })

  it('opens general help from the keyboard and keeps the originating modal open', async () => {
    const wrapper = mount(InfoButton, {
      props: { name: id, openInNewTab: true },
      global: options()
    })
    const trigger = wrapper.get('.info-button-trigger')
    expect(trigger.attributes('aria-label')).toBe('Access restrictions')
    await trigger.trigger('keydown', { key: 'Enter' })
    expect(wrapper.text()).toContain('General help')
    expect(wrapper.get('a').attributes('target')).toBe('_blank')
    await trigger.trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('.info-button-popover').exists()).toBe(false)
    wrapper.unmount()
  })

  it.each([true, false])(
    'closes from the More info link with Escape and returns focus (teleport: %s)',
    async teleport => {
      const outerKeydown = vi.fn()
      document.addEventListener('keydown', outerKeydown)
      const wrapper = mount(InfoButton, {
        attachTo: document.body,
        props: { name: id, teleport },
        global: options()
      })
      const trigger = wrapper.get('.info-button-trigger')
      await trigger.trigger('click')
      const link = document.querySelector<HTMLElement>('.info-button-popover a')!
      link.focus()
      expect(document.activeElement).toBe(link)
      link.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      await wrapper.vm.$nextTick()
      expect(document.querySelector('.info-button-popover')).toBeNull()
      expect(document.activeElement).toBe(trigger.element)
      expect(outerKeydown).not.toHaveBeenCalled()
      document.removeEventListener('keydown', outerKeydown)
      wrapper.unmount()
    }
  )
})
