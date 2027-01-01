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
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' })
    } else {
      expect(scrollIntoView).not.toHaveBeenCalled()
    }
  })
})
