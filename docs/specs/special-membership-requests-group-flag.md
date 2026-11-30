# Enable `isSpecialMembershipRequestsEnabled` for selected user group

Status: implemented. Temporary feature, to be removed once the testing phase ends.

## Goal

Only selected testers see the special membership requests feature. A user qualifies
when one of their groups is named `special-membership-requests-enabled`. For those users
`useFeaturesStore().isSpecialMembershipRequestsEnabled` must be `true`, on top of the
global flag in `window.impressoFeatures` (the group is an additional grant, not the sole gate).

## Current state

- `userData.groups` (`{ name, ... }[]`) is populated by `refreshUser()` in `src/stores/user.ts`.
- `refreshUser()` is called by `login()`, by `initSequence` in `src/init.ts` (session restore)
  and by `MagicLink.vue`.
- `features.ts` exposes `setFeatureEnabled(key, enabled)` and `setFeatures(next)`.

## Design (imperative, applied in `refreshUser`)

Set the feature in the features store from the user store whenever the user is refreshed,
so every login path is covered.

1. `src/constants.ts`: add `SpecialMembershipRequestsEnabledGroup = 'special-membership-requests-enabled'`.
2. `src/stores/user.ts`:
   - getter `userHasSpecialMembershipRequestsGroup` (same shape as `userHasInstitutionAccess`).
   - action `applyGroupFeatures()`: if the getter is true, call
     `useFeaturesStore().setFeatureEnabled('specialMembershipRequests', true)`. It only ever
     turns the feature on, so the global flag keeps working.
   - `refreshUser()` calls `applyGroupFeatures()` after setting `userData`.
   - `logout()` restores the global flags with
     `useFeaturesStore().setFeatures(window.impressoFeatures)`, dropping group overrides
     (and any staff-switch overrides).
3. `features.ts` is unchanged, so there is no circular import (`user.ts` imports `features.ts` only).

## Known limitations

- The staff switch in `UserArea.vue` can turn the feature off, but the next `refreshUser()`
  turns it on again for group members.
- Removing a user from the group takes effect on the next refresh/reload (logout resets it).

## Testing

- Unit: user with the group -> flag `true` after `refreshUser()` even when the global flag is
  `false`; without the group -> unchanged; global flag `true` without group -> `true`;
  after `logout()` -> back to the global value.
- Manual: log in with a tester account and a regular account; reload to check session restore.

## Backend dependency

The group must be assigned server-side and returned by `/me` (`groups[].name`).

## Cleanup

Delete the constant, the getter, `applyGroupFeatures()`, its call in `refreshUser()` and the
features reset in `logout()` (keep the reset if other group features are added).
