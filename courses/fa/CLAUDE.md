# Persian (courses/fa)

Notes for this language only; the root CLAUDE.md applies too. Its lexicon is packages/katantra/languages/fa, its rules in notes/ there (docs/rules/fa-closed.md: the closed-first track).

## The course (see docs/adr/0160)
- fa shows a Latin transcription as ruby (scheme `persian-transcription`, off until chosen): spelled from the lexical
  forms by packages/katantra/languages/fa/orthographies/fa-Latn.transcription.yaml, never typed or graded. Its readings are pinned on every token by
  `cd pipeline && uv run nabu readings ../courses/fa --scheme persian-transcription`: after changing a fa sentence, a
  lexeme's form or a rule, run it (the compiler's `enrich.missing-reading` and `form.reading` say when), never by hand.
- A clitic is a lexeme marked `clitic` (fa: the ezafe, the indefinite -i, the possessives): the realiser joins it `=`
  and keeps its form apart (no carrier merged into the host). The transcription hyphenates it and stresses the word
  before it. A word whose own stress is not final carries U+0301 on that vowel in its form (bále); a ی or و the
  transcription would misread has a sign of no vowel before it in the form (دَرْیا). All REVIEW.

## Audio
- fa's voice (ADR 0065): Mana-Persian-Piper (Piper, pinned `model`, MIT; the uv `tts` group). Its `carrier` says items of at most
  `maxWords` words inside "حالا این کلمه را تکرار کن، …" with durations set from the carrier (the graph split at
  /Ceil, nabu/audio/carrier.py) and cuts them out exactly; lone words otherwise collapse. Piper is seeded.
  A longer item's sentence the duration predictor collapses (`carrier.collapses`) is carried too; that route is in
  the clip's own identity (`item_settings`), so changing how some items are said never makes every clip stale.

## Closed-first track
- fa's closed-first track: units/cf01-cf11 (the closed phase, no stories) and cv01-cv08 (vocabulary, a story each),
  written by its generator in the reference library (`nabu/notes/fa/generator`: `gen.py`, which asks core-cli for
  each token's pieces, spellings and vowel marks, over one spec a unit; then `nabu readings`); docs/rules/fa-closed.md lists
  every closed lexeme with Yousef's page and the unit that teaches it. Edit the units directly, or the spec and run
  the generator over every spec in order (introductions are counted across them).

## Merging
- fa merges (2026-11-28, packages/katantra/languages/fa/notes/rules.md): a verb's tense is a zero (`pres`, `past`) that its stem rules read off the
  merged word (`stemmed: [VERB, AUX]`); the third person singular where nothing is written is `3sg.zero` (raft, ast),
  the bare imperative `2sg.imp`, the infinitive `inf`; نیست is neg + budan (its listed form covers neg), هست budan +
  `long`; داشتن stores `Aspect: Imp` (no mi- or be-: Yousef p. 210). The ezafe, the possessives and the object clitics
  are clitics with a part of speech that merge (ADR 0166, below). A new fa verb token lists its tense's zero.
- شما is two lexemes, said and written alike (katantra#10): `shoma`, to several people, and `shoma.formal`, to one person politely.
  A token names the one its line's `persons` tag says (`addressee: pl`, or `address: polite`); a new line with شما needs that
  tag. The main track meets the polite one in intro and the plural in u03. The generator's specs still say `shoma` for both.
- ایشان is two in the same way (katantra#61): `ishan`, they, and `ishan.formal`, he or she with respect; only the closed-first
  track teaches them. A line with the polite one has a name or a singular possessed noun that tells them apart (ایشان کاوه
  هستند), and an authored situation, `{situation: {en: "of someone you respect"}}` (#792), as "he" and "she" leave the respect
  open: its `reverse` then takes no او. A new such line needs both.
- پروانه (#30) stands beside شلوار as the second word whose و says v after a consonant.
