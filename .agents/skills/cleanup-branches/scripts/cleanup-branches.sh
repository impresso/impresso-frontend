#!/usr/bin/env bash
set -euo pipefail

BASE_BRANCH="${1:-develop}"
DRY_RUN="${DRY_RUN:-1}"
PROTECTED_REGEX="^(main|master|develop|staging)$"

git fetch --prune origin

current_branch="$(git rev-parse --abbrev-ref HEAD)"

# Collect candidate local branches:
# 1. Tracking branches whose remote counterpart was deleted ([gone])
# 2. Branches already merged into BASE_BRANCH
candidates="$(
  {
    git for-each-ref --format='%(refname:short) %(upstream:track)' refs/heads \
      | awk '$2 == "[gone]" { print $1 }'
    git branch --merged "origin/${BASE_BRANCH}" --format='%(refname:short)'
  } | sort -u | grep -vE "${PROTECTED_REGEX}" || true
)"

if [[ -z "${candidates}" ]]; then
  echo "No stale or merged local branches found."
  exit 0
fi

echo "Candidate branches (base: origin/${BASE_BRANCH}, current: ${current_branch}):"
echo "${candidates}"

while IFS= read -r branch; do
  [[ -z "${branch}" ]] && continue
  if [[ "${branch}" == "${current_branch}" ]]; then
    echo "Skipping checked-out branch: ${branch}"
    continue
  fi

  if [[ "${DRY_RUN}" == "1" ]]; then
    echo "[dry-run] would delete: ${branch}"
  else
    git branch -D "${branch}"
  fi
done <<< "${candidates}"