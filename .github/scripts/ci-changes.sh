#!/usr/bin/env bash
# What a CI run has to do (.github/workflows/ci.yml, the `changes` job). Writes to $GITHUB_OUTPUT:
#   code        anything at all to build or test (false: prose only, or covered by the stack's top)
#   pipeline    the pipeline's tests (pytest) can be moved by the change
#   core        @nabu/core's tests can be moved by the change
#   covered_by  the pull request at the top of this one's stack, whose run tests this one's head ("" if none)
#   stacked     it builds on another pull request, so its run may be the one that tests those beneath
# Pushes to main, the nightly run and runs by hand do everything. When anything cannot be read (the
# diff, the stacks API), everything runs.
set -uo pipefail
# shellcheck source=.github/scripts/stack.sh
. "$(dirname "$0")/stack.sh"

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

# Whether it builds on another pull request. Asked of the base's commit: in the event GitHub sends for a pull
# request in a stack, the base's name is main, the whole stack's, though its commit is the one beneath (#607).
stacked=true
git merge-base --is-ancestor "${BASE:?}" "origin/${DEFAULT_BRANCH:?}" && stacked=false
out stacked "$stacked"

# A pull request below the top of an open stack (GitHub's stacks, CLAUDE.md "Stack PRs") is covered by
# the top's run once the top's head contains this one's: it runs nothing, and gets its "CI passed" when
# the top's run passes (ci-cover.sh). Until then (a lower branch pushed, not yet merged upward) it runs as usual.
stack=$(stack_of "${PR:?}") || stack=
top=$(awk 'END { print $1 }' <<<"$stack")
if [ -n "$top" ] && [ "$top" != "$PR" ]; then
  top_sha=$(awk 'END { print $2 }' <<<"$stack")
  if contains "${HEAD:?}" "$top_sha" "${BASE:?}"; then
    echo "Covered by #$top, the top of this pull request's stack: its head contains $HEAD."
    out code false
    out pipeline false
    out core false
    out covered_by "$top"
    exit 0
  fi
  echo "The top of this stack (#$top) does not contain $HEAD yet: this run tests it."
fi

# What this run answers for. The pull requests beneath one in a stack may have been tested by nothing yet
# (covered by this one), so it counts their changes too, back to main: a top of prose alone would else pass
# them all untested. Where the commit it builds on has passed CI, only what comes after it.
from=${BASE:?}
if [ "$stacked" = true ]; then
  from=$(git merge-base "$BASE" "${HEAD:?}") || everything
  if [ "$(verdict "$from")" = passed ]; then
    echo "$from, beneath this pull request, has passed CI: only the changes since count."
  else
    echo "$from, beneath this pull request, has not passed CI: every change since $DEFAULT_BRANCH counts."
    from=origin/$DEFAULT_BRANCH
  fi
fi

files=$(git diff --name-only "$from...${HEAD:?}") || everything
[ -n "$files" ] || everything
if grep -qx packages/katantra <<<"$files"; then
  theirs=$("$(dirname "$0")/submodule-changes.sh" "$(git merge-base "$from" "$HEAD")" "$HEAD") || everything
  files=$(printf '%s\n%s' "$files" "$theirs" | grep -vx packages/katantra)
  [ -n "$files" ] || everything
fi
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

others='packages/katantra/(docs|engine/test|numbers|python|spec|tests|texts|tools|transforms|words|\\.github)'
out code "$(needed '^/')"
# The pipeline reads the course sources, profiles, schemas, lexicons, core through core-cli (with
# @nabu/i18n), the font manifest and the built bundles: never the apps, the UI (but its fonts), the lint
# rules or the deployment. Of Katantra (packages/katantra), nothing that is not the grammar's.
out pipeline "$(needed "^(apps/(web|api|mobile)|packages/(ui|lint)|deploy|tests/e2e|$others)/" '^packages/ui/src/fonts/')"
# Core's tests read core, @nabu/schema, @nabu/i18n, the lint package's Vitest reporters and the built
# bundles: never the apps, the UI or the deployment.
out core "$(needed "^(apps/(web|api|mobile|references)|packages/ui|deploy|tests/e2e|$others)/")"
out covered_by ""
