import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createI18n } from 'vue-i18n'
import messages from '@/i18n/messages'
import ImageTypeLabel from './ImageTypeLabel.vue'

const mountLabel = (label: string) =>
  mount(ImageTypeLabel, {
    props: { label },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages, missingWarn: false })]
    }
  }).get('span')

describe('ImageTypeLabel', () => {
  it('explains non-image regions', () => {
    const span = mountLabel('Non-image region')
    expect(span.text()).toBe('Non-image region')
    expect(span.attributes('title')).toContain('such as enlarged lettering')
  })

  it.each(['Image', 'Not a Photograph', 'Map - Weather'])('shows %s without a tooltip', label => {
    const span = mountLabel(label)
    expect(span.text()).toBe(label)
    expect(span.attributes('title')).toBeUndefined()
  })
})
