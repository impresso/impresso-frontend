# Collection pages: Vue 3 and nested routes

Status: **implemented; live backend and Storybook interaction checks remain to be verified**.

## Goal and scope

Rebuild the collection overview and detail experiences as Vue 3 Composition API
pages with `<script setup lang="ts">`, following `.agents/skills/create-a-page`.
Use nested views and reuse `ItemOverview.vue` and `ListOfContentItems.vue`, as
`MediaSourcePage.vue` does. Keep the existing collections sidebar and the
feature's current authentication and feature-flag behavior.

This proposal covers both the all-collections explorer and an individual
collection. It does not change backend permissions, enable recommendations,
redesign collection creation elsewhere, or migrate unrelated collection widgets.

## Current behavior and affected files

- `src/pages/Collections.vue` already uses script setup. It owns the layout,
  searchable/sortable sidebar, and `updateCollectionsListItem` injection.
- `src/components/CollectionExplorerPage.vue` displays an overview and a list
  across the current user's collections. It selects them with `?tab=overview`
  or `?tab=ci`, using a collection filter based on the user UID plus `*`.
- `src/components/CollectionDetailPage.vue` uses the Options API. Its tabs use
  `?tab=overview` and `?tab=articles`; `?p=` controls the 10-item page. It
  loads the collection, timeline, facets and content items, and hosts the
  collection management and export actions.
- `src/router/routes.ts` and `src/router/index.ts` define and mount the routes.
  The parent has `requiresFeature: 'isUserCollectionEnabled'`; both current
  children require authentication. Even public collection links currently require
  login. Preserve these rules for every new child.

## Proposed route structure and compatibility

Keep `Collections.vue` as the layout. Put the all-collections and individual
collection page shells in `src/pages/`, each with its own nested `RouterView`.
Register descriptors in `Routes.collections` and lazy-load the shells and child
components in `src/router/index.ts`.

| Destination | Proposed canonical URL | Child view |
| --- | --- | --- |
| All collected items overview | `/collections` | `ItemOverview` |
| All collected items list | `/collections/_all/views/content-items` | `ListOfContentItems` |
| Collection overview | `/collections/:collection_id` | `ItemOverview` |
| Collection list | `/collections/:collection_id/content-items` | `ListOfContentItems` |

Retain the existing `collections` and `collection` route names and their base
paths for callers such as the header, collection cards, jobs and shared links;
add unique names for child views. Structure the records so that the base named
routes actually render their default child, including when navigated to by name.
Do not introduce routes at `/collections/_all` or `/collections/_all/views`:
`_all` remains a valid collection ID. The extra path segment avoids a collision
with `/collections/:collection_id/content-items`, including for that ID. Test
routing for IDs such as `_all` and `content-items` as well as for both static
and parameterized child paths.

At the old base URLs, translate `?tab=ci` to the all-items list and
`?tab=articles` to the collection list; missing, `overview`, or unrecognized
tab values select the corresponding overview, as today. Consume the legacy
`tab` parameter and preserve unrelated query parameters and the hash. Define
redirects so that browser back/forward and direct links do not loop or reopen
the wrong tab. New tab links use named child routes rather than `tab` queries.
The old hidden recommendations branch stays hidden and is not made a route.

Keep legacy detail-list `?p=` links functional: initialize the list at the
requested positive page and update the query with history when it changes.
Preserve the detail list's page size of 10 so that a bookmarked page still
refers to the same offset. Invalid page values resolve to page 1. Switching
collection or sort order resets pagination to page 1. The all-items list keeps
its existing page size of 12.

## Data flow and reusable views

- The detail shell watches only `collection_id`, fetches the canonical
  `Collection` from `collectionsService.get`, and passes the loaded item and
  `[{ type: 'collection', q: collectionId }]` through `RouterView`. Clear the
  previous collection immediately, handle loading and errors, and ignore late
  responses for a different ID. Tab and page changes do not reload the record.
- The all-collections shell uses the existing current-user UID wildcard filter,
  passes a stable synthetic `{ id }` item to `ItemOverview`, and passes the same
  filter to both child views. Do not accidentally include other users' public
  collections from the sidebar. Until a valid UID is available, do not issue an
  unscoped query; explicitly handle the missing-user state.
- Render `SearchFacetTimeline` above each overview, with the same collection
  filters, corpus year domain, and sufficient year-bucket limit. It uses a
  `find` facet request rather than the legacy year `get` request: verify that
  its result and empty/error handling are equivalent with the backend and mocks.
- `ItemOverview` currently fixes its facet types to `mediaSource`, `language`,
  `person`, `location`, `topic`, `type`, `organisation`, and `nag`. The detail
  page currently requests `newspaper`, `country`, `type`, `language`, `person`,
  `location`, `topic`, `partner`, and `copyright`; the all-collections explorer
  requests `TextContentItemFacets`. Add an optional typed facet-types prop to
  `ItemOverview`, retaining its present defaults for other consumers, and pass
  each collection view's current set. Document and test that facet clicks open
  the selection monitor with the collection filter; this is an interaction
  change from the legacy panels.
- `ListOfContentItems` already handles sorting, loading, empty states, and
  pagination through `ListOfFindResponseItems`. It currently fixes the page
  size at 12, keeps pagination internally, offers date and OCR sorting, and its
  default cards omit some collection actions. Extend its API only as necessary
  to support the detail page's page size, initial/current page and page-change
  notification; preserve defaults for other consumers. If the underlying list
  must be extended, retain its existing defaults and avoid duplicate fetches.
  Use its content slot or narrowly scoped options to preserve the existing
  collection cards' collection indicators, access information, thumbnails,
  snippets, and add-to-collection actions. Verify behavior for both pages.
- List requests must reset on changed filters or sorting and must not display a
  late response for the previous collection. The shared list currently resets
  the offset when params change but does not reject stale responses; account for
  that when integrating it and test any shared-component change against its
  existing users. Avoid duplicate empty-state alerts from the list layers.

## Collection actions and state

Preserve the back link, collection title, ID, description, creation/modification
dates, visibility badge, compare link, Copy to Datalab, search link, CSV export,
public share link, owner-only edit/delete, and owner-only visibility toggle.
Use `serializeFilters` for the search link and Datalab filter. Keep delete
confirmation and its existing Alt/Option bypass.

Use the generated canonical collection type where possible. The current owner
check prefers `creator.username` and falls back to the `<uid>-` ID prefix, while
the generated type exposes `creatorId`; confirm the actual service contract
before changing this decision. Until then, preserve the existing authorization
behavior and do not infer ownership merely from an optional field. Backend
authorization remains authoritative.

After edit, visibility change, creation, or deletion, keep the sidebar and any
collections store consumers synchronized; `Collections.vue` currently provides
an in-place sidebar update only for visibility. Do not claim success on a failed
mutation. Clear or disable actions while a collection is not loaded.

For CSV export, retain the `Search.vue` request format: description in the
create payload and `{ group_by: 'articles', filters: [{ type: 'collection',
q: [id] }], format: 'csv' }` in the query. Keep the service-hook duplicate
guard. Unlike the current collection and search handlers, await acceptance
before showing the preparation notification, and handle rejected requests
without an unhandled promise or a false success message. This proposal changes
only the collection handler, not `Search.vue`.

## Files and user-visible impact

- Add page shells under `src/pages/`; update `Collections.vue`, route
  descriptors and registration. Remove the old detail/explorer components
  only after their callers, stories and tests have been migrated.
- Extend the shared overview/list components only for the explicit compatibility
  needs above. Their defaults and existing media-source/issue behavior must stay
  unchanged. Changes to shared pagination internals have wider regression risk.
- Add or migrate colocated stories for changed components, including loading,
  empty, error and owner/non-owner states; mock service calls using Storybook's
  existing MSW setup. Migrate the existing collection search-link test and story.
- URLs for selected tabs become paths; old query-based links continue to work.
  The shared list introduces OCR sorting in addition to date sorting unless
  restricted by an explicit prop. Decide during review whether that added option
  is desirable; no other card actions or facet types should disappear.
- The shared overview opens the selection monitor on facet clicks. Timeline
  requests use the shared facet API. These changes need visual and backend
  verification, especially for private collections and empty data.

## Acceptance and verification

1. Exercise both routes and all legacy URLs, preserving unrelated query/hash,
   pagination, direct reload, back/forward, route names, auth and feature flag.
2. Verify UID-scoped all-items data and ID-scoped private/public collection data;
   no broad request is made while identity or collection data is unavailable.
3. Verify timeline and every current facet, list counts, pagination, sorting,
   loading/empty/error states, and stale-request behavior across rapid changes.
4. Test search and Datalab serialization, compare, share, owner checks, editing,
   visibility, deletion, sidebar/store synchronization, export success/failure
   and duplicate handling. Non-owners cannot see management controls.
5. Run targeted Vitest tests, `npm run lint:ci`, `npm run type-check`,
   `npm run test:ci`, and relevant Storybook interaction/accessibility tests.
   Review the changed views in Storybook and manually check real backend access.

## Review decisions

The implementation uses the proposed child URLs and preserves legacy `?p=`
semantics through the shared-list API. The list exposes OCR sort options, and
facet clicks open the selection monitor. Verify these interactions against the
live backend and in Storybook before release.
