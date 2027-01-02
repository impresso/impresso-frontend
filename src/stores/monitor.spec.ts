import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useMonitorStore } from '@/stores/monitor'

const services = vi.hoisted(() => ({
  getEntity: vi.fn(),
  findItems: vi.fn(),
  getFacet: vi.fn()
}))

vi.mock('@/services', () => ({
  contentItems: { find: services.findItems },
  searchFacets: { get: services.getFacet },
  entities: { get: services.getEntity }
}))

describe('monitor store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
  })

  it.each([
    { type: 'person', id: 'Q254', description: 'Austrian composer' },
    { type: 'location', id: 'Q72', description: 'City in Switzerland' }
  ] as const)('loads the Wikidata preview for a $type', async ({ type, id, description }) => {
    const wikidata = { descriptions: { en: description } }
    services.getEntity.mockResolvedValue({ id, type, wikidataId: id, wikidata })
    services.getFacet.mockResolvedValue({ buckets: [] })
    services.findItems.mockResolvedValue({ pagination: { total: 0 } })
    const monitor = useMonitorStore()

    await monitor.setItem({ item: { id }, type })

    expect(services.getEntity).toHaveBeenCalledWith(id)
    expect(monitor.item).toMatchObject({ id, wikidataId: id, wikidata })
  })

  it('uses the matching content item total, not the number of year buckets', async () => {
    services.getFacet.mockResolvedValue({
      numBuckets: 2,
      buckets: [{ value: '1900', count: 10 }, { value: '1901', count: 20 }]
    })
    services.findItems.mockResolvedValue({ pagination: { total: 37 } })
    const monitor = useMonitorStore()
    monitor.item = { id: 'item-1' }
    monitor.type = 'person'
    monitor.filters = [{ type: 'language', q: 'de' }]
    monitor.applyCurrentSearchFilters = true

    await monitor.loadItemTimeline()

    expect(monitor.itemCountRelated).toBe(37)
    expect(services.findItems).toHaveBeenCalledWith({
      query: {
        filters: [{ type: 'person', q: 'item-1' }, { type: 'language', q: 'de' }],
        limit: 0
      }
    })
    expect(monitor.isPendingTimeline).toBe(false)
  })

  it('does not replace a newer timeline and count with an older response', async () => {
    let resolveOldFacet!: (value: object) => void
    let resolveOldItems!: (value: object) => void
    services.getFacet
      .mockReturnValueOnce(new Promise(resolve => (resolveOldFacet = resolve)))
      .mockResolvedValueOnce({ numBuckets: 1, buckets: [{ value: '1901', count: 5 }] })
    services.findItems
      .mockReturnValueOnce(new Promise(resolve => (resolveOldItems = resolve)))
      .mockResolvedValueOnce({ pagination: { total: 5 } })

    const monitor = useMonitorStore()
    monitor.type = 'person'
    monitor.item = { id: 'old' }
    const oldRequest = monitor.loadItemTimeline()
    monitor.item = { id: 'new' }
    await monitor.loadItemTimeline()
    resolveOldFacet({ numBuckets: 1, buckets: [{ value: '1900', count: 99 }] })
    resolveOldItems({ pagination: { total: 99 } })
    await oldRequest

    expect(monitor.itemCountRelated).toBe(5)
    expect(monitor.timeline[0]).toMatchObject({ t: 1901, w: 5 })
  })
})
