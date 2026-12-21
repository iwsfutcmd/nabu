#!/usr/bin/env bash
# What a CI run has to do (.github/workflows/ci.yml, the `changes` job). Writes to $GITHUB_OUTPUT:
#   code        anything at all to build or test (false: prose only)
#   pipeline    the pipeline's tests (pytest) can be moved by the change
#   core        @nabu/core's tests can be moved by the change
# Pushes to main, the nightly run and runs by hand do everything. When anything cannot be read (the
# diff), everything runs.
set -uo pipefail

out() {
  echo "$1=$2" >> "$GITHUB_OUTPUT"
  echo "$1=$2"
}
everything() {
  out code true
  out pipeline true
  out core true
  exit 0
}

[ "${EVENT:?}" = pull_request ] || everything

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
