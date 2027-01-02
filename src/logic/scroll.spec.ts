import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { scrollToListStart } from './scroll'

const rect = (top: number, bottom = top) => ({ top, bottom }) as DOMRect

describe('scrollToListStart', () => {
  let start: HTMLElement
  const scrollIntoView = vi.fn()

  beforeEach(() => {
    document.body.innerHTML =
      '<div id="pane" style="overflow-y: auto"><div><div id="start"></div></div></div>'
    const pane = document.getElementById('pane')!
    pane.getBoundingClientRect = () => rect(100, 400)
    start = document.getElementById('start')!
    start.scrollIntoView = scrollIntoView
  })

  afterEach(() => {
    scrollIntoView.mockReset()
    document.body.innerHTML = ''
  })

  it.each([
    ['above the visible area', 20, true],
    ['at the top of it', 100, false],
    ['below the title, with room for the first item', 280, false],
    ['at its bottom edge, where the first item is hidden', 390, true],
    ['below it', 600, true]
  ])('handles a list that starts %s', (_, top, scrolls) => {
    start.getBoundingClientRect = () => rect(top)
    scrollToListStart(start)
    if (scrolls) {
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'instant', block: 'start' })
    } else {
      expect(scrollIntoView).not.toHaveBeenCalled()
    }
  })

  it.each([
    ['the window', '', () => {}],
    [
      'an outer pane',
      'overflow: hidden auto',
      (outer: HTMLElement) => (outer.getBoundingClientRect = () => rect(0, 300))
    ]
  ])('scrolls if a tall sidebar pushes the list out of %s', (_, style, setUp) => {
    // The list starts at the top of its own pane, which is mostly below the visible area.
    const pane = document.getElementById('pane')!
    const top = style ? 250 : window.innerHeight - 50
    pane.getBoundingClientRect = () => rect(top, top + 400)
    const outer = document.createElement('div')
    outer.style.cssText = style
    setUp(outer)
    pane.replaceWith(outer)
    outer.append(pane)
    start.getBoundingClientRect = () => rect(top)
    scrollToListStart(start)
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
  })
})
