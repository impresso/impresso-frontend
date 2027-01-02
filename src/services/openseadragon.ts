import OpenSeadragon from 'openseadragon'
import { getAuthenticationToken } from '@/services'
import { defaultAuthCondition, requiresCredentials } from '@/util/imageAuth'
import { getAuthHeaders } from '@/util/auth'

type Options = OpenSeadragon.Options

export type Viewer = OpenSeadragon.Viewer
export type Rect = OpenSeadragon.Rect
export type TiledImage = OpenSeadragon.TiledImage

/** Taken from openseadragon index.d.ts. Doesn't have a name. */
interface ThingWithLevels {
  type: string
  levels: Array<{
    url: string
    height: number
    width: number
  }>
}

/** Taken from openseadragon index.d.ts. Doesn't have a name. */
interface ImageContainer {
  Image: {
    xmlns?: string | undefined
    Url: string
    Format: string
    Overlap: string
    TileSize: string
    Size: {
      Width: string
      Height: string
    }
  }
}

const isImageContainer = (value: any): value is ImageContainer => value?.Image?.Url != null

const isThingWithLevels = (value: any): value is ThingWithLevels =>
  value?.levels != null &&
  (value as ThingWithLevels).levels.every(item => typeof item.url === 'string')

export const isAuthRequired = (tileSources: Options['tileSources']) => {
  if (typeof tileSources === 'string') {
    return defaultAuthCondition(tileSources)
  } else if (isThingWithLevels(tileSources)) {
    return tileSources.levels.some(item => defaultAuthCondition(item.url))
  } else if (isImageContainer(tileSources)) {
    return defaultAuthCondition(tileSources.Image.Url)
  }
  return false
}

export const getAuthOptions = (): Pick<
  Options,
  'loadTilesWithAjax' | 'ajaxHeaders' | 'ajaxWithCredentials'
> => {
  const token = getAuthenticationToken()
  return token != null
    ? {
        loadTilesWithAjax: true,
        ajaxHeaders: getAuthHeaders(token),
        ajaxWithCredentials: true
      }
    : {}
}

/**
 * Ask the Impresso image server for the width only (`/364,/` instead of `/364,525/`).
 * The image has the same size, but the server makes it several times faster (#2297).
 * Addresses of other image servers stay as they are.
 */
export const withWidthOnly = (tileUrl: string): string =>
  requiresCredentials(tileUrl) ? tileUrl.replace(/\/(\d+),\d+(\/[^/]+\/[^/]+)$/, '/$1,$2') : tileUrl

const useWidthOnlyTiles = ({ item }: OpenSeadragon.AddItemWorldEvent) => {
  const source = item.source
  const getTileUrl = source.getTileUrl.bind(source)
  source.getTileUrl = (level, x, y) => {
    const url = getTileUrl(level, x, y)
    return typeof url === 'string' ? withWidthOnly(url) : url
  }
}

/**
 * A wrapper around OpenSeadragon that handles authentication
 * and asks for tiles in the form that is fastest for the Impresso image server.
 */
export const createOpenSeadragon = (options: Options) => {
  const authRequired = isAuthRequired(options.tileSources)

  const viewer = OpenSeadragon({
    ...options,
    ...(authRequired ? getAuthOptions() : {})
  })
  viewer.world.addHandler('add-item', useWidthOnlyTiles)
  return viewer
}
