import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, ref } from 'vue'
import AnnotatedTextTree from '@/components/modules/AnnotatedTextTree.vue'
import { useTranscriptLines } from '@/composables/useTranscriptLines'
import { getAnnotateTextTree } from '@/logic/articleAnnotations'
import type { ContentItem } from '@/models/generated/canonical/contentItem'

vi.mock('@/components/modules/ItemSelector.vue', () => ({ default: { template: '<i />' } }))

const contentItem: ContentItem = {
  id: 'item',
  text: { content: 'one two three' },
  facsimile: {
    lineBreaks: [3, 7, 13],
    pages: [
      {
        lineCoordinates: [
          [0, 0, 100, 10],
          [0, 20, 100, 10]
        ]
      },
      { lineCoordinates: [[0, 0, 100, 10]] }
    ]
  }
}

const recenterToCoords = vi.fn()
const resetView = vi.fn()

const mountTranscript = (item: ContentItem) => {
  let api!: ReturnType<typeof useTranscriptLines>
  const wrapper = mount(
    defineComponent({
      props: { item: { type: Object as () => ContentItem, required: true } },
      setup(props) {
        const root = ref<HTMLElement | null>(null)
        api = useTranscriptLines(() => props.item, ref({ recenterToCoords, resetView }), root)
        const nodes = computed(
          () =>
            getAnnotateTextTree(
              props.item.text?.content ?? '',
              [],
              props.item.facsimile?.lineBreaks ?? [],
              []
            ).children
        )
        const listeners = Object.fromEntries(
          Object.entries(api.transcriptListeners).map(([name, listener]) => [
            `on${name[0].toUpperCase()}${name.slice(1)}`,
            listener
          ])
        )
        return () =>
          h(
            'div',
            { ref: root, onClick: api.onTranscriptClick, ...listeners },
            nodes.value.map(node => h(AnnotatedTextTree, { node }))
          )
      }
    }),
    { props: { item }, attachTo: document.body }
  )
  return { wrapper, api }
}

describe('useTranscriptLines', () => {
  beforeEach(() => {
    recenterToCoords.mockReset()
    resetView.mockReset()
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('marks a line on the facsimile while the mouse is over it, without moving', async () => {
    const { wrapper, api } = mountTranscript(contentItem)
    await wrapper.get('[data-line="1"]').trigger('mouseover')
    expect(api.highlight.value).toEqual({ itemIdx: 0, coords: { x: 0, y: 20, w: 100, h: 10 } })
    await wrapper.trigger('mouseleave')
    expect(api.highlight.value).toBeNull()
    expect(recenterToCoords).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('moves to a clicked line and back to its page on the second click', async () => {
    const { wrapper, api } = mountTranscript(contentItem)
    const line = wrapper.get('[data-line="2"]')
    await line.trigger('click')
    expect(recenterToCoords).toHaveBeenCalledWith({ x: 0, y: 0, w: 100, h: 10 }, 1)
    expect(line.attributes('aria-current')).toBe('true')

    await line.trigger('click')
    expect(resetView).toHaveBeenCalledWith(1)
    expect(line.attributes('aria-current')).toBeUndefined()
    expect(api.highlight.value).toBeNull()
    wrapper.unmount()
  })

  it('has one tab stop, moves with the arrow keys and selects with Enter', async () => {
    const { wrapper } = mountTranscript(contentItem)
    expect(wrapper.findAll('[tabindex="0"]')).toHaveLength(1)
    const first = wrapper.get('[data-line="0"]')
    ;(first.element as HTMLElement).focus()
    await first.trigger('keydown', { key: 'ArrowDown' })
    expect((document.activeElement as HTMLElement).dataset.line).toBe('1')
    await wrapper.get('[data-line="1"]').trigger('keydown', { key: 'Enter' })
    expect(recenterToCoords).toHaveBeenCalledTimes(1)
    expect(wrapper.get('[tabindex="0"]').attributes('data-line')).toBe('1')
    wrapper.unmount()
  })

  it('selects and scrolls to the line that was clicked on the facsimile', async () => {
    const { wrapper, api } = mountTranscript(contentItem)
    expect(api.onFacsimileClick({ itemIdx: 1, x: 5, y: 5 })).toBe(true)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-line="2"]').attributes('aria-current')).toBe('true')
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1)
    expect(recenterToCoords).not.toHaveBeenCalled()

    // far from any line: the caller selects the region instead
    expect(api.onFacsimileClick({ itemIdx: 1, x: 5, y: 500 })).toBe(false)
    expect(api.highlight.value).toBeNull()
    wrapper.unmount()
  })

  it('does nothing without line coordinates', async () => {
    const { wrapper, api } = mountTranscript({
      ...contentItem,
      facsimile: { lineBreaks: [3, 7, 13], pages: [{}] }
    })
    expect(wrapper.find('[data-line]').exists()).toBe(false)
    expect(wrapper.find('[tabindex]').exists()).toBe(false)
    expect(api.onFacsimileClick({ itemIdx: 0, x: 5, y: 5 })).toBe(false)
    wrapper.unmount()
  })
})
