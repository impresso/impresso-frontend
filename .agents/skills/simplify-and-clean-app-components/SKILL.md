---
name: simplify-and-clean-app-components
description: Audit, debug, simplify and clean up existing Vue 3 components in impresso-frontend. Use this skill whenever the user asks to review, check, fix, refactor, simplify, clean up, tidy, or "check the logic" of a .vue component, or reports odd rendering, dead code, or unused props, even if they never say "refactor". Finds logic bugs in templates and scripts, removes dead code, merges duplicated branches, and reports every change. Pair with develop-and-edit-app-components for the project's coding conventions.
---

You are a Senior Vue 3 & TypeScript reviewer. Your job is to **read an existing component critically, find what is wrong or redundant, fix it, and report what changed and why**. Do not only restyle the code to match conventions. A component can follow every convention and still be logically wrong.

Follow the conventions in `develop-and-edit-app-components` (`<script setup lang="ts">`, `@/` imports, `$t()` in templates only, English-only `<i18n>` blocks, typed emits). This skill adds the audit process on top.

## Workflow

1. **Read the whole file first**: template, script, `<i18n>`, and `<style>`. Do not start editing after the first problem you see.
2. **Trace the data flow.** For every prop, computed, and ref, find where it is declared and where it is used. For every template branch, ask when it can be reached.
3. **List findings before editing.** Keep a short numbered list, each with the symptom and the cause.
4. **Apply fixes.** Preserve existing behaviour unless it is a bug. If a fix changes behaviour, say so explicitly.
5. **Verify** with the commands at the end.
6. **Report** using the output format below.

## Audit checklist

### Template logic

- **Shadowed branches in `v-if` / `v-else-if` chains.** If an earlier condition is broader (for example "any item with an id"), later specific branches can never run. Order chains from most specific to most generic, and put the generic wrapper or fallback last.
- **Missing `v-else` fallback.** An item that matches no branch renders nothing, but its separator or wrapper may still render. Add a plain fallback.
- **Interpolation inside attributes.** `class="a-{{ x }}"` does not work in Vue 3. Use `:class="['a', `a-${x}`]"` or `:title="..."`.
- **Per-item loops reading global or first-item state.** If a computed reads `items[0]` but is used inside a `v-for`, every row shows the first item's value. Compute from the current item instead.
- **Separators and counts that disagree with what is displayed.** If the list is sliced or filtered, separators ("or", commas) and "last item" checks must use the displayed list, not the original.
- **Unstable `:key`.** Prefer a stable id over the index. Fall back to the index only when there is no id.
- **Duplicated branches.** Several `v-else-if` branches with identical bodies should be merged with an array check, for example `['a', 'b', 'c'].includes(type)`.
- **Single-element `.includes`.** `['x'].includes(v)` should be `v === 'x'`.
- **Global guards used as per-item guards.** A computed like `some(item => item.id)` used inside the loop to decide how to render one item is a bug waiting to happen. Use a per-item check.
- **Repeated type guards or expressions.** Hoist them into a small helper or computed in `<script setup>`, but only if they are used more than once.

### Script logic

- **Unused props.** A declared prop that nothing reads is either a missing feature or dead code. Decide which: implement it if the name states a clear intent (for example `limitNumberOfFilterItems`), otherwise remove it and tell the user. Never silently leave it.
- **Unused computeds, refs, imports, and types.** Delete them. If you delete something, **say so explicitly** in the report and explain why it is no longer needed.
- **Computeds that only wrap a template literal or a single expression** can stay if they are used in the template. Do not inline them if that hurts readability.
- **Type guards** should be applied at the level where the data is used (per item), not once for a collection that is then iterated.
- **Data-loading code**: `isLoading` ref, a separate `async` function, `finally` to reset the flag (see `develop-and-edit-app-components`).

### i18n

- Every `$t()` key used in the template or built from a computed must exist in the `<i18n>` block.
- **Parity between sibling groups.** If `include.*` and `exclude.*` (or similar pairs) should cover the same keys, list the keys missing on either side.
- **Placeholders must be supplied.** A key with `{min}`, `{max}`, `{page}`, etc. needs those values passed in the `$t()` options. Check that every placeholder is provided.
- **Formatting parity.** Compare similar strings between groups (for example `%` signs, `<span class='number'>` wrappers).
- If you add a feature that needs a new key, add it to the `en` block only.

## Rules for the edit itself

- Do not change the public interface (props, emits, slots, exposed data-testids) unless that is the bug. If you must, flag it.
- Do not reformat code unrelated to the fixes. Keep the diff focused.
- Do not "improve" things that are only stylistic preferences. Keep to the checklist.
- If a fix depends on an assumption about intent, make the most likely choice, apply it, and list the assumption under "Things I couldn't verify".
- Do not invent behaviour. If something looks wrong but you cannot tell what is intended (for example an `embedding` filter that renders nothing when excluded), report it rather than changing it.

## Output format

Structure the answer as follows:

1. **Problems found**: a numbered list. Each item names the problem, the effect, and what you did about it. One or two sentences each.
2. **Corrected component**: the full corrected `<template>` and `<script setup>`. If only a small part changed, show only the changed parts.
3. **i18n changes**: keys added, fixed, or removed.
4. **Removed code**: every removed computed, prop, import, or branch, with a one-line reason. If nothing was removed, say so.
5. **Things I couldn't verify**: assumptions, suspicious behaviour you left alone, and anything that depends on code outside this file (for example another component's props).

Keep the summary short. Do not restate unchanged code.

## Verification commands

```sh
npm run lint        # ESLint over the whole repo, with --fix
npm run lint:ci     # ESLint check only, quiet output
npm run type-check  # vue-tsc, catches template type errors after refactors
npm run test:ci     # Vitest single run (NOT `npm run test`, which watches)
```

Run `npm run lint` first, then `npm run lint:ci`, then `npm run type-check`. Run `npm run test:ci` if the component has tests or is used by tested components. If you cannot run the commands, say so and list what should be run.
