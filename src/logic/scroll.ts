/** The closest ancestor that scrolls vertically, or the document. */
function getScrollport(element: Element): Element {
  let parent = element.parentElement
  while (parent) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent
    parent = parent.parentElement
  }
  return document.documentElement
}

/**
 * Scroll to the start of a list, unless the list already starts on the screen.
 * @param start element in front of the first item
 * @param minVisible height in pixels of the first item that has to be visible
 */
export function scrollToListStart(start: Element, minVisible = 120): void {
  const scrollport = getScrollport(start)
  const isDocument = scrollport === document.documentElement
  const { top, bottom } = isDocument
    ? { top: 0, bottom: window.innerHeight }
    : scrollport.getBoundingClientRect()
  const position = start.getBoundingClientRect().top
  if (position >= top && position + minVisible <= bottom) return
  start.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
