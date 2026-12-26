# Manchu (courses/mnc)

Notes for this language only; the root CLAUDE.md applies too. Its lexicon is packages/katantra/languages/mnc, its rules in notes/ there (docs/rules/mnc-closed.md: the closed-first track).

## The course (see docs/adr/0168)
- courses/mnc is written Manchu of the Qing for English speakers, A1 to A2, read and written (no audio; `facets` as
  chg's); the brief is courses/mnc/README.md, the rules packages/katantra/languages/mnc/notes/rules.md. Facts from Gorelova (2002; printed page = PDF
  page - 25) and Norman (1978); notes in `nabu/notes/mnc/`. Every sentence is an LLM's draft (REVIEW).
- Two orthographies, every sentence pinned in both: mnc-Mong/standard, the Manchu script in the Mongolian block, always
  vertical (vertical-lr), in Noto Sans Mongolian, with Möllendorff's transliteration pinned on every word as word ruby
  (scheme `mollendorff`); and mnc-Latn/mollendorff, the transliteration alone (ū and š required). Typed Latin is read as
  the script's letters (the profile's `normalize`; v for ū, x for š): vectors `normalize/mnc/*`.
- The genitive's i stands apart in i's inner shape: U+1873 U+180B (FVS1), the lexical form's i̱ (U+0331). Content keeps
  the selector; the script profile removes every variation selector for grading, and the compiler's `text.non-canonical`
  passes variation selectors over (`is_variation_selector`, by the Unicode property). Write them as escapes (yamlio does).
  It stays apart (the owner, 2026-12-03): never abkai, and no join is stated. Möllendorff for now. Read-only unless a
  voice that speaks Sibe (Xibe) is found. Later stories may be the Qing primers' dialogues (public domain, retyped from
  page images); manc.hu (the owner's account) only after its terms and each text's rights are read.
- Merges from the start: a verb is its stem and one lexeme bringing its form (-mbi, -ha, -ra, -rakū, -hakū, -me, -fi,
  -ci, -ki, -kini, the bare stem), its allomorph by the verb's class (`e`, `o` for harmony; `ka`, `ke`, `ko`); the case
  words are words of their own; bi and be are min-, men- (unstable n, as si; `requires: [Case]`), their nominative listed and brought by a zero `nom` that merges only onto a pronoun storing one (`on.stored`, as es `prep`). A new verb needs its classes.
- English "we" takes be and muse alike unless the English says which ("let's", "you and I": muse); si and suwe are
  tagged `addressee: sg|pl`.
- Every unit, the lexicon and packages/katantra/vectors/realise-mnc.json, spell-mnc.json are the generator's (library:
  `nabu/notes/mnc/generator`, its README gives the order: build_lex, gen main, cvspecs, gen closed-first, abc, vectors).
  Edit the specs and run it, or edit the YAML directly (then the specs are stale: say so in the library).

## Closed-first track
- mnc's closed-first track: units/cf01-cf11 and cv01-cv08 (each cv a main-track unit's story), written with the main track
  by the course's generator (`nabu/notes/mnc/generator`: `gen.py` over one spec a unit, `cvspecs.py` writes the cv specs
  from the main track's); docs/rules/mnc-closed.md lists every closed lexeme with Gorelova's pages (`closed_table.py`).

## Gate pool
- mnc's pool (533 main, 479 closed-first, `llm:claude@mnc-gates-v1`, REVIEW; sources in `nabu/notes/mnc/gates`): edit
  the YAML now. The Manchu script's marks are its profile's `writing` (᠉ for . ? !). A build blames a gate that repeats
  another track's on the one already there, and refuses nothing: build the main track's specs first.
- aha (slave, #635) is taught in the singular only, so that gates (`llm:claude@mnc-gates-v2`) can ask ahasi, the
  plural in -si: never write ahasi in a lesson. The generator's specs have none of this: the YAML is the source.
