# `enableUserCollection` feature flag

Status: implemented. Temporary switch, to be used while the collections feature is being reworked.

## Goal

Allow collections to be turned off without a deploy of the frontend. When the feature is
disabled, the collection pages are unreachable and every "create / add to collection" action
explains that the feature is temporarily unavailable and will be back soon.

## Flag

- `ImpressoFeatures.enableUserCollection?: { enabled: boolean }` (`src/models/ImpressoMetadata.ts`).
- Enabled by default: `DefaultImpressoFeatures` in `src/init.ts` sets `{ enabled: true }`. The
  backend `version` response can override it, because defaults are merged first.
- `useFeaturesStore().isUserCollectionEnabled` (`src/stores/features.ts`) falls back to `true`
  when the flag is missing entirely.
- `'enableUserCollection'` is in `FeatureKeys`, so staff get a runtime switch in `UserArea.vue`.

## Behaviour when disabled

| Entry point | Behaviour |
| --- | --- |
| `/collections` and `/collections/:id` | Router guard cancels the navigation and opens the info modal. On first load (no previous route) it redirects to `home`. |
| Header "Collections" link (`TheHeader.vue`) | Label struck through, with an `InfoButton` popover. Clicking the label opens the info modal via the guard. |
| Search "Query actions" dropdown (`pages/Search.vue`) | "Create Collection from Search Results" and "Add selected items to collection" are struck through. Clicking opens the info modal instead of the create modal. |
| `AddToCollectionButton.vue` (content item actions) | Replaced by a struck-through button that opens the info modal. |

## Implementation notes

- New view `ViewUserCollectionDisabled = 'user-collection-disabled'` (`src/constants.ts`, added to `Views`).
- `Modals.vue` renders it through the generic message `InfoModal`; texts are the
  `view_user-collection-disabled_*` i18n keys (English only).
- Route blocking is generic: a route with `meta.requiresFeature: '<getter name>'` is blocked by a
  `beforeEach` guard in `src/router/index.ts` when `useFeaturesStore()[getter]` is false.
  Currently only `/collections` uses it, with `isUserCollectionEnabled`. The guard's type only
  lists `isUserCollectionEnabled`; widen it if other routes use the mechanism.

## Not covered (yet)

- `enableAddToCollection` on content item cards in search results, and other collection actions
  in `TextReuseExplorerPage.vue`, `IssueViewerPage.vue`, `ContentItemPage.vue` and audio items.
  Entry points that go through `AddToCollectionButton.vue` are covered.
- Collection facets and filters (`type: 'collection'`) keep working, since they only read data.
- Translations other than English.

## Testing

- Set `window.impressoFeatures.enableUserCollection = { enabled: false }` or use the staff switch.
- Check: header link struck through with popover; navigating to `/collections` shows the modal and
  keeps the current page; direct load of `/collections` lands on home with the modal; Search
  dropdown items and the content item "Add to collection" button open the modal.
- Re-enable and check everything works as before.

## Cleanup

Remove the flag, getter, guard, `requiresFeature` meta, `ViewUserCollectionDisabled`, the i18n
keys and the conditional markup once collections are permanently back.
