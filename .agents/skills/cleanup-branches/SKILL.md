---
name: cleanup-branches
description: Prune stale remote-tracking refs and safely delete local Git branches that are already merged into the base branch or deleted on remote ([gone]). Use when the user asks to clean up, prune, or delete old/merged local branches.
---

# Cleanup Merged & Deleted Branches

Safely remove local branches that are already merged into the base branch (default: `develop`) or whose remote tracking branch has been deleted (`[gone]`).

## Workflow

1. Run a **dry run first** to preview which branches would be deleted:

   ```bash
   ./scripts/cleanup-branches.sh develop
   ```

   (If the user specifies a different base branch, pass it as the first argument instead of develop.)

2. Present the list of candidate branches to the user and ask for confirmation before deleting. Note any skipped branches (such as protected branches or the currently checked-out branch).

3. Once confirmed, run the script with DRY_RUN=0:

```bash
DRY_RUN=0 ./scripts/cleanup-branches.sh develop
```

4. Report the deleted branches and verify with git branch -vv.

## Rules

- Never delete protected branches (main, master, develop, staging) or the currently checked-out branch.

- Always run the dry run before deleting.

- Remember that git branch --merged does not detect squash-merged PRs—rely on [gone] status after git fetch --prune origin for those.
