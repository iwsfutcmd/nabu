#!/usr/bin/env bash
# Lists the parity issues (milestone 1) an agent may start now: open, not a parent, not labelled
# `needs owner` or `in progress`, every blocker closed. Lowest wave first. See docs/parity/README.md.
set -euo pipefail
repo=iwsfutcmd/nabu
issues=$(for page in 1 2 3; do
  gh api "repos/$repo/issues?milestone=1&state=open&per_page=100&page=$page" \
    --jq '.[] | select(.pull_request == null)
      | select((.sub_issues_summary.total // 0) == 0)
      | select([.labels[].name] | (index("needs owner") or index("in progress")) | not)
      | [.number, ([.labels[].name | select(startswith("wave "))][0] // "wave 99"), .title] | @tsv'
done)
[ -z "$issues" ] && { echo "No open parity issues."; exit 0; }
while IFS=$'\t' read -r number wave title; do
  open=$(gh api "repos/$repo/issues/$number/dependencies/blocked_by" --jq '[.[] | select(.state == "open") | .number] | map("#\(.)") | join(" ")')
  if [ -z "$open" ]; then printf '%s\t#%s\t%s\n' "$wave" "$number" "$title"; fi
done <<< "$issues" | sort -t$'\t' -k1,1V -k2,2V
