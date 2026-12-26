# Modern Standard Arabic (packages/katantra/languages/arb)

Notes for this language only; the root CLAUDE.md applies too. No course uses this lexicon.

## Merging
- Modern Standard Arabic (packages/katantra/languages/arb, profiles/arb-Arab.standard.yaml; docs/rules/arb.md) is written in the merge
  model from the start, verbs first, for the owner to check: no course uses it. It opens in the rules explorer from
  Home in debug mode (#/lexicon/arb/rules: core `lexiconCourse`, apps/web lexicon-source.ts serves a lexicon no course
  uses). docs/rules/arb-verbs.md and arb-nominals.md are every cell (scripts/arb-verbs.ts, arb-nominals.ts in packages/core: never by hand);
  conformance/realise-arb.json and spell-arb.json pin 182 tokens and 9 that are no word (`node scripts/arb-vectors.ts`, after a reviewer
  has checked a change). A stem template may name the word's values (`feats`: the passive's stems); a condition may name
  lexemes the token writes (`with`: the case vowel after the dual). In a merging language a word's own values join its
  cell and no lexeme brings one again.
