import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, shallowMount } from '@vue/test-utils'
import IIIFViewer from '@/components/modules/IIIFViewer.vue'

const mocks = vi.hoisted(() => ({ createViewer: vi.fn() }))
vi.mock('@/services/openseadragon', () => ({
  createOpenSeadragon: mocks.createViewer,
  isAuthRequired: () => false,
  getAuthOptions: () => ({}),
  getPointInImage: () => ({ x: 7, y: 8 })
}))

const overlay = (x: number) => [{
  id: 'page',
  regions: [{ id: 'region', coords: { x, y: 100, w: 20, h: 30 } }]
}]

describe('IIIFViewer overlays', () => {
  let handlers: Record<string, (event?: unknown) => void>
  let updateOverlay: ReturnType<typeof vi.fn>
  let fitBounds: ReturnType<typeof vi.fn>
  let open: ReturnType<typeof vi.fn>

  beforeEach(() => {
    handlers = {}
    fitBounds = vi.fn()
    open = vi.fn()
    updateOverlay = vi.fn()
    mocks.createViewer.mockImplementation(({ element }) => ({
      element,
      open,
      destroy: vi.fn(),
      addHandler: (name: string, handler: () => void) => { handlers[name] = handler },
      clearOverlays: () => element.querySelectorAll('.overlay, .highlight').forEach(el => el.remove()),
      addOverlay: (el: HTMLElement) => element.appendChild(el),
      updateOverlay,
      removeOverlay: (el: HTMLElement) => el.remove(),
      world: {
        getItemCount: () => 1,
        getItemAt: () => ({
          imageToViewportRectangle: (x: number, y: number, w: number, h: number) => ({ x, y, w, h }),
          viewerElementToImageCoordinates: (point: unknown) => point,
          getContentSize: () => ({ x: 1000, y: 1000 }),
          getBounds: () => ({ x: 0, y: 0, width: 1000, height: 1000 })
        })
      },
      viewport: { fitBoundsWithConstraints: fitBounds }
    }))
  })

  it('refits changed overlays without reopening and preserves repeat-click reset', async () => {
    const wrapper = shallowMount(IIIFViewer, {
      props: { manifestUrls: ['page'], overlays: overlay(100), fitBoundsToOverlayIdx: [0, 0] },
      global: { mocks: { $t: (key: string) => key } }
    })
    handlers.open()
    await flushPromises()
    expect(fitBounds).toHaveBeenLastCalledWith({ x: 50, y: 50, w: 120, h: 130 }, false)

    await wrapper.setProps({ overlays: overlay(300), fitBoundsToOverlayIdx: [0, 0] })
    expect(open).toHaveBeenCalledTimes(1)
    expect(fitBounds).toHaveBeenLastCalledWith({ x: 250, y: 50, w: 120, h: 130 }, false)
    expect(wrapper.find('.overlay.active').exists()).toBe(true)

    await wrapper.setProps({ fitBoundsToOverlayIdx: [0, 0] })
    expect(fitBounds).toHaveBeenLastCalledWith({ x: -50, y: -50, width: 1100, height: 1100 }, false)

    await wrapper.setProps({ overlays: overlay(500) })
    expect(fitBounds).toHaveBeenLastCalledWith({ x: 450, y: 50, w: 120, h: 130 }, false)
    wrapper.unmount()
  })

  it('waits for new manifests before fitting changed overlays', async () => {
    const wrapper = shallowMount(IIIFViewer, {
      props: { manifestUrls: ['page'], overlays: overlay(100), fitBoundsToOverlayIdx: [0, 0] },
      global: { mocks: { $t: (key: string) => key } }
    })
    handlers.open()
    await flushPromises()
    fitBounds.mockClear()

    await wrapper.setProps({ manifestUrls: ['next-page'] })
    await wrapper.setProps({ overlays: overlay(300), fitBoundsToOverlayIdx: [0, 0] })
    expect(fitBounds).not.toHaveBeenCalled()
    handlers.open()
    await flushPromises()
    expect(fitBounds).toHaveBeenLastCalledWith({ x: 250, y: 50, w: 120, h: 130 }, false)
    wrapper.unmount()
  })

  const mountOpened = async (props: Record<string, unknown> = {}) => {
    const wrapper = shallowMount(IIIFViewer, {
      props: { manifestUrls: ['page'], overlays: overlay(100), ...props },
      global: { mocks: { $t: (key: string) => key } }
    })
    handlers.open()
    await flushPromises()
    return wrapper
  }
  const highlight = (y: number) => ({ itemIdx: 0, coords: { x: 1, y, w: 3, h: 4 } })

  it('moves one highlight, keeps it when the regions change and removes it', async () => {
    const wrapper = await mountOpened({ highlight: highlight(2) })
    expect(wrapper.findAll('.highlight')).toHaveLength(1)

    await wrapper.setProps({ highlight: highlight(20) })
    expect(updateOverlay).toHaveBeenCalledWith(expect.anything(), { x: 1, y: 20, w: 3, h: 4 })
    expect(wrapper.findAll('.highlight')).toHaveLength(1)

    await wrapper.setProps({ overlays: overlay(300) })
    expect(wrapper.findAll('.highlight')).toHaveLength(1)

    await wrapper.setProps({ highlight: null })
    expect(wrapper.find('.highlight').exists()).toBe(false)
    wrapper.unmount()
  })

  it('marks regions that cover more than half of the image', async () => {
    const wrapper = await mountOpened()
    expect(wrapper.find('.overlay.large').exists()).toBe(false)
    await wrapper.setProps({
      overlays: [{ id: 'page', regions: [{ id: 'r', coords: { x: 0, y: 0, w: 900, h: 900 } }] }]
    })
    expect(wrapper.find('.overlay.large').exists()).toBe(true)
    wrapper.unmount()
  })

  it('reports the position of clicks on a region and on the image, but not of drags', async () => {
    const wrapper = await mountOpened()
    await wrapper.get('.overlay').trigger('pointerdown')
    expect(wrapper.emitted('clickOnOverlayRegion')?.[0]).toEqual([
      expect.objectContaining({ fitBoundsToOverlayIdx: [0, 0], point: { itemIdx: 0, x: 7, y: 8 } })
    ])

    handlers['canvas-click']({ quick: false, position: { x: 5, y: 6 } })
    handlers['canvas-click']({ quick: true, position: { x: -5, y: 6 } })
    expect(wrapper.emitted('clickOnImage')).toBeUndefined()
    handlers['canvas-click']({ quick: true, position: { x: 5, y: 6 } })
    expect(wrapper.emitted('clickOnImage')).toEqual([[{ itemIdx: 0, x: 5, y: 6 }]])
    wrapper.unmount()
  })
})
