# Toki Pona (courses/tok)

Notes for this language only; the root CLAUDE.md applies too. Its lexicon is packages/katantra/languages/tok, its rules in notes/ there.

## The course (see docs/adr/0086)
- courses/tok is in two orthographies, every sentence pinned in both: tok-Latn/standard (sitelen Lasina) and
  tok-Qaap/sitelen-pona. Qaap is a private-use ISO 15924 code until one is assigned (the proposal asks for Stpn).
- sitelen pona text is UCSUR code points (U+F1900..U+F19FF): words run together, U+3000 between sentences, no ! ? or
  commas, a name as a cartouche whose logographs begin with its letters. Never write it by hand: `cd pipeline &&
  uv run nabu sitelen-pona "mi moku." --name "Sonja=sona olin nasin jan a"`. The compiler checks it against the Latin.
- Typed Latin is graded as logographs in sitelen pona (the `logographs` step), names against their cartouches. Every
  logograph token pins `readings: {lasina: word}` (ruby, char-read; off until chosen, then over every word or new words
  only: `fade: by-facet`, ADR 0131's amendment of 2026-11-23); Latin tokens pin it too: it is what the voices say,
  as eSpeak NG phonemes (nabu/audio/toki_pona.py). After a sentence changes, `nabu audio generate ../courses/tok`.
  The voice is iffy (ADR 0091): no listening exercises, clips only where the text is shown.
- The font (sitelen seli kiwen juniko, OFL) is built, never committed: packages/ui/src/fonts/manifest.json pins its
  upstream and subset, `pnpm fonts` writes it (ADR 0151).
- Toki Pona marks no person: no `persons` tags. English accept sets give I/we, she/he/they/it and the tenses.
- Toki Pona accept sets (ADR 0085; kinds in ADR 0086): mi or mi mute li for we, ona (mute) li for they, jan mije or
  mije, mama or mama meli/mije, X ala X or anu seme, tenpo pini/kama la or none, kule + colour, ali for ale.

## Merging
- yue, lzh and tok merge (2026-12-01, packages/katantra/languages/yue/notes/rules.md; lzh's and tok's beside it): none inflects, so each states `requires: {}`
  (the schema allows it for this; a category it names still requires something) and every token stands in its
  citation cell as before. yue's 哋 (`pl`) says it merges onto a pronoun (`on: {at: after, pos: [PRON]}`) and is
  written, never a zero; a singular pronoun is the pronoun alone (no zero `sg`); its other tokens of several lexemes
  (呢本, 禮拜六, 四十, 得唔得閒) write words of their own and merge nothing. lzh and tok write one lexeme a token.
  Their bundles stayed byte-identical (REVIEW). A new token of theirs chooses no value; a new bound lexeme says its `on`.

## Gate pool
- tok's pool (59, `llm:claude@tok-gates-v1`, REVIEW; sources in `nabu/notes/tok/gates`): its function words alone,
  language.yaml's `closed` (its content words are open class, the owner on #90, 2026-12-16: noun swaps as elsewhere). An orthography with no
  `spell` (sitelen pona) takes a word only as the course writes it; `writing.capitalise: false` keeps tok-Latn's
  sentences in lower case, and sitelen pona's `writing` runs words together and writes no . , ! ?.
