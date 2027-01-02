<template>
  <marginalia-panel
    class="marginalia-panel"
    :isLeft="true"
    :sections="marginaliaSections.filter(({ isLeft }) => isLeft)"
    ref="marginaliaPanelLeft"
  />
  <div v-if="isError" class="error-overlay">
    <div class="error-message">
      <div class="error-description" v-if="errorKind === 'forbidden'">
        {{ $t('errorMessageForbidden') }}
      </div>
      <div class="error-description" v-else>
        {{ $t('errorMessageGeneric', { errorMessage: errorKind }) }}
      </div>
    </div>
  </div>
  <div
    v-else
    class="os-article-viewer"
    v-bind="$attrs"
    :style="{ 'font-size': `${fontSize}%` }"
    ref="container"
  ></div>
  <marginalia-panel
    class="marginalia-panel"
    :isLeft="false"
    :sections="marginaliaSections.filter(({ isLeft }) => !isLeft)"
    ref="marginaliaPanelRight"
  />
</template>

<script lang="ts">
import MarginaliaPanel from '@/components/modules/MarginaliaPanel.vue'
import {
  createOpenSeadragon,
  Viewer,
  getAuthOptions,
  isAuthRequired
} from '@/services/openseadragon'
import Openseadragon from 'openseadragon'
import { defineComponent, ref, type PropType, ComponentPublicInstance } from 'vue'

export interface Region {
  articleId: string
  pageId: string
  coords: { x: number; y: number; w: number; h: number }
}

function createPageOverlay(tiledImage: Openseadragon.TiledImage) {
  const overlay = window.document.createElement('div')
  overlay.setAttribute('class', 'overlay-page')
  const rect = tiledImage.getBounds()
  return { overlay, rect }
}

function createRegionOverlay(
  tiledImage: Openseadragon.TiledImage,
  region: Region,
  clickHandler: (articleId: string) => void
): { overlay: any; rect: Openseadragon.Rect } {
  const overlay = window.document.createElement('div')
  overlay.setAttribute('class', 'overlay-region')
  overlay.dataset.articleId = region.articleId

  overlay.addEventListener('mouseenter', event => {
    const overlayTarget = event.target as HTMLDivElement
    const articleId = overlayTarget.dataset.articleId

    overlayTarget.parentNode?.querySelectorAll(`[data-article-id=${articleId}]`).forEach(item => {
      item.classList.add('selected')
    })
  })

  new Openseadragon.MouseTracker({
    element: overlay,
    clickHandler: function (event: any) {
      if (!event.quick) return

      const overlayTarget = event?.originalEvent?.target as HTMLDivElement
      if (overlayTarget == null) return

      const articleId = overlayTarget.dataset.articleId as string
      clickHandler(articleId)
    }
  })

  overlay.addEventListener('mouseleave', event => {
    const overlayTarget = event.target as HTMLDivElement

    const articleId = overlayTarget.dataset.articleId

    overlayTarget.parentNode?.querySelectorAll(`[data-article-id=${articleId}]`).forEach(item => {
      item.classList.remove('selected')
    })
  })

  const rect = tiledImage.imageToViewportRectangle(
    region.coords.x,
    region.coords.y,
    region.coords.w,
    region.coords.h
  )

  return { overlay, rect }
}

function getMarginaliaOverlayRect(tiledImage: Openseadragon.TiledImage, isRight: boolean) {
  const { x, y, width, height } = tiledImage.getBounds()
  const factor = 2.5
  return isRight
    ? new Openseadragon.Rect(x + width, y, width / factor, height)
    : new Openseadragon.Rect(x - width / factor, y, width / factor, height)
}

const blackTileSource = {
  isPlaceholder: true,
  tileSize: 256,
  minLevel: 0,
  maxLevel: 0,
  getTileUrl: () =>
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mM0sXJ4CgAC7QGV4Z7MDgAAAABJRU5ErkJggg=='
}

const getCurrentItemIndex = (viewer: Viewer) => {
  let { x: currentX } = viewer.viewport.getCenter()
  const firstItemX = viewer.world.getItemAt(0).getBounds().x

  if (currentX < firstItemX) currentX = firstItemX

  const itemsBounds = [...Array(viewer.world.getItemCount()).keys()].map(i =>
    viewer.world.getItemAt(i).getBounds()
  )
  const currentItemIndex = itemsBounds.findIndex((item, index, bounds) => {
    if (index + 1 >= bounds.length) return true

    const previousItem = index > 0 ? bounds[index - 1] : undefined
    const nextItem = bounds[index + 1]

    const leftBoundary = previousItem
      ? previousItem.x + previousItem.width + (item.x - (previousItem.x + previousItem.width)) / 2
      : item.x
    const rightBoundary = item.x + item.width + (nextItem.x - (item.x + item.width)) / 2

    return currentX >= leftBoundary && currentX < rightBoundary
  })

  return currentItemIndex
}

const DefaultZoomLevel = 0.0008
const MaxFontSizePc = 100

export interface MarginaliaSection {
  title: string
  items: string[]
  isLeft: boolean
}

export interface Data {
  viewer?: Viewer
  currentPageIndex: number
  initialFitCompleted: boolean
  currentOverlays: HTMLDivElement[]
  currentZoomLevel: number

  /** Indices of pages that have been fully loaded. */
  loadedPages: Set<number>

  /** Indices of real pages added (without placeholder) */
  realPages: Set<number>

  /** How many neighbour pages load left and right of the current page. */
  neighboursToLoad: number

  /** A local variable that indicates dragging is active, preventing LISTENING on page change events while dragging.*/
  isDragging: boolean
  /** The kind of error that occurred when trying to load a tile or image. */
  errorKind?: 'forbidden' | 'unknown'
}

export default defineComponent({
  data: (): Data => ({
    viewer: undefined,
    currentPageIndex: 0,
    initialFitCompleted: false,
    currentOverlays: [],
    currentZoomLevel: DefaultZoomLevel,
    loadedPages: new Set(),
    realPages: new Set(),
    neighboursToLoad: 2,
    isDragging: false,
    errorKind: undefined
  }),
  setup() {
    const container = ref<HTMLElement | undefined>()
    const marginaliaPanelLeft = ref<ComponentPublicInstance | undefined>()
    const marginaliaPanelRight = ref<ComponentPublicInstance | undefined>()

    return {
      container,
      marginaliaPanelLeft,
      marginaliaPanelRight
    }
  },
  props: {
    pages: {
      /**
       * Array of page URLs.
       */
      type: Array as PropType<string[]>,
      default: () => [],
      required: true
    },
    defaultCurrentPageIndex: {
      type: Number,
      default: 0
    },
    article: Object,
    regions: {
      type: Array as PropType<Region[]>,
      default: () => []
    },
    marginaliaSections: {
      type: Array as PropType<MarginaliaSection[]>,
      default: () => []
    }
  },
  emits: ['page-changed', 'article-selected'],
  methods: {
    async getViewer(): Promise<Viewer> {
      await this.$nextTick()

      if (this.viewer != null) return this.viewer

      this.viewer = createOpenSeadragon({
        element: this.container,
        immediateRender: true,
        showNavigationControl: false,
        // animationTime: 0,
        gestureSettingsMouse: {
          clickToZoom: false,
          dblClickToZoom: true
        },
        defaultZoomLevel: DefaultZoomLevel,
        collectionMode: true,
        collectionRows: 1,
        // collectionTileSize:   512,
        collectionTileMargin: 16
        // debugMode: true
      })

      // Handle failure to open a tile source
      this.viewer.addHandler('open-failed', event => {
        if (event.message && event.message.includes('403')) {
          this.errorKind = 'forbidden'
        } else {
          this.errorKind = 'unknown'
        }
        console.error('[IIIFViewer] @open-failed:', event)
      })

      // Handle failure to load individual tiles
      this.viewer.addHandler('tile-load-failed', event => {
        if (event.message && event.message.includes('load aborted')) {
          this.errorKind = 'forbidden'
        } else {
          this.errorKind = 'unknown'
        }
        console.error('[IIIFViewer] @tile-load-failed:', event)
      })

      const viewportChangeHandler = () => {
        const viewer = this.viewer
        if (!viewer) return

        if (viewer.world.getItemCount() === 0) return

        const currentItemIndex = getCurrentItemIndex(viewer)

        if (currentItemIndex !== this.currentPageIndex && this.initialFitCompleted) {
          this.currentPageIndex = currentItemIndex
          this.$emit('page-changed', this.currentPageIndex)
        }
      }

      this.viewer.addHandler('viewport-change', viewportChangeHandler)
      this.$emit('page-changed', this.currentPageIndex)

      this.viewer.addHandler('zoom', ({ zoom }) => {
        if (zoom == null) return
        this.currentZoomLevel = zoom
      })

      const onCanvasDrag = () => {
        this.isDragging = true
      }
      const onAnimationFinish = () => {
        console.debug('[OpenSeadragonArticleViewer] Animation finished')
        this.isDragging = false
      }
      this.viewer.addHandler('canvas-drag', onCanvasDrag)
      this.viewer.addHandler('animation-finish', onAnimationFinish)

      this.viewer.world.addHandler('add-item', async evt => {
        const image = evt.item
        const index = this.viewer.world.getIndexOfItem(image)
        if (index === this.currentPageIndex || this.isCurrentPageLoaded()) image.setOpacity(1)

        image.addHandler('bounds-change', evt => {
          const image = evt.eventSource
          const imageIndex = this.viewer.world.getIndexOfItem(image)

          if (imageIndex === this.currentPageIndex) {
            this.applyMarginaliaAndOverlay(this.viewer, image)

            const { width, height } = image.getBounds()
            const isNominal = width === 1 || height === 1

            if (!this.initialFitCompleted && !isNominal) {
              this.viewer.viewport.fitBounds(image.getBounds(), true)
              this.viewer.viewport.zoomTo(DefaultZoomLevel)
              this.initialFitCompleted = true
            }
          }
        })

        image.addHandler('fully-loaded-change', evt => {
          const image = evt.eventSource
          const imageIndex = this.viewer.world.getIndexOfItem(image)

          if (evt.fullyLoaded) {
            this.loadedPages.add(imageIndex)
            if (this.isCurrentPageLoaded()) this.showLoadedRange()
          } else {
            this.loadedPages.delete(imageIndex)
          }
        })
      })

      return this.viewer
    },
    isCurrentPageLoaded(): boolean {
      const image = this.viewer?.world.getItemAt(this.currentPageIndex)
      if (!image || (image.source as { isPlaceholder?: boolean }).isPlaceholder) return false
      return image.getFullyLoaded()
    },
    /**
     * Pages are added with opacity 0, because OpenSeadragon loads no tiles for them.
     * So the neighbours only start to load when the current page is complete.
     */
    showLoadedRange() {
      this.realPages.forEach(idx => this.viewer?.world.getItemAt(idx)?.setOpacity(1))
    },
    async updateCurrentPage() {
      if (this.viewer == null || this.isDragging) return
      const newIndex = this.currentPageIndex
      const image = this.viewer.world.getItemAt(newIndex)
      if (!image) return
      const currentItemIndex = getCurrentItemIndex(this.viewer)

      if (currentItemIndex !== newIndex) {
        this.viewer.viewport.panTo(image.getBounds().getCenter(), true)
      }

      image.setOpacity(1)
      if (this.isCurrentPageLoaded()) this.showLoadedRange()

      await this.applyMarginaliaAndOverlay(this.viewer, image)

      const loadFrom = Math.max(newIndex - this.neighboursToLoad, 0)
      const loadTo = Math.min(newIndex + this.neighboursToLoad, this.pages.length - 1)
      const indicesRange = [...Array(loadTo - loadFrom + 1).keys()].map(i => i + loadFrom)

      indicesRange.forEach(idx => {
        if (this.realPages.has(idx)) return

        const tiledImage = this.viewer.world.getItemAt(idx)
        if (tiledImage == null) return

        const page = this.pages[idx]
        const { x, y, width } = tiledImage.getBounds()

        this.viewer.addTiledImage({
          tileSource: page,
          ...(isAuthRequired(page) ? getAuthOptions() : {}),
          index: idx,
          x,
          y,
          width,
          opacity: 0,
          replace: true
        })

        this.realPages.add(idx)
      })
    },
    async applyMarginaliaAndOverlay(
      viewer: Openseadragon.Viewer,
      tiledImage: Openseadragon.TiledImage
    ) {
      this.currentOverlays.forEach(overlay => viewer.removeOverlay(overlay))
      this.currentOverlays = []

      const regions = this.regions
      const article = this.article

      // page overlay (page selection background)
      const { overlay, rect } = createPageOverlay(tiledImage)
      viewer.addOverlay(overlay, rect)

      this.currentOverlays = regions.map(region => {
        const { overlay, rect } = createRegionOverlay(tiledImage, region, articleId => {
          this.$emit('article-selected', articleId)
        })
        if (article?.id && region.articleId === article.id) {
          overlay.classList.add('active')
        }
        viewer.addOverlay(overlay, rect)

        return overlay
      })
      this.currentOverlays.push(overlay)

      if (this.marginaliaPanelLeft == null || this.marginaliaPanelRight == null) {
        return
      }

      // marginalia repositioning
      viewer.removeOverlay(this.marginaliaPanelLeft.$el)
      viewer.addOverlay(this.marginaliaPanelLeft.$el, getMarginaliaOverlayRect(tiledImage, false))

      viewer.removeOverlay(this.marginaliaPanelRight?.$el)
      viewer.addOverlay(this.marginaliaPanelRight?.$el, getMarginaliaOverlayRect(tiledImage, true))
    }
  },
  mounted() {
    this.currentPageIndex = this.defaultCurrentPageIndex
  },
  computed: {
    /** @returns {number} */
    fontSize() {
      const newFontSize = ((this.currentZoomLevel * 0.7) / DefaultZoomLevel) * MaxFontSizePc
      return newFontSize > MaxFontSizePc ? MaxFontSizePc : newFontSize
    },
    errorCode() {
      return this.errorKind === 'forbidden' ? '403' : '500'
    },
    errorTitle() {
      return this.errorKind === 'forbidden' ? 'Forbidden' : 'Error'
    },
    errorDescription() {
      return this.errorKind === 'forbidden'
        ? 'You do not have permission to view this content'
        : 'There was a problem loading the image'
    },
    isError() {
      return this.errorKind !== undefined
    }
  },

  watch: {
    pages: {
      async handler(pages: string[]) {
        if (pages == null) return

        this.errorKind = undefined

        const viewer = await this.getViewer()
        this.realPages.clear()
        this.loadedPages.clear()
        viewer.world.removeAll()
        this.initialFitCompleted = false

        // all placeholders get the size of the page that is shown first
        const firstPage = pages[this.currentPageIndex] ?? pages[0]
        const authIsRequired = isAuthRequired(firstPage)

        const infoRes = await fetch(firstPage, {
          headers: {
            ...(authIsRequired ? getAuthOptions().ajaxHeaders : {})
          }
        })
        const info = await infoRes.json()
        if (infoRes.status === 403) {
          this.errorKind = 'forbidden'
          return
        } else if (!infoRes.ok) {
          this.errorKind = 'unknown'
          return
        }

        pages.forEach((page, idx) => {
          console.log('[OpenSeadragonArticleViewer] Adding page', idx, page)
          if (
            idx < Math.max(0, this.currentPageIndex - this.neighboursToLoad) ||
            idx >
              Math.min(
                pages.length - 1,
                this.currentPageIndex + this.neighboursToLoad
              )
          ) {
            viewer.addTiledImage({
              tileSource: {
                ...blackTileSource,
                width: info.width,
                height: info.height
              },
              index: idx
            })
          } else {
            this.realPages.add(idx)

            viewer.addTiledImage({
              tileSource: page,
              ...(isAuthRequired(page) ? getAuthOptions() : {}),
              opacity: idx === this.currentPageIndex ? 1 : 0,
              index: idx
            })
          }
        })
      },
      immediate: true,
      deep: true
    },
    defaultCurrentPageIndex: {
      handler(idx: number) {
        if (this.currentPageIndex !== idx) {
          this.currentPageIndex = idx
        }
      },
      immediate: true
    },
    currentPageIndex: {
      handler() {
        this.updateCurrentPage()
      }
    },
    isDragging(isDragging: boolean) {
      if (!isDragging) this.updateCurrentPage()
    },
    'article.id': {
      async handler() {
        if (this.viewer == null) return
        const image = this.viewer.world.getItemAt(this.currentPageIndex)
        if (image == null) return
        await this.applyMarginaliaAndOverlay(this.viewer, image)
      }
    },
    regions: {
      async handler() {
        console.debug('[OpenSeadragonArticleViewer] Regions changed, updating overlays')
        if (this.viewer == null) return
        const image = this.viewer.world.getItemAt(this.currentPageIndex)
        if (image == null) return
        await this.applyMarginaliaAndOverlay(this.viewer, image)
      },
      immediate: true,
      deep: true
    }
  },
  components: {
    MarginaliaPanel
  }
})
</script>

<style lang="scss">
@use 'sass:color';
@use '@/assets/legacy/bootstrap-impresso-theme-variables.scss' as *;

.os-article-viewer {
  height: 100%;
  width: 100%;
}

.marginalia-panel {
  display: none;
}

div.overlay-page {
  box-shadow: 0 0 40px #0005;
  pointer-events: none;
}

.overlay-region {
  background-color: color.adjust($clr-accent-secondary, $alpha: -1);
  transition: background-color 300ms;
  cursor: pointer;

  &.selected {
    background-color: color.adjust($clr-accent-secondary, $alpha: -0.8);
  }
  &.active {
    background-color: color.adjust($clr-accent-secondary, $alpha: -0.5);
    cursor: inherit;
  }
}

@supports (mix-blend-mode: multiply) {
  div.overlay-region {
    mix-blend-mode: multiply;
  }
}

.error-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.7);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.error-message {
  background-color: white;
  padding: 2rem;
  border-radius: 8px;
  text-align: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  max-width: 80%;
}

.error-code {
  font-size: 4rem;
  font-weight: bold;
  color: #e74c3c;
  margin-bottom: 1rem;
}

.error-title {
  font-size: 1.5rem;
  font-weight: bold;
  margin-bottom: 1rem;
}

.error-description {
  color: #555;
}
</style>

<i18n lang="json">
{
  "en": {
    "errorMessageForbidden": "This image is available with a different plan or special membership. Please check your subscription details.",
    "errorMessageGeneric": "We ran into a problem while loading the image. Details: { errorMessage }. Please try again later or contact support if the problem persists."
  }
}
</i18n>
