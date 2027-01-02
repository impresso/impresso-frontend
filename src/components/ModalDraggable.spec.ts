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

  it('stays in the bottom left corner when its size changes', async () => {
    const wrapper = mountWindow({ bottomLeftOnMount: true })
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('style')).toContain('translate(16px, 484px)')

    mockSize('offsetHeight', 300)
    window.dispatchEvent(new Event('resize'))
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('style')).toContain('translate(16px, 284px)')
  })

  it('stays where the user dragged it', async () => {
    const wrapper = mountWindow({ bottomLeftOnMount: true })
    drag(wrapper, 484, -84)
    window.dispatchEvent(new Event('resize'))
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('style')).toContain('translate(500px, 400px)')
  })

  it('is reduced to the bottom left corner of its container', async () => {
    const wrapper = mountWindow({ bottomLeftOnMount: true, reduced: true })
    await wrapper.vm.$nextTick()
    const { position, left, bottom, right } = (wrapper.element as HTMLElement).style
    expect({ position, left, bottom, right }).toEqual({
      position: '',
      left: '16px',
      bottom: '16px',
      right: ''
    })
  })

  it('is reduced to the bottom right corner of the page by default', async () => {
    const wrapper = mountWindow({ reduced: true })
    await wrapper.vm.$nextTick()
    const { position, right } = (wrapper.element as HTMLElement).style
    expect({ position, right }).toEqual({ position: 'fixed', right: '12px' })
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
