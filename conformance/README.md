# conformance/

Shared JSON test vectors (gameplan §15): the app's own (grading, profiles, readings, glossing). The grammar's are Katantra's, `packages/katantra/vectors/`
(ADR 0194), run here too: the engine is reached through core. The same files run in the TypeScript (Vitest) and Python
(pytest via `core-cli`) harnesses, so the two halves cannot drift.

Format: `{ "vectors": [{ "id", "op", "args", "expected" | "error", "note"? }] }`. `op` is a
core-cli operation. `expected` pins only the keys it lists, and `error` expects a failure containing
it.

| File | What |
|---|---|
| `direction.json` | Script and direction from a language tag (also cross-checked against the engine's Intl) |
| `join-profile.json` | An orthography profile of its two halves, Katantra's and Nabu's (ADR 0193); run through the pipeline's own join too |
| `normalize.json` | Every profile's normalization pipeline (sitelen pona: typed Latin words as logographs, cartouches read as names, joiners and long glyphs dropped, ADR 0086) |
| `segmentation.json` | Runtime units and orthographic letters |
| `accept.json` | Accept-set notation, expansion and errors |
| `grade.json` | Grading verdicts, notes, alignments, miss labels and correspondences across the profiles (ADR 0148's order of grading: the slip, the sound question by a profile's statement, whose form by lexeme, `lexemes` giving each word's form keys; order; a free correspondence or a sound read off pinned readings stated for the vector with `statement` and `readings`; each unit that raised a note carries it, so feedback can name the words: cómo and como; Slovak: every mark required, length and letter notes, a mark that makes another word, sound-alike spellings orthographic, the apostrophe never a caron, ending contrasts, ADR 0155; Biblical Hebrew: points, accents and maqaf ignored, pronoun and suffix contrasts, and the sets limited by form: person prefixes, verb endings, agreement, ADR 0084; Toki Pona: Latin typed into sitelen pona, names against their cartouches, ADR 0086; a joining word, Arabizi's article written onto its noun or apart in its free forms, the profile's `joins`, with its alignment; a lexicon's paradigms given with `paradigm`, as a bundle ships them: a slip onto a form no token writes is the answer's lexeme's other form or another lexeme's, docs/rules-design.md stage 4) |
| `spell-match.json` | Whether a course's spelling is the one its form gives, one of its free alternatives or neither, as the profile keys a word (`spell`'s `expected`) |
| `tagged-text.json` | TaggedText invariants |
| `form-key.json` | A form's key (ADR 0146): a token's lexemes, each with the feature values chosen there, as one string, and back (the pipeline's `nabu.formkey` passes these too, `tests/test_formkey.py`) |
| `gloss.json` | Tap-for-gloss: longest match, exact and folded passes side by side, token spans |
| `pronounce.json` | A word's pronunciation as the script leaves it out: vowel marks on abjad words, typed Jyutping (ADR 0054); a typed reading's syllables and a syllable's tone as a reading scheme's data shapes them (ADR 0109: the pipeline's `nabu.schemes` passes these too, `tests/test_schemes.py`) |

Harnesses:
- TypeScript: `packages/core-cli/test/conformance.test.ts` (in-process)
- Python: `pipeline/tests/test_conformance.py` (through the core-cli subprocess)

`pnpm conformance` runs both.
