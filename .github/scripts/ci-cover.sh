#!/usr/bin/env bash
# "CI passed" for the pull requests a stack's top covers (.github/workflows/ci.yml, the `ci-passed` job).
# A covered pull request's own run tests nothing, so it reports no "CI passed", which main's ruleset
# requires: the pull request waits. The check is posted on it once the top's run has passed:
#   ci-cover.sh below      in a run that tested its pull request and passed: post on those it covers
#   ci-cover.sh self <top> in a covered pull request's run: post at once if the top has passed already
# (a pull request reopened, or its CI run again, after the top finished).
set -euo pipefail
# shellcheck source=.github/scripts/stack.sh
. "$(dirname "$0")/stack.sh"

# Post "CI passed" on commit $1, tested by the run of pull request $2.
post() {
  jq -n --arg sha "$1" --arg by "$2" --arg url "${RUN_URL:?}" '{
    name: "CI passed", head_sha: $sha, status: "completed", conclusion: "success", details_url: $url,
    output: {title: "Tested by #\($by)", summary: "#\($by), above this pull request in its stack, contains it and passed CI. The two were tested together: merge the stack whole."}
  }' | gh api -X POST "repos/${REPO:?}/check-runs" --input - >/dev/null
}

# Whether commit $1 waits for the top: the last its own run said is that it is covered. A pull request that
# ran its own tests is never written over, whatever they said or are still to say, unless its CI was run
# again since and found it covered.
waits() {
  gh api "repos/${REPO:?}/commits/$1/check-runs?per_page=100" | jq -e --argjson app "$ACTIONS_APP" '
    [.check_runs[] | select(.app.id == $app and (.name == "CI passed" or (.name | startswith("Covered by #"))))]
    | max_by(.id) | .name // "" | startswith("Covered by #")' >/dev/null
}

case "${1:?}" in
  below)
    stack=$(stack_of "${PR:?}")
    from=$(git merge-base "origin/${DEFAULT_BRANCH:?}" "${HEAD:?}")
    while read -r number sha; do
      [ -n "$number" ] || continue
      [ "$number" != "$PR" ] || break
      if ! contains "$sha" "$HEAD" "$from"; then
        echo "#$number: its head $sha is not in this one."
      elif ! waits "$sha"; then
        echo "#$number: does not wait for this run."
      else
        post "$sha" "$PR"
        echo "#$number: CI passed, posted."
      fi
      from=$sha
    done <<<"$stack"
    ;;
  self)
    top=${2:?}
    top_sha=$(stack_of "${PR:?}" | awk -v n="$top" '$1 == n { print $2 }')
    state=none
    if [ -n "$top_sha" ]; then
      state=$(verdict "$top_sha")
      # The top's last job may have listed the stack before this job was there to be seen: wait it out.
      for _ in 1 2 3 4 5 6 7 8 9 10 11 12; do
        [ "$state" = pending ] || break
        sleep "${POLL_SECONDS:-10}"
        state=$(verdict "$top_sha")
      done
    fi
    if [ "$state" = passed ] && waits "${HEAD:?}"; then
      post "$HEAD" "$top"
      echo "#$top has passed: CI passed, posted."
    elif [ "$state" != passed ]; then
      echo "::notice title=Waits for #$top::#$top, the top of this stack, contains this pull request and tests it. \"CI passed\" appears here when #$top passes. If #$top is closed or leaves the stack, re-run this workflow and this pull request is tested by itself."
    fi
    ;;
esac
