# 0191. The grammar engine is Katantra's

- Status: Accepted (the owner, 2026-12-26, in session: "yes, I accept ADR0191")
- Date: 2026-12-26
- Amended by: [0192](0192-languages-in-katantra.md) (point 4); [0195](0195-katantra-is-a-submodule.md) (a submodule, not a copy)
- Amends: [0145](0145-lexical-model.md) and the ADRs after it that say "core does it": what does it is Katantra, which core runs

## Context

The owner wants the phonology, morphology and syntax worked out for Nabu usable by their other projects, from a
repository of its own, with no dependencies to bring along and with the data kept apart from the code (2026-12-25). That
repository is Katantra (`iwsfutcmd/katantra`). It began with this engine and Nabu's grammars, and passes every vector here
that is the grammar's. While Nabu kept its own copy, each fix had to be made twice.

## Decision

1. **Nabu runs Katantra's engine.** `packages/katantra` holds its TypeScript source, copied from a build by Katantra's
   `vendor.py` and never edited here. `katantra.lock.json` names the commit and each file's sha256;
   packages/lint/test/katantra.test.ts holds the copy to it. Core's own `lexicon/` engine, `project/{reading,rules,sound}`
   and `text/unicode-set` are gone. It is copied, not installed, so a checkout builds with nothing else to fetch or sign
   in to.
2. **Core keeps what is Nabu's**: grading, the profile compiler, how a spelling is keyed for comparison
   (`spellingKey`), and a profile as the engine reads it (`orthographyOf`). Core's exports are the same as before, so
   nothing above core changes.
3. **The engine is changed in Katantra**, with its vectors, then taken here by `vendor.py update`. A new Katantra reaches
   every course: `pnpm precheck` rebuilds them all.
4. **The grammars stay here** for now: `lexicons/`, what a profile says of its orthography, the reading schemes and
   `conformance/`. Katantra takes them over with its `tools/sync-nabu.ts`. Of the 154 commits to `lexicons/` in the two
   weeks to 2026-12-25, 117 also changed a course; the pipeline's tools (`nabu forms prune`, corrections) edit lexicons
   in place; entries hold fields that are Nabu's alone (`image`). Moving them would cut most lexicon work in two.

## Consequences

- A rule that needs a new field takes three steps: the schema and a vector here, the engine in Katantra, the new copy here.
- Katantra finds graphemes with a segmenter of its own (Unicode data it carries), where core asks `Intl.Segmenter`: about
  3 KB more in the web app, gzipped. All 15 bundles built with it are byte for byte the ones built before.
- Katantra's repository is private and this one is public: the copy here is public, under the same licence as core
  (MIT or Apache-2.0).
- Open, for the owner: whether the grammars move too, and when.
