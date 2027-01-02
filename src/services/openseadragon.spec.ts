import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createOpenSeadragon, withWidthOnly } from './openseadragon'

const mocks = vi.hoisted(() => ({ addHandler: vi.fn() }))
vi.mock('openseadragon', () => ({
  default: () => ({ world: { addHandler: mocks.addHandler } })
}))
vi.mock('@/services', () => ({ getAuthenticationToken: () => undefined }))

const impresso = 'https://impresso-project.ch/media/iiif/JDG-1950-03-01-a-p0001'
const bnf = 'https://openapi.bnf.fr/iiif/image/v3/ark:/12148/bpt6k6152149/f3'

describe('withWidthOnly', () => {
  it.each([
    [`${impresso}/full/364,525/0/default.jpg`, `${impresso}/full/364,/0/default.jpg`],
    [
      `${impresso}/0,2048,2048,2048/1024,1024/0/default.jpg`,
      `${impresso}/0,2048,2048,2048/1024,/0/default.jpg`
    ],
    ['/proxy/iiif/p0001/full/364,525/0/default.jpg', '/proxy/iiif/p0001/full/364,/0/default.jpg']
  ])('asks the Impresso image server for the width only: %s', (url, expected) => {
    expect(withWidthOnly(url)).toBe(expected)
  })

  it.each([
    `${impresso}/full/max/0/default.jpg`,
    `${impresso}/full/364,/0/default.jpg`,
    `${bnf}/full/648,852/0/default.webp`
  ])('keeps other addresses: %s', url => {
    expect(withWidthOnly(url)).toBe(url)
  })
})

describe('createOpenSeadragon', () => {
  beforeEach(() => mocks.addHandler.mockClear())

  it('uses these addresses for the tiles of every image that is added', () => {
    createOpenSeadragon({})
    const [event, handler] = mocks.addHandler.mock.calls[0]
    expect(event).toBe('add-item')

    const source = {
      server: impresso,
      getTileUrl(level: number, x: number, y: number) {
        return `${this.server}/${x},${y},8,8/${level},9/0/default.jpg`
      }
    }
    handler({ item: { source } })
    expect(source.getTileUrl(4, 1, 2)).toBe(`${impresso}/1,2,8,8/4,/0/default.jpg`)
  })
})
