# 0193. An orthography profile is two files: the orthography, and what Nabu makes of it

- Status: Accepted (the owner, 2026-12-26, by merging [#662](https://github.com/iwsfutcmd/nabu/pull/662), told that this accepts it)
- Date: 2026-12-26
- Amended by: [0195](0195-katantra-is-a-submodule.md) (a submodule, not a copy)
- Amends: [0192](0192-languages-in-katantra.md), point 6 (what was still to follow); [0109](0109-names-and-schemes-are-data.md) and
  [0025](0025-interim-keyboards.md) (where the schemes and layouts are kept)

## Context

ADR 0192 gave Katantra what is known of a language, and left the profiles for later because each mixes the two kinds of
statement line by line: *ة and ه are written for each other at a word's end* is true of Levantine spelling; *accept it
without a note* is this app's choice. A search tool would want the first and not the second.

## Decision

1. **Each profile is two files of one name.** `packages/katantra/languages/<lang>/orthographies/<id>.yaml` says what is so of
   the orthography: exemplars, letters, `spell`, sound, writing, folds, spelling variants, marks, joined words, contrasts, an
   abugida's signs, its reading and vowel-mark layers. `profiles/<id>.yaml` says what Nabu does with it: segmentation, the
   order of normalization, policies and notes, typo model, layers' toggles and fading, input, fonts, layout, speech.
2. **Nabu's half names by id and never repeats.** `{fold: kashida}`, `{id: ta-marbuta, policy: accept}`. An id Katantra does
   not have, or a key both state, is an error. A variant Katantra adds changes no grading until a policy is given it here.
3. **The profile's shape does not change.** Joined, it is what `orthography-profile.schema.json` describes, and what bundles,
   core and the compiler read. Core joins with `joinProfile`, the pipeline with `nabu.profiles`; `conformance/join-profile.json`
   and a test over every profile hold them to the same result.
4. **Whole files that are about languages moved whole**: reading schemes (`packages/katantra/schemes/`), keyboard layouts
   (`keyboards/`) and the character tables (`characters/`, which keep the licences of Unihan and OpenCC). A scheme's `ruby`
   stays in it: it says how the scheme groups, not when a learner sees it.
5. **Shared definitions are Katantra's.** The profile schema refers to `Spell`, `Correspondence`, `Writing` and the rest by
   their `$id`, and has none of its own.

## Consequences

- Nothing a learner sees changes: all 15 bundles are byte for byte the ones built before.
- Changing how a spelling is graded is a change here alone. Saying something new of an orthography goes through Katantra, as a
  word does (ADR 0192, point 4).
- What is left to move is the grammar's conformance vectors, the scripts that make them, and docs/rules/.
