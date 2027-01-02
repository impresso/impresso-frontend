import { describe, expect, it } from 'vitest'
import type { ContentItem } from '@/models/generated/canonical/contentItem'
import { getAnnotateTextTree, type AnnotationTreeChild } from '@/logic/articleAnnotations'
import {
  findLineAtPoint,
  getLineContext,
  getTranscriptLines,
  type LineBox,
  type TranscriptLine
} from '@/logic/transcriptLines'

const item = (facsimile: ContentItem['facsimile']): ContentItem => ({ id: 'item', facsimile })
const line = (pageIdx: number, ...coords: LineBox): TranscriptLine => ({ pageIdx, coords })

describe('getTranscriptLines', () => {
  const pages = [{ lineCoordinates: [[1, 2, 3, 4]] }, { lineCoordinates: [[5, 6, 7, 8]] }] as {
    lineCoordinates: LineBox[]
  }[]

  it('numbers the lines of all pages like the line breaks', () => {
    expect(getTranscriptLines(item({ lineBreaks: [10, 20], pages }))).toEqual([
      line(0, 1, 2, 3, 4),
      line(1, 5, 6, 7, 8)
    ])
  })

  it('returns nothing without reliable coordinates', () => {
    expect(getTranscriptLines(undefined)).toEqual([])
    expect(getTranscriptLines(item({ lineBreaks: [10, 20], pages: [{}, {}] }))).toEqual([])
    expect(getTranscriptLines(item({ lineBreaks: [10, 20, 30], pages }))).toEqual([])
    expect(
      getTranscriptLines(item({ lineBreaks: [10, 20], pages, isCoordinatesConverted: false }))
    ).toEqual([])
  })

  it('uses the same index as the lines of the annotated text', () => {
    const lineIndexes = (children: AnnotationTreeChild[]): number[] =>
      children.flatMap(child =>
        typeof child === 'string'
          ? []
          : child.entity.kind === 'line'
            ? [child.entity.lineIndex as number]
            : lineIndexes(child.children)
      )
    const { children } = getAnnotateTextTree('one two three four', [], [3, 7, 13], [8])
    expect([...new Set(lineIndexes(children))]).toEqual([0, 1, 2, 3])
  })
})

describe('findLineAtPoint', () => {
  // two columns
  const lines = [
    line(0, 0, 0, 100, 10),
    line(0, 0, 20, 100, 10),
    line(0, 120, 0, 100, 10),
    line(1, 0, 0, 100, 10)
  ]

  it('finds the line at the point, on the right page', () => {
    expect(findLineAtPoint(lines, { itemIdx: 0, x: 50, y: 25 })).toBe(1)
    expect(findLineAtPoint(lines, { itemIdx: 0, x: 130, y: 5 })).toBe(2)
    expect(findLineAtPoint(lines, { itemIdx: 1, x: 50, y: 5 })).toBe(3)
  })

  it('finds the nearest line for a point between lines', () => {
    expect(findLineAtPoint(lines, { itemIdx: 0, x: 50, y: 17 })).toBe(1)
    expect(findLineAtPoint(lines, { itemIdx: 0, x: 50, y: 12 })).toBe(0)
  })

  it('finds nothing far from any line', () => {
    expect(findLineAtPoint(lines, { itemIdx: 0, x: 50, y: 90 })).toBeUndefined()
    expect(findLineAtPoint([], { itemIdx: 0, x: 50, y: 5 })).toBeUndefined()
  })
})

describe('getLineContext', () => {
  it('shows eight lines before and after, in the same column and on the same page', () => {
    const column = (pageIdx: number, x: number) =>
      Array.from({ length: 20 }, (_, i) => line(pageIdx, x, i * 20, 100, 10))
    const lines = [...column(0, 0), ...column(0, 120), ...column(1, 120)]

    expect(getLineContext(lines, 10)).toEqual([0, 40, 100, 330])
    // the last line of the first column is followed by the second column
    expect(getLineContext(lines, 19)).toEqual([0, 220, 100, 170])
    // the last line of the first page is followed by the second page
    expect(getLineContext(lines, 39)).toEqual([120, 220, 100, 170])
  })
})
