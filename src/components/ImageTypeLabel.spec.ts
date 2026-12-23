import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createI18n } from 'vue-i18n'
import messages from '@/i18n/messages'
import { labelByItems } from './SearchPills.logic'
import ImageTypeLabel from './ImageTypeLabel.vue'
import SearchPillsItemLabel from './SearchPillsItemLabel.vue'

const global = () => ({
  plugins: [createI18n({ legacy: false, locale: 'en', messages, missingWarn: false })]
})

describe('image type labels', () => {
  it.each(['Not an Image', 'not_image'])('renames and explains %s', label => {
    const span = mount(ImageTypeLabel, { props: { label }, global: global() }).get('span')
    expect(span.text()).toBe('Non-image region')
    expect(span.attributes('title')).toContain('such as enlarged lettering')
  })

  it.each(['Image', 'Not a Photograph', 'Map - Weather'])('keeps %s', label => {
    const span = mount(ImageTypeLabel, { props: { label }, global: global() }).get('span')
    expect(span.text()).toBe(label)
    expect(span.attributes('title')).toBeUndefined()
  })

  it('uses the same name in search pills', () => {
    const label = labelByItems({
      items: [{ label: 'Image' }, { label: 'Not an Image' }],
      prop: 'label',
      max: 2,
      translate: true,
      type: 'imageVisualContent'
    })
    const wrapper = mount(SearchPillsItemLabel, {
      props: { label: { ...label, classNames: [] } },
      global: global()
    })
    expect(wrapper.text()).toMatch(/^Image\s*OR\s*Non-image region$/)
  })
})
