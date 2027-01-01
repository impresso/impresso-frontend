/** The part of the window in which an element can be seen, in viewport coordinates. */
function getVisibleArea(element: Element): { top: number; bottom: number } {
  let top = 0
  let bottom = window.innerHeight
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    // Every ancestor that scrolls or clips its content can hide the element.
    if (!/auto|scroll|hidden|clip/.test(getComputedStyle(parent).overflowY)) continue
    const rect = parent.getBoundingClientRect()
    top = Math.max(top, rect.top)
    bottom = Math.min(bottom, rect.bottom)
  }
  return { top, bottom }
}

/**
 * Scroll to the start of a list, unless the list already starts on the screen.
 * @param start element in front of the first item
 * @param minVisible height in pixels of the first item that has to be visible
 */
export function scrollToListStart(start: Element, minVisible = 120): void {
  const { top, bottom } = getVisibleArea(start)
  const position = start.getBoundingClientRect().top
  if (position >= top && position + minVisible <= bottom) return
  // Safari on iOS drops a smooth scroll while the new items are rendered.
  start.scrollIntoView({ behavior: 'instant', block: 'start' })
}
