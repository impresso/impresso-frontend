import { flushPromises, shallowMount } from '@vue/test-utils'
import axios from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AuthImg from '@/components/AuthImg.vue'
import IIIFFragment from '@/components/IIIFFragment.vue'

vi.mock('axios')
vi.mock('@/services', () => ({ getAuthenticationToken: () => null }))

const iiif = 'https://example.org/iiif/1'

// A BCUL page: Scriptorium refuses images larger than 800 pixels per side
const level1Page = {
  width: 1261,
  height: 2007,
  sizes: [
    { width: 150, height: 239 },
    { width: 300, height: 477 },
    { width: 450, height: 716 }
  ],
  profile: 'level1'
}

const getSize = async (info: object, props: object) => {
  vi.mocked(axios.get).mockResolvedValue({ data: info })
  const wrapper = shallowMount(IIIFFragment, {
    props: { iiif: `${iiif}/info.json`, ...props },
    global: { mocks: { $t: (key: string) => key } }
  })
  await flushPromises()
  const [region, size] = wrapper
    .findComponent(AuthImg)
    .props('src')
    .slice(iiif.length + 1)
    .split('/')
  return { region, size }
}

const fitTo = (x: number, y: number, w: number, h: number) => ({
  fitToRegions: true,
  regions: [{ coords: { x, y, w, h } }]
})

describe('IIIFFragment size', () => {
  beforeEach(() => vi.clearAllMocks())

  it('limits the height of a tall region to the listed sizes', async () => {
    expect(await getSize(level1Page, { size: '250,', ...fitTo(313, 211, 681, 1526) })).toEqual({
      region: '313,211,681,1526',
      size: ',716'
    })
  })

  it('limits the width of a wide region when a height is requested', async () => {
    const { size } = await getSize(level1Page, { size: ',300', ...fitTo(0, 0, 1200, 100) })
    expect(size).toBe('716,')
  })

  it('keeps the requested width when the region stays within the limit', async () => {
    const { size } = await getSize(level1Page, { size: '250,', ...fitTo(0, 0, 1000, 400) })
    expect(size).toBe('450,')
  })

  it('keeps the proportions of a region with a best fit size', async () => {
    const { size } = await getSize(level1Page, { size: '!496,480', ...fitTo(0, 0, 1000, 400) })
    expect(size).toBe('450,')
  })

  it('does not enlarge a small region', async () => {
    const { size } = await getSize(level1Page, { size: '250,', ...fitTo(0, 0, 200, 400) })
    expect(size).toBe(',400')
  })

  it('applies to coords as well', async () => {
    const { size } = await getSize(level1Page, {
      size: '250,',
      coords: { x: 313, y: 211, w: 681, h: 1526 }
    })
    expect(size).toBe(',716')
  })

  it('does not change the size of a whole page', async () => {
    expect(await getSize(level1Page, { size: '250,' })).toEqual({ region: 'full', size: '450,' })
  })

  it('does not change the size on other servers', async () => {
    const tall = fitTo(313, 211, 681, 1526)
    expect(
      (await getSize({ ...level1Page, profile: 'level2' }, { size: '250,', ...tall })).size
    ).toBe('250,')
    expect(
      (await getSize({ ...level1Page, sizes: undefined }, { size: '250,', ...tall })).size
    ).toBe('250,')
  })
})
