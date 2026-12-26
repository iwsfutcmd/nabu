#!/usr/bin/env bash
# Fails while packages/katantra (a submodule, ADR 0195) is at a commit that is not on Katantra's main, or holds edits that
# are not committed: what lands here must be what others can get.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)/packages/katantra"
if [ -n "$(git status --porcelain)" ]; then
  git status --short
  echo "packages/katantra has edits that are not committed: commit and push them there, then git add packages/katantra here." >&2
  exit 1
fi
head=$(git rev-parse HEAD)
pinned=$(git -C ../.. rev-parse :packages/katantra)
if [ "$head" != "$pinned" ]; then
  echo "packages/katantra is at $head, and this repository names $pinned: git add packages/katantra, or git submodule update." >&2
  exit 1
fi
# A shallow checkout (CI's) has no history to ask.
if [ "$(git rev-parse --is-shallow-repository)" = true ]; then git fetch --quiet --unshallow --filter=blob:none origin main; else git fetch --quiet origin main; fi
git merge-base --is-ancestor "$head" FETCH_HEAD || {
  echo "$head is not on Katantra's main: push it there first (its own tests run on it)." >&2
  exit 1
}
echo "packages/katantra is at $head, on Katantra's main."
