import { computed, nextTick, provide, ref, watch } from 'vue'
import type { ComputedRef, InjectionKey, Ref } from 'vue'
import type { ContentItem } from '@/models/generated/canonical/contentItem'
import type { ImageHighlight, ImagePoint, OverlayCoords } from '@/components/modules/IIIFViewer.vue'
import {
  findLineAtPoint,
  getLineContext,
  getTranscriptLines,
  type LineBox
} from '@/logic/transcriptLines'

/** What a line of the transcript needs to know to be linked to the facsimile. */
export interface TranscriptLinesContext {
  selected: Ref<number | undefined>
  /** The line that can be reached with the Tab key. */
  tabStop: ComputedRef<number>
  hasCoordinates: (line: number) => boolean
}

export const TranscriptLinesKey: InjectionKey<TranscriptLinesContext> = Symbol('transcriptLines')

interface FacsimileViewer {
  recenterToCoords: (coords: OverlayCoords, itemIdx?: number) => void
  resetView: (itemIdx?: number) => void
}

const toOverlayCoords = ([x, y, w, h]: LineBox): OverlayCoords => ({ x, y, w, h })

const getLineElement = (event: Event) =>
  (event.target as Element | null)?.closest<HTMLElement>('[data-line]') ?? null

const getLineIndex = (element: HTMLElement | null) =>
  element ? Number(element.dataset.line) : undefined

/**
 * Links the lines of a transcript to their position on the facsimile, in both directions.
 * Without line coordinates, all handlers do nothing and return `false`.
 *
 * @param contentItem the content item shown in the transcript and on the facsimile.
 * @param viewer the `IIIFViewer` with one image per page of the content item.
 * @param transcript the element that contains the transcript.
 */
export const useTranscriptLines = (
  contentItem: () => ContentItem | null | undefined,
  viewer: Ref<FacsimileViewer | null>,
  transcript: Ref<HTMLElement | null>
) => {
  const lines = computed(() => getTranscriptLines(contentItem()))
  const selected = ref<number>()
  const hovered = ref<number>()

  const hasCoordinates = (line: number) => line < lines.value.length

  provide(TranscriptLinesKey, {
    selected,
    tabStop: computed(() => selected.value ?? 0),
    hasCoordinates
  })

  watch(
    () => contentItem()?.id,
    () => {
      selected.value = undefined
      hovered.value = undefined
    }
  )

  /** The line to mark on the facsimile. */
  const highlight = computed<ImageHighlight | null>(() => {
    const line = lines.value[hovered.value ?? selected.value ?? -1]
    return line ? { itemIdx: line.pageIdx, coords: toOverlayCoords(line.coords) } : null
  })

  const toggleLine = (line: number) => {
    if (selected.value === line) {
      selected.value = undefined
      viewer.value?.resetView(lines.value[line].pageIdx)
      return
    }
    selected.value = line
    viewer.value?.recenterToCoords(
      toOverlayCoords(getLineContext(lines.value, line)),
      lines.value[line].pageIdx
    )
  }

  /** @returns true if a line was clicked, so that the region is not selected as well. */
  const onTranscriptClick = (event: MouseEvent): boolean => {
    const line = getLineIndex(getLineElement(event))
    if (line === undefined) {
      selected.value = undefined
      return false
    }
    // Do not move the facsimile when the user selects text to copy it.
    if (!window.getSelection()?.toString()) toggleLine(line)
    return true
  }

  const onTranscriptHover = (event: Event) => {
    hovered.value = getLineIndex(getLineElement(event))
  }

  const onTranscriptLeave = () => {
    hovered.value = undefined
  }

  const onTranscriptKeydown = (event: KeyboardEvent) => {
    const element = getLineElement(event)
    // Named entities within a line have their own keys.
    if (!element || event.target !== element) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      toggleLine(Number(element.dataset.line))
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const elements = [...(transcript.value?.querySelectorAll<HTMLElement>('[data-line]') ?? [])]
      const step = event.key === 'ArrowDown' ? 1 : -1
      elements[elements.indexOf(element) + step]?.focus()
    }
  }

  /** @returns true if there is a line at this point of the facsimile. */
  const onFacsimileClick = (point: ImagePoint): boolean => {
    const line = findLineAtPoint(lines.value, point)
    if (line === undefined) {
      selected.value = undefined
      return false
    }
    selected.value = line
    nextTick(() => {
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      transcript.value
        ?.querySelector(`[data-line="${line}"]`)
        ?.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'auto' : 'smooth' })
    })
    return true
  }

  return {
    highlight,
    /** Listeners for the element that contains the transcript. */
    transcriptListeners: {
      mouseover: onTranscriptHover,
      mouseleave: onTranscriptLeave,
      focusin: onTranscriptHover,
      focusout: onTranscriptLeave,
      keydown: onTranscriptKeydown
    },
    onTranscriptClick,
    onFacsimileClick
  }
}
