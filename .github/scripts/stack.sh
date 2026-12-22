# shellcheck shell=bash
# What ci-changes.sh and ci-cover.sh share about stacks (GitHub's own, CLAUDE.md "Stack PRs"). Sourced.
# Needs REPO, GH_TOKEN and a checkout with every branch's commits.

ACTIONS_APP=15368 # GitHub Actions: the one app whose "CI passed" main's ruleset takes.

# The open pull requests of the open stack holding pull request $1, bottom first: "number sha" a line.
stack_of() {
  gh api "repos/${REPO:?}/stacks" | jq -r --argjson pr "$1" '
    [.[] | select(.open) | [.pull_requests[] | select(.state == "open")] | select(any(.number == $pr))][0] // []
    | .[] | "\(.number) \(.head.sha)"'
}

# Whether commit $2 holds everything commit $1 does; $3 is the commit $1's own changes start from.
# When part of a stack merges, GitHub replays the rest onto their new bases: each head is then a new
# commit the top's history lacks, though the top holds the same changes. Those count when every commit
# since $3 has an equal one in $2 (`git cherry`, by patch id), and none is a merge, whose resolution a
# patch id would not see. On 2026-12-21 a merge of five PRs started full CI for the five left at once.
contains() {
  local cherry
  git fetch -q origin "$1" "$2" 2>/dev/null || true
  git merge-base --is-ancestor "$1" "$2" 2>/dev/null && return 0
  [ -z "$(git rev-list --merges "$3..$1" 2>/dev/null || echo unknown)" ] || return 1
  cherry=$(git cherry "$2" "$1" "$3" 2>/dev/null) || return 1
  [ -n "$cherry" ] && ! grep -q '^+' <<<"$cherry"
}

# What CI says of commit $1: passed, pending (its last job is under way) or none. A run that was
# superseded (#407) also ends in a green "CI passed", with cancelled jobs beside it: not a pass.
verdict() {
  gh api "repos/${REPO:?}/commits/$1/check-runs?per_page=100" | jq -r --argjson app "$ACTIONS_APP" '
    [.check_runs[] | select(.app.id == $app)] as $runs
    | [$runs[] | select(.name == "CI passed")] as $ci
    | if any($runs[]; .conclusion | IN("failure", "cancelled", "timed_out")) then "none"
      elif any($ci[]; .status != "completed") then "pending"
      elif any($ci[]; .conclusion == "success") then "passed"
      else "none" end'
}
