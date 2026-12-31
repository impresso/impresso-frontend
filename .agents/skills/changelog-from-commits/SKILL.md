---
name: changelog-from-commits
description: Write a concise changelog from the commits between two branches of impresso-frontend, such as master..develop, grouped into Features, Fixes and Other. Use when the user asks for a changelog, release notes draft, or a summary of what is in develop but not in master.
---

# Changelog From Commits

Turn the commits in a range (default: `git log master..develop`) into a short changelog that a reader can scan in under a minute.

## Workflow

1. Read the commits with the format the user gave, or with this default:

   ```bash
   git log master..develop --pretty=format:"- %s%n%b"
   ```

   The subject carries the change and the PR number, and the body often adds one or two sentences of context. Read both.

2. Remove the duplicates before grouping:
   - The same change often appears twice: once as the original commit and once as the PR merge, for example `Show X (#2171)` and `Show X (#2170)`. Keep one entry.
   - Commits that merely re-apply a change from another branch are duplicates too.
   - Ignore `Co-authored-by`, `Co-Authored-By` and `Signed-off-by` trailers. They carry no content.

3. Group each entry into exactly one section:
   - **Features**: a user can do something new, or a page, filter, view or option is new.
   - **Fixes**: something that was wrong now behaves correctly, including wrong counts, broken charts, wrong links and misleading messages.
   - **Other**: dependency updates, refactors that users do not notice, moved API calls, tests, stories, docs, skills and tooling.

   When a change is an improvement to an existing feature, such as clearer wording or a better layout, put it under Features if it adds something visible, and under Other if it only rewords or restyles.

4. Write the entries:
   - One bullet per change, starting with a verb in the imperative (`Add`, `Show`, `Fix`) and written in plain language a user understands.
   - Merge commits that describe one change into one bullet. Do not list every commit.
   - Drop PR numbers and internal names such as component or composable names, unless the user asks for them.
   - Keep each bullet to one line where possible.

5. Output the three headings in this order, with Features, Fixes and Other. Leave out a section that is empty.

## Rules

- Do not invent changes. Every bullet must come from a commit in the range.
- Do not include commits that do not affect the product, such as pure CI changes, unless the user asks for them.
- If the user asks for different section names, such as Improvements and Bug Fixes, use their names and keep the same grouping logic.
- Do not write the changelog to a file unless the user asks. Show it in the reply.
