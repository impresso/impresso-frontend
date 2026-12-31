import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { serializeFilters } from '@/logic/filters'
import router from '@/router'

vi.hoisted(() => vi.stubEnv('VITE_API_TRANSPORT', 'rest'))
vi.mock('@/pages/Search.vue', () => ({ __esModule: true, default: { template: '<div />' } }))
vi.mock('@/pages/SearchImages.vue', () => ({ __esModule: true, default: { template: '<div />' } }))

describe('links with the legacy filters parameter', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it.each([
    ['/search', 'search', 'string'],
    ['/search/images', 'searchImages', 'title']
  ] as const)('are converted before %s is shown', async (path, name, type) => {
    const filters = [{ type, q: ['titanic'] }]
    await router.push({ path, query: { f: JSON.stringify(filters), p: '2' }, hash: '#results' })

    const route = router.currentRoute.value
    expect(route.name).toBe(name)
    expect(route.query).toEqual({ sq: serializeFilters(filters), p: '2' })
    expect(route.hash).toBe('#results')
  })

  it('open the page if the parameter is invalid', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    await router.push({ path: '/search', query: { f: '[{' } })
    expect(router.currentRoute.value.name).toBe('search')
    expect(router.currentRoute.value.query).toEqual({ f: '[{' })
  })
})
