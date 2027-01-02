import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createI18n } from 'vue-i18n'
import messages from '@/i18n/messages'
import ImageTypeLabel from './ImageTypeLabel.vue'

const mountLabel = (label: string, value?: string) =>
  mount(ImageTypeLabel, {
    props: { label, value },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages, missingWarn: false })]
    }
  }).get('span')

describe('ImageTypeLabel', () => {
  it('explains non-image regions, whatever their label is', () => {
    const span = mountLabel('Possible non-image region', 'not_image')
    expect(span.text()).toBe('Possible non-image region')
    expect(span.attributes('title')).toContain('such as enlarged lettering')
  })

  it.each([
    ['Image', 'image'],
    ['Weather map', 'map_weather'],
    ['Portrait', undefined]
  ])('shows %s without a tooltip', (label, value) => {
    const span = mountLabel(label, value)
    expect(span.text()).toBe(label)
    expect(span.attributes('title')).toBeUndefined()
  })
})
