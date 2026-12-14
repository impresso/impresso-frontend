import type { RouteLocationNormalized, RouteLocationRaw } from 'vue-router'
import { Routes } from '@/router/routes'

/** Upgrade legacy tab query links without losing other query parameters or hashes. */
export function redirectLegacyCollectionTab(
  to: RouteLocationNormalized
): RouteLocationRaw | undefined {
  if ((to.name !== 'collections' && to.name !== 'collection') || to.query.tab == null) return
  const { tab, ...query } = to.query
  const name =
    to.name === 'collections' && tab === 'ci'
      ? Routes.collections.children.overview.children.contentItems.name
      : to.name === 'collection' && tab === 'articles'
        ? Routes.collections.children.collection.children.contentItems.name
        : to.name
  return { name, params: to.params, query, hash: to.hash, replace: true }
}
