import { mount, shallowMount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import WithTooltip from '@/components/base/WithTooltip.vue'
import type { ContentItem } from '@/models/generated/canonical/contentItem'
import ContentItemCommon from './ContentItemCommon.vue'
import ContentItemOcrQuality from './ContentItemOcrQuality.vue'

// ContentItemCommon imports components that load the services, which would open a socket to the API.
vi.mock('socket.io-client', () => ({
  default: () => ({ on: vi.fn(), emit: vi.fn(), io: { engine: {} } })
}))

const global = {
  mocks: {
    $t: (key: string) => key,
    $n: (value: number) => String(Math.round(value)),
    $d: (value: Date) => value.toISOString()
  }
}

const item = (ocrQuality?: number, sourceMedium = 'print') =>
  ({
    id: 'NZZ-1953-02-12-a-i0012',
    meta: { sourceMedium, date: '1953-02-12T00:00:00Z' },
    text: { title: 'An article', itemType: 'ar' },
    semanticEnrichments: { ocrQuality }
  }) as ContentItem

describe('ContentItemOcrQuality', () => {
  it.each([
    [0.92, 'ocr.label 92%', 'ocr.good'],
    [0.8, 'ocr.label 80%', 'ocr.good'],
    [0.4, 'ocr.label 40%', 'ocr.medium'],
    [0.2, 'ocr.label 20%', 'ocr.bad']
  ])('shows %d with its label and explains it', (ocrQuality, text, tooltip) => {
    const wrapper = mount(ContentItemOcrQuality, {
      props: { contentItem: item(ocrQuality) },
      global
    })
    expect(wrapper.text()).toBe(text)
    expect(wrapper.findComponent(WithTooltip).props()).toMatchObject({
      content: tooltip,
      disabled: false
    })
  })

  it.each([undefined, 0])('says that the quality is unknown for %s', ocrQuality => {
    const wrapper = mount(ContentItemOcrQuality, {
      props: { contentItem: item(ocrQuality) },
      global
    })
    expect(wrapper.text()).toBe('ocr.label unknown')
    expect(wrapper.findComponent(WithTooltip).props('disabled')).toBe(true)
  })

  it('names speech recognition for audio items', () => {
    const wrapper = mount(ContentItemOcrQuality, {
      props: { contentItem: item(0.88, 'audio') },
      global
    })
    expect(wrapper.text()).toBe('asr.label 88%')
  })
})

describe('ContentItemCommon', () => {
  it('shows the quality in the line with the type, only on request', () => {
    const line = (showOcrQuality: boolean) => {
      const wrapper = shallowMount(ContentItemCommon, {
        props: { contentItem: item(0.92), showType: true, showOcrQuality },
        global
      })
      return wrapper.findComponent(ContentItemOcrQuality)
    }
    expect(line(true).element.parentElement?.parentElement?.textContent).toContain(
      'buckets.type.ar'
    )
    expect(line(false).exists()).toBe(false)
  })
})
