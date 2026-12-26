# 0194. The grammar's vectors, their scripts and the notes on its rules are Katantra's

- Status: Accepted (the owner, 2026-12-26, by merging [#662](https://github.com/iwsfutcmd/nabu/pull/662), told that this accepts it)
- Date: 2026-12-26
- Amended by: [0195](0195-katantra-is-a-submodule.md) (a submodule, not a copy)
- Amends: [0193](0193-profiles-in-two-halves.md) (what was left to move); the conformance rule of gameplan §15, for the
  grammar's vectors

## Context

ADR 0191 to 0193 moved the engine, the languages and their orthographies. What says that they are right stayed behind: the
vectors, the scripts that write them, and the notes on how each language's rules were settled. Katantra copied the vectors
from here, so a rule changed there could be checked only here.

## Decision

1. **The vectors go with what they pin.** The 59 files on realisation, merging, phrases, spelling, projections, composites,
   atoms and text (graphemes, case, exemplar sets) are `packages/katantra/vectors/`, copied by the same `vendor.py` and lock.
   `conformance/` keeps the app's own: grading, profiles, accept sets, readings typed, glossing.
2. **They are still run here, in both harnesses**, through core-cli: Nabu reaches the engine through core, and an edit to a
   language in the copy is checked before it is saved. core-cli reads their `orthography` as it reads a `profile`.
3. **How Nabu compares a spelling with a course's is Nabu's**: `conformance/spell-match.json` holds the vectors that asked it.
4. **`npm run notes <lang>` in Katantra** writes a language's vectors and its tables for a reviewer, which `pnpm regen` did;
   its `npm test` fails while they are stale. `pnpm regen` keeps the lint fixtures and core's goldens.
   Chagatai's allomorph and spelling vectors are made of the words its course writes, so that script stays
   (`packages/core-cli/scripts/chg-vectors.ts`) and writes into the copy.
5. **The notes are the language's**: `docs/rules/<lang>.md` is `packages/katantra/languages/<lang>/notes/rules.md`, the tables
   beside it. `docs/rules/<lang>-closed.md` stay: they say in what order a course teaches the closed classes.
6. **The character tables are made in Katantra** (`npm run characters`, the same bytes); `nabu tables` is gone.

## Consequences

- Katantra is checked whole without Nabu. Nabu is checked against the same vectors as before.
- A changed rule needs a run of `npm run notes` in Katantra between `save` and `update`.
