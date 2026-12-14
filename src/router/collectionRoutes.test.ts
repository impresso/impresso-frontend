import { describe, expect, it, vi } from 'vitest'
import { redirectLegacyCollectionTab } from './collectionRoutes'

vi.mock(
  '@/services',
  () =>
    new Proxy(
      {},
      {
        has: () => true,
        get: (_target, key) =>
          key === 'then' ? undefined : { find: vi.fn(), get: vi.fn(), create: vi.fn() }
      }
    )
)

describe('collection routes', () => {
  it('matches distinct overview and content item routes, including reserved-looking IDs', async () => {
    const { default: router } = await import('./index')
    const cases = [
      ['/collections', 'collections'],
      ['/collections/_all/views/content-items', 'collectionsContentItems'],
      ['/collections/_all', 'collection'],
      ['/collections/_all/content-items', 'collectionContentItems'],
      ['/collections/content-items', 'collection']
    ]
    for (const [path, name] of cases) {
      const resolved = router.resolve(path)
      expect(resolved.name).toBe(name)
      expect(resolved.meta.requiresAuth).toBe(true)
      expect(resolved.meta.requiresFeature).toBe('isUserCollectionEnabled')
    }
    expect(router.resolve({ name: 'collections' }).path).toBe('/collections')
    expect(router.resolve({ name: 'collection', params: { collection_id: 'abc' } }).path).toBe(
      '/collections/abc'
    )
  }, 30000)

  it('translates legacy tabs and keeps other query parameters and the hash', async () => {
    const { default: router } = await import('./index')
    const detail = router.resolve('/collections/abc?tab=articles&p=3&other=value#section')
    expect(redirectLegacyCollectionTab(detail)).toMatchObject({
      name: 'collectionContentItems',
      params: { collection_id: 'abc' },
      query: { p: '3', other: 'value' },
      hash: '#section',
      replace: true
    })
    expect(redirectLegacyCollectionTab(router.resolve('/collections?tab=ci'))).toMatchObject({
      name: 'collectionsContentItems'
    })
    expect(redirectLegacyCollectionTab(router.resolve('/collections?tab=invalid'))).toMatchObject({
      name: 'collections'
    })
    expect(redirectLegacyCollectionTab(router.resolve('/collections'))).toBeUndefined()
  })
})
