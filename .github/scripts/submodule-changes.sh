#!/usr/bin/env bash
# The files that differ in packages/katantra, a submodule (ADR 0195), between two commits of this repository:
#   submodule-changes.sh <from> <to>
# git diff names only the submodule. None where one of the two has no submodule there. Fails where it cannot read them.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
path=packages/katantra
pinned() { git ls-tree "$1" "$path" | awk '$2 == "commit" { print $3 }'; }
from=$(pinned "$1")
to=$(pinned "$2")
if [ -z "$from" ] || [ -z "$to" ] || [ "$from" = "$to" ]; then exit 0; fi
[ -e "$path/.git" ] || git submodule --quiet update --init "$path" >&2
for commit in "$from" "$to"; do
  git -C "$path" cat-file -e "$commit^{commit}" 2>/dev/null || git -C "$path" fetch --quiet --depth 1 origin "$commit" >&2
done
git -C "$path" diff --name-only "$from" "$to" | sed "s#^#$path/#"
