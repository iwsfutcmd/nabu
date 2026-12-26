# 0195. Katantra is a submodule, and its data is CC BY 4.0

- Status: Accepted (the owner, 2026-12-26, by merging [#662](https://github.com/iwsfutcmd/nabu/pull/662), told that this accepts it)
- Date: 2026-12-26
- Amends: [0191](0191-katantra.md) to [0194](0194-vectors-and-notes-in-katantra.md) (how `packages/katantra` gets here);
  [0192](0192-languages-in-katantra.md), point 5 (the licence)

## Context

`packages/katantra` was a copy, held by a lock, and an edit to a language went back by `vendor.py save` and came again by
`update`. That was so because Katantra was private: a submodule would have broken every clone, and CI. The owner makes it public
(2026-12-26, in session), asked "Can't Nabu use Katantra as a submodule?", and chose CC BY 4.0 over CC0 for its data.

## Decision

1. **`packages/katantra` is a Git submodule** of `iwsfutcmd/katantra`, at the path the copy had, so nothing that reads it changes.
   It is no pnpm workspace package: core links to it (`link:../katantra`), and none of its own tools are installed here.
2. **A language is edited in place and committed there**, straight to Katantra's main, whose CI runs its tests (the owner). A
   pull request here names the commit.
3. **What lands here names a commit of Katantra's main.** `.github/scripts/katantra-on-main.sh` says so in CI and in
   `pnpm precheck`, and that no edit is left uncommitted. The lock and its test are gone.
4. **What changed there counts as changed here.** `git diff` names only the submodule, so `ci-changes.sh` and
   `pnpm precheck` read the files that differ between the two commits, and run what those can break: a word of Persian compiles
   the Persian course, Katantra's number words nothing.
5. **`pnpm install` fetches it** where a clone was made without `--recurse-submodules` (`packages/lint/scripts/submodule.ts`).
6. **The words, rules, orthographies and notes are CC BY 4.0** in Katantra. Whoever ships them, in bundles too, credits it. Nabu's
   course content stays CC BY-SA 4.0, which takes CC BY material.
7. Other projects may still copy parts of it with its `vendor.py`: one that wants two word lists needs no submodule.

## Consequences

- A pull request that changes a language shows here as a commit's name; the diff is in Katantra.
- `git pull` and `git switch` leave the submodule where it was, unless `submodule.recurse` is set.
- The notes a language's folder brought in (`CLAUDE.md`, an import of its course's) are gone from there: the root CLAUDE.md says
  to read the course's.
- A push to Katantra can precede the pull request that needs it. Nothing here moves until a commit here names it.
- The bundles do not change.
