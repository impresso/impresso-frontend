import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ModalDraggable from './ModalDraggable.vue'

const HintSelector = '.ModalDraggable__dragHint'

// jsdom has no layout: a window of 200 x 100 in a container of 800 x 600
const mockSize = (property: 'offsetWidth' | 'offsetHeight', value: number) =>
  vi.spyOn(HTMLElement.prototype, property, 'get').mockReturnValue(value)

const mountWindow = (props = {}) =>
  mount(ModalDraggable, {
    props: { respectBoundaries: true, title: 'Window', ...props },
    slots: { default: 'Content' }
  })

const drag = (wrapper: ReturnType<typeof mountWindow>, x: number, y: number) => {
  const handle = wrapper.find('.ModalDraggable__handle')
  Object.assign(handle.element, { setPointerCapture: vi.fn(), releasePointerCapture: vi.fn() })
  handle.element.dispatchEvent(new MouseEvent('pointerdown', { clientX: 0, clientY: 0 }))
  window.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: y }))
  window.dispatchEvent(new MouseEvent('pointerup'))
}

describe('ModalDraggable', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', undefined)
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(800)
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(600)
    mockSize('offsetWidth', 200)
    mockSize('offsetHeight', 100)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('stays in the bottom right corner when its size changes', async () => {
    const wrapper = mountWindow({ bottomRightOnMount: true })
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('style')).toContain('translate(584px, 484px)')

    mockSize('offsetHeight', 300)
    window.dispatchEvent(new Event('resize'))
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('style')).toContain('translate(584px, 284px)')
  })

  it('stays where the user dragged it', async () => {
    const wrapper = mountWindow({ bottomRightOnMount: true })
    drag(wrapper, -84, -84)
    window.dispatchEvent(new Event('resize'))
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('style')).toContain('translate(500px, 400px)')
  })

  it('still opens in the middle with centerOnMount', async () => {
    const wrapper = mountWindow({ centerOnMount: true })
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('style')).toContain('translate(300px, 250px)')
  })

  it('shows the drag hint only while the window can be dragged', async () => {
    const wrapper = mountWindow({ showDragHint: true })
    expect(wrapper.find(HintSelector).attributes('title')).toBe('Drag to move')

    await wrapper.find('.ModalDraggable__toggle').trigger('click')
    expect(wrapper.find(HintSelector).exists()).toBe(false)
    expect(wrapper.emitted('update:reduced')).toEqual([[true]])
  })

  it('has no drag hint by default', () => {
    expect(mountWindow().find(HintSelector).exists()).toBe(false)
  })

  it('opens reduced when asked to', () => {
    expect(mountWindow({ reduced: true }).text()).not.toContain('Content')
  })
})
