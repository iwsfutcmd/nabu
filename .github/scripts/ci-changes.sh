#!/usr/bin/env bash
# What a CI run has to do (.github/workflows/ci.yml, the `changes` job). Writes to $GITHUB_OUTPUT:
#   code        anything at all to build or test (false: prose only, or covered by the stack's top)
#   pipeline    the pipeline's tests (pytest) can be moved by the change
#   core        @nabu/core's tests can be moved by the change
#   covered_by  the pull request at the top of this one's stack, whose run tests this one's head ("" if none)
# Pushes to main, the nightly run and runs by hand do everything. When anything cannot be read (the
# diff, the stacks API), everything runs.
set -uo pipefail

out() {
  echo "$1=$2" >> "$GITHUB_OUTPUT"
  echo "$1=$2"
}
everything() {
  out code true
  out pipeline true
  out core true
  out covered_by ""
  exit 0
}

[ "${EVENT:?}" = pull_request ] || everything

# A pull request below the top of an open stack (GitHub's stacks, CLAUDE.md "Stack PRs") is covered by
# the top's run once the top's head contains this one's: the stack merges into main whole, and main's
# push runs everything. Until then (a lower branch pushed, not yet merged upward) it runs as usual.
stack=$(gh api "repos/${REPO:?}/stacks" --jq "[.[] | select(.open) | [.pull_requests[] | select(.state == \"open\")]
  | select(any(.number == ${PR:?}))][0] // []") || stack='[]'
top=$(jq -r '.[-1].number // empty' <<<"$stack")
if [ -n "$top" ] && [ "$top" != "$PR" ]; then
  top_sha=$(jq -r '.[-1].head.sha' <<<"$stack")
  status=$(gh api "repos/$REPO/compare/${HEAD:?}...$top_sha" --jq .status) || status=
  # When part of a stack merges, GitHub replays the rest onto their new bases: each head is then a new
  # commit the top's history lacks (diverged), though the top holds the same changes. Those count as
  # covered when every commit of this pull request has an equal one in the top (`git cherry`, by
  # patch id), and none is a merge, whose resolution a patch id would not see. On 2026-12-21 a merge
  # of five PRs started full CI for the five left above them at once.
  if [ "$status" = diverged ] && git fetch -q origin "$top_sha" 2>/dev/null \
    && [ -z "$(git rev-list --merges "${BASE:?}..$HEAD")" ]; then
    cherry=$(git cherry "$top_sha" "$HEAD" "$BASE") || cherry=+
    if [ -n "$cherry" ] && ! grep -q '^+' <<<"$cherry"; then
      echo "Every commit of $HEAD is in #$top, the top of its stack, as replayed after a merge."
      status=identical
    fi
  fi
  if [ "$status" = ahead ] || [ "$status" = identical ]; then
    echo "Covered by #$top, the top of this pull request's stack: its head contains $HEAD."
    out code false
    out pipeline false
    out core false
    out covered_by "$top"
    exit 0
  fi
  echo "The top of this stack (#$top) does not contain $HEAD yet ($status): this run tests it."
fi

files=$(git diff --name-only "${BASE:?}...${HEAD:?}") || everything
[ -n "$files" ] || everything
printf '%s\n' "$files"

# true when some changed file is neither prose (Markdown outside prompts/) nor among the paths a job
# never reads ($1); paths matching $2 count as read even inside $1.
needed() {
  awk -v blind="$1" -v read="${2:-^/}" '
    $0 ~ read { n = 1; next }
    /\.md$/ && !/^prompts\// { next }
    $0 ~ blind { next }
    { n = 1 }
    END { print n ? "true" : "false" }' <<<"$files"
}

out code "$(needed '^/')"
# The pipeline reads the course sources, profiles, schemas, lexicons, core through core-cli (with
# @nabu/i18n), the font manifest and the built bundles: never the apps, the UI (but its fonts), the lint
# rules or the deployment.
out pipeline "$(needed '^(apps/(web|api|mobile)|packages/(ui|lint)|deploy|tests/e2e)/' '^packages/ui/src/fonts/')"
# Core's tests read core, @nabu/schema, @nabu/i18n, the lint package's Vitest reporters and the built
# bundles: never the apps, the UI or the deployment.
out core "$(needed '^(apps/(web|api|mobile|references)|packages/ui|deploy|tests/e2e)/')"
out covered_by ""
