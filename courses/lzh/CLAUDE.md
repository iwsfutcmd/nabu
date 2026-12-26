# Classical Chinese (courses/lzh)

Notes for this language only; the root CLAUDE.md applies too. Its lexicon is packages/katantra/languages/lzh, its rules in notes/ there (docs/rules/lzh-closed.md: the closed-first track).

## The course (see docs/adr/0071)
- Three reading traditions (Pinyin, Jyutping, Baxter): a card names its `tradition`. Pinyin is typed with marks or tone
  numbers (`toneNumbers` step), its tones `required`; Baxter's ASCII is case folded, no typo leeway.
- An orthography may pin several ruby layers (lzh: pinyin, jyutping, baxter). Every Han word token pins all of them,
  chosen by lexeme (說.yue is yuè / jyut6 / ywet), one reading in all three: never Pinyin of one word with Baxter of
  another (見 "see" jiàn / gin3 / kenH, "appear, have an audience" xiàn / jin6 / henH). The compiler checks they line up per character. Jyutping is the
  literary reading; Baxter is Baxter & Sagart 2014 ASCII from the Guangyun. The player shows one layer or none.
- A layer's `lang` tags its ruby text (`<rt lang>`): zh-Latn-pinyin, yue-Latn-jyutping, ltc-Latn-x-baxter.
- Lexemes spelled alike take a suffix (知, 知.zhi); a token names its lexeme, and glossAt glosses it as that.
- Each unit's lessons teach the words of its story, an authentic passage; stories may use no word taught later.
- lzh is checked against Baxter & Sagart's list (2015 xlsx: the Baxter layer is their transcription, row by row),
  Kroll (2017: senses and glosses) and Pulleyblank (1995: grammar); notes in `nabu/notes/lzh/` (ADR 0127). Kroll's PDF
  has a clean text layer (printed page = PDF − 16); Pulleyblank's is a scan (OCR, then page images; PDF − 11).
- Grammar the accept sets keep: after a negative a pronoun object precedes the verb (王不我知; 之 dropped after 不,
  before the verb after 莫/未: 莫之能知); 吾 only before its head (never 吾也, 非吾); 於, never 于 for it.

## Closed-first track
- lzh's closed-first track: units/cf01-cf11 and cv01-cv08 (each cv a public-domain passage as its story), each token
  pinning its three readings as the course's tokens of the same lexeme do; docs/rules/lzh-closed.md lists every closed
  lexeme with Pulleyblank's sections. tok has no closed-first track yet: its content words are open (the owner on #90,
  2026-12-16), only its function words closed.

## Merging
- yue, lzh and tok merge (2026-12-01, packages/katantra/languages/yue/notes/rules.md; lzh's and tok's beside it): none inflects, so each states `requires: {}`
  (the schema allows it for this; a category it names still requires something) and every token stands in its
  citation cell as before. yue's 哋 (`pl`) says it merges onto a pronoun (`on: {at: after, pos: [PRON]}`) and is
  written, never a zero; a singular pronoun is the pronoun alone (no zero `sg`); its other tokens of several lexemes
  (呢本, 禮拜六, 四十, 得唔得閒) write words of their own and merge nothing. lzh and tok write one lexeme a token.
  Their bundles stayed byte-identical (REVIEW). A new token of theirs chooses no value; a new bound lexeme says its `on`.

## Gate pool
- lzh's pool (603, `llm:claude@lzh-gates-v1`, REVIEW) was written from sources in the reference library
  (`nabu/notes/lzh/gates`: one line a sentence, `{a|b}` expanded to the accept set's other wordings); edit the YAML
  now. A homograph needs its suffixed id in a spec (從.from, 是.cop): the plain one builds too, as the other lexeme.
  A script written without spaces says so in its profile (`writing.space: ""`, lzh), or the builder spaces its words.
