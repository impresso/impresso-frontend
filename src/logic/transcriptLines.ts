import type { ContentItem } from '@/models/generated/canonical/contentItem'

export type LineBox = [x: number, y: number, w: number, h: number]

export interface TranscriptLine {
  /** Index of the page the line is on. */
  pageIdx: number
  /** Position on the page, in image pixel units. */
  coords: LineBox
}

const LinesOfContext = 8

/**
 * Positions of the transcript lines on the facsimile, indexed like the line breaks.
 * Empty if they are not known or not reliable.
 */
export const getTranscriptLines = (contentItem?: ContentItem | null): TranscriptLine[] => {
  const facsimile = contentItem?.facsimile
  if (!facsimile || facsimile.isCoordinatesConverted === false) return []

  const lines = (facsimile.pages ?? []).flatMap((page, pageIdx) =>
    (page.lineCoordinates ?? []).map(coords => ({ pageIdx, coords }))
  )
  // With a different number of boxes, a line could point to the wrong place.
  return lines.length === facsimile.lineBreaks?.length ? lines : []
}

const getDistance = (value: number, start: number, length: number) =>
  Math.max(start - value, value - (start + length), 0)

/**
 * Index of the line at a point of the page, or of the nearest line if the point is
 * between lines. Undefined if the nearest line is more than two line heights away.
 */
export const findLineAtPoint = (
  lines: TranscriptLine[],
  point: { itemIdx: number; x: number; y: number }
): number | undefined => {
  let nearest: number | undefined
  let nearestDistance = Infinity
  lines.forEach(({ pageIdx, coords: [x, y, w, h] }, index) => {
    if (pageIdx !== point.itemIdx) return
    const distance = Math.hypot(getDistance(point.x, x, w), getDistance(point.y, y, h))
    if (distance < nearestDistance && distance <= 2 * h) {
      nearest = index
      nearestDistance = distance
    }
  })
  return nearest
}

/**
 * The area to show for a line: the line with its neighbours in the same column, so that
 * the text around it can be read. Fitting the line alone would zoom in too far.
 */
export const getLineContext = (lines: TranscriptLine[], index: number): LineBox => {
  const { pageIdx, coords } = lines[index]
  const [lineX, , lineW] = coords
  const neighbours = lines
    .slice(Math.max(0, index - LinesOfContext), index + LinesOfContext + 1)
    .filter(
      line =>
        line.pageIdx === pageIdx &&
        line.coords[0] < lineX + lineW &&
        line.coords[0] + line.coords[2] > lineX
    )
    .map(line => line.coords)

  const left = Math.min(...neighbours.map(([x]) => x))
  const top = Math.min(...neighbours.map(([, y]) => y))
  const right = Math.max(...neighbours.map(([x, , w]) => x + w))
  const bottom = Math.max(...neighbours.map(([, y, , h]) => y + h))
  return [left, top, right - left, bottom - top]
}
