# 0192. What is known of a language is Katantra's

- Status: Accepted (the owner, 2026-12-26, by merging [#662](https://github.com/iwsfutcmd/nabu/pull/662), told that this accepts it)
- Date: 2026-12-26
- Amended by: [0195](0195-katantra-is-a-submodule.md) (points 1, 4 and 5: a submodule, not a copy; CC BY 4.0, not CC0)
- Amends: [0191](0191-katantra.md), point 4 (the grammars stay here for now); [0053](0053-vocalization.md) (where a
  course's vowel marks are kept); [0145](0145-lexical-model.md) (an entry's `image`)

## Context

ADR 0191 left open whether the grammars move to Katantra. The owner settled it (2026-12-26, in session): "Katantra should
have *all* the info we have about a given language. The idea is, apps like Nabu *use* the data in Katantra to make a
language learning app. But all of the information *about* languages lives in Katantra."

The test for a piece of data: is it true of the language whoever asks, or a choice this app made?

| Katantra's | Nabu's |
|---|---|
| words, meanings, forms, rules, frames, semantic classes | which words are taught, in what order, in what sentences |
| orthographies, spelling variants, optional marks, letters | whether a variant is accepted, noted or refused |
| endings whose exchange changes the meaning | how a slip is scored |
| readings, vocalized spellings, reading schemes | which reading a learner sees, and when it fades |
| sources, notes, rulings | clips, voices, speech models, pictures, fonts |

## Decision

1. **Nabu reads its languages from the copy.** `lexicons/<lang>/` is `packages/katantra/languages/<lang>/`
   (`language.yaml`, `lexemes.yaml`) and `lexicons/gloss-labels.yaml` is beside them, copied by the same `vendor.py` and
   held by the same lock as the engine. The schemas of these files are Katantra's too (`packages/katantra/schemas`);
   Nabu's schemas refer to them by their `$id`, and codegen reads both.
2. **A course's vowel marks are the language's.** `courses/<id>/vocalization.yaml` is
   `packages/katantra/languages/<lang>/vocalizations/<orthography>.yaml`. A course.yaml names the orthographies it
   wants marked (`vocalization: [fa-Arab/standard]`).
3. **Pictures stay Nabu's.** An entry's `image` is a line of `courses/images/lexemes/<lang>.yaml`, by the lexeme's id.
4. **A word is still added in one pull request.** The copy is edited in place, as `lexicons/` was, by hand or by
   `nabu forms prune`, `nabu corrections apply` and the generators. `pnpm katantra save --to ../katantra` then merges the
   edits into a checkout of Katantra (three ways, from the commit the lock names); they are committed and pushed there;
   `pnpm katantra update --from ../katantra` takes that commit. Until then packages/lint/test/katantra.test.ts fails, so
   an edit cannot land here alone.
5. **Words and rules are CC0-1.0**, as Katantra's data is (the owner, 2026-12-25: licences may change anywhere). The
   provenance of each file is kept.
6. **Still to follow**, each a pull request of its own: what a profile says of its orthography, the reading schemes, the
   character tables and keyboard layouts; then the conformance vectors that are the grammar's, their generators, and the
   notes in docs/rules/.

## Consequences

- A change to a language takes two commits, one in each repository, and one pull request here.
- A session that edits a language needs `iwsfutcmd/katantra` as well as this repository.
- The bundles do not change: all 15 are byte for byte the ones built before.
- Older ADRs and docs/migration-design.md say `lexicons/`: read `packages/katantra/languages/`.
