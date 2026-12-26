# Cantonese (courses/yue)

Notes for this language only; the root CLAUDE.md applies too. Its lexicon is packages/katantra/languages/yue, its rules in notes/ there (docs/rules/yue-closed.md: the closed-first track).

## The course (see docs/adr/0092)
- courses/yue is checked against Matthews & Yip, *Cantonese: A Comprehensive Grammar* (2011); notes in `nabu/notes/yue/`.
  Its text layer's Chinese characters are wrong (read them from page images) and its Yale shows ā ē ī ō ū as A B C D E.
  M&Y write Hong Kong speech (你 léih, the n/l merger): compare tones and changed tones, never the initials.
- Particles: 呀 aa3 (lexeme 呀) softens a question or statement but never makes one; aa4 (àh, lexeme 呀.q) turns a
  statement into a question.
  No 嘅呀 (ge + a is 㗎, outside the script audit); 嗎 is formal (你好嗎). 喇 laa3 a new situation, 啦 laa1 requests.
- 俾 puts the thing first (俾錢你). 好 + adjective is a weak "very": English accept sets keep very/really/so optional.
- Voices (ADR 0094): VoxCPM2 (`voxcpm`, pipeline/runtimes/voxcpm, its own uv project) cloning two designed anchors
  (courses/yue/audio/voices, Apache-2.0) with their transcript. A word card is said after `跟住我讀：` and cut out by
  forced alignment; a sentence is slowed toward `pace` (4.3 syllables/s, ≤1.6×) with Rubber Band (apt rubberband-cli).
  Generate on a GPU (Kaggle): the runtime and the pipeline on CUDA torch, `UV_NO_SYNC=1`, then `nabu audio align`
  for each voice. Never re-cast the anchors without the owner: they are the voices the owner chose.
- The round trip hears yue with a Cantonese Whisper fine-tune (the yue profile's `speech.recognizer`, ADR 0116), never
  Whisper's own (it writes Mandarin), and compares differing characters by reading (homophones free, a tone apart half).
  `nabu audio check <course>` re-runs the check on existing clips.
- Jyutping (ADR 0126): yue's second orthography, yue-Latn/jyutping, Jyutping the text and the characters its ruby
  (scheme `characters`). Never written by hand: after changing a yue sentence, lexicon entry or story line, run
  `cd pipeline && uv run nabu jyutping ../courses/yue` (it lists readings it took from PyCantonese for a person to
  check); the compiler and `--check` (tests) catch a stale one. Tones are never typos there (contrast sets).
- Classifiers are governed by lexeme (the owner on #97, 2026-12-16; packages/katantra/languages/yue/notes/phrases.md): a noun lists the
  classifiers and measure words it takes (lexemes.yaml `classifiers`, its usual one first; REVIEW), and language.yaml's
  `phrase` merges a classifier (`clf`, before its noun) only onto a noun that lists it (`listed: classifiers`), never a
  feature. A demonstrative, number or question word written with its classifier (呢本, 嗰隻, 幾位) is one token whose
  base is the classifier. A new noun the course counts needs its list; where a classifier could govern two nouns of its
  sentence, state the relation on its tokens (`n`, `head`, `rel`).

## Closed-first track
- yue's closed-first track: units/cf01-cf12 and cv01-cv08; after an edit run `nabu jyutping` as for every yue unit, and
  check a lexeme no token wrote before (it takes that form's reading from PyCantonese); docs/rules/yue-closed.md lists
  every closed lexeme with M&Y's pages.

## Merging
- yue, lzh and tok merge (2026-12-01, packages/katantra/languages/yue/notes/rules.md; lzh's and tok's beside it): none inflects, so each states `requires: {}`
  (the schema allows it for this; a category it names still requires something) and every token stands in its
  citation cell as before. yue's 哋 (`pl`) says it merges onto a pronoun (`on: {at: after, pos: [PRON]}`) and is
  written, never a zero; a singular pronoun is the pronoun alone (no zero `sg`); its other tokens of several lexemes
  (呢本, 禮拜六, 四十, 得唔得閒) write words of their own and merge nothing. lzh and tok write one lexeme a token.
  Their bundles stayed byte-identical (REVIEW). A new token of theirs chooses no value; a new bound lexeme says its `on`.

## Gate pool
- yue's pool (538, `llm:claude@yue-gates-v1`, REVIEW; sources in `nabu/notes/yue/gates`): Han written with no spaces
  and full-width marks (the profile's `writing`), Jyutping in lower case; a demonstrative is written with its classifier
  (`呢+本` in a spec). After a build, strip "，" from Han `reverse` lines and run `nabu jyutping`. A ruby layer whose
  scheme has no `answer` (yue's `characters`) is spelled in the course orthography of its `lang`. A bound lexeme whose
  every host is closed-class (yue's 哋) is those lexemes' own, as such a rule is. Never 飲 + 茶 as two words: the
  glossary reads them as 飲茶 (dim sum). Nearly every yue sentence holds several closed lexemes, and a gate opens only once its
  other targets are learned: each track starts with gates holding one closed lexeme among open words (我飲奶茶).
