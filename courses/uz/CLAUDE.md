# Uzbek (courses/uz)

Notes for this language only; the root CLAUDE.md applies too. Its lexicon is packages/katantra/languages/uz, its rules in notes/ there (docs/rules/uz-closed.md: the closed-first track).

## Audio
- uz's voice (ADR 0059): Navoiy (CosyVoice2) runs in its own uv project, pipeline/runtimes/cosyvoice (older torch and
  transformers); the pipeline starts its worker.py. CI never installs it. ~6 GB RAM: run it alone. Clips Apache-2.0.
  `nabu audio align` gives clips without timings (OmniVoice, Navoiy) word timings by forced alignment. Live: NABU_NAVOIY=1.

## Closed-first track
- uz's closed-first track: units/cf01-cf11 and cv01-cv08, both scripts from one line of lexemes;
  docs/rules/uz-closed.md lists every closed lexeme with Hancock-Parmer's and Sjoberg's pages. A token of a verb and
  -moq alone is its lemma (the citation cell its lexemes bring), which `lexeme.inflected-form` passes over.

## Merging
- uz merges (2026-11-28, packages/katantra/languages/uz/notes/rules.md): as chg, its suffixes say what they merge onto (stem + plural + possessive +
  case; a verb's negative, one tense or mood, then its person), a noun, name or pronoun requires a case, a verb a form,
  a finite tense a person; the zeros are `nom`, `p3` (keldi) and `imp.sg` (ich!), the infinitive -moq is `inf`. Its
  realisation rules are gone (the rewrites stay). One set of person endings on verbs and predicates (Sjoberg's set 1).
  A new uz token lists its zeros; language.yaml's labels name every paradigm cell: a new cell needs one.
