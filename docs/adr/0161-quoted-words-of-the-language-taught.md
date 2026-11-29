# 0161. Words of the language taught quoted in another language's text are tagged as that language

- Status: Accepted
- Date: 2026-11-29
- Builds on [0019](0019-self-hosted-fonts.md) (self-hosted faces; no system fallback for language data), [0029](0029-bundle-format.md)
  (the bundle format) and [0109](0109-names-and-schemes-are-data.md) (reading schemes are data).
- The owner, 2026-11-29, on the two font faults in the fa gloss dialog and Data page: "Yeah go for both", after
  Claude proposed that a run in another script inside an English gloss or note be set as its own isolated text, in
  that script's face and direction, tagged by the compiler with the course's language.

## Context

Support-language text quotes the language taught. fa's form names cite Persian ("was (بود-): we", "present without
mi- (دارم, خواهم: a few verbs; else literary)"), and its rule notes quote whole Persian sentences. The compiler tokenized such a text as one English TaggedText (en-Latn), so the Persian words were
tokens of an English text: <T> set them in the English face, which has no Arabic letters, and the browser drew them
in whatever the device had (FreeSerif in the pinned test image, small and serif); nothing tagged them as Persian for
a screen reader, and nothing isolated them, so their punctuation took its direction from the English around it.

A second fault had the same root, a text tagged with a language its letters are not in: a reading shown as text of
its own (the Data page, a homograph's other readings) took its scheme's tag only where the scheme has an `answer`
orthography. fa's transcription and hbo's tiberian are shown, never asked, so their readings were tagged as the
Persian or Hebrew they read: right to left, in Vazirmatn or Noto Serif Hebrew, which lack ʿ and the Latin letters.

## Decision

1. **A token may quote the language taught** (`quote` on a Token, schemas/tagged-text.schema.json: the course
   orthography it is written in and its tag). The compiler (`support_text`, `_quote` in nabu/compiler/build.py)
   marks, in a text whose language is not the one taught, every word in another script than the text's that one of
   the language's orthographies writes (fa-Arab/standard, with its tag fa-Arab-IR), the punctuation and spaces
   between two words quoted alike, and a hyphen joined to one (a cited stem or ending: بود-). A word no orthography of
   the language writes stays as it was. The language taught's own text quotes nothing: a Latin word in a Cantonese
   sentence is Cantonese.
2. **<T> sets each run of tokens quoting alike apart**: an element with the quote's `lang` and `dir` (so a bidi
   isolate), its orthography's face where the course's profiles are at hand (Vazirmatn), else its script's, upright
   where its script has no italic. The tokens keep their indexes (highlight, taps).
3. **An orthography's faces are for text in its script**: <T> takes a profile's `fonts` only where the text's script
   is the orthography's, and a reading shown as text of its own is tagged in its scheme's language wherever the scheme
   names one (core `shownReadingTag`: its answer, else its `lang` in its `latin` orthography, else in the text's).
4. The bundle format is 7 (a token's shape changed).

## Consequences

- fa's form names and notes show their Persian in the Persian face, right to left within the English, and tell a
  screen reader they are Persian; so does any course whose glosses or notes cite its own script (chg's Nastaliq, yue
  and lzh's characters, which now also load the Han faces).
- A gloss can cite only the language taught: a word of a third language (Greek in an apc note) is left as before.
- Text built at runtime from strings (none quotes the course's script today) carries no quotes; only compiled text does.
- fa's transcription and hbo's tiberian readings on the Data page are Latin, left to right, in the Latin face.
