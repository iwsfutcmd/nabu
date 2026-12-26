# 0169. Marathi: the standard language in Devanagari, with a phonemic transcription as ruby

- Status: Accepted (the owner, 2026-12-22,
  [#552](https://github.com/iwsfutcmd/nabu/issues/552#issuecomment-7967359776): "Accept … 0169 …"; "Seems fine. For
  the open question: check the refs.")
- Date: 2026-12-03
- The owner asked for "a full Marathi course. Two tracks, as is now standard", making do with the library and
  Claude's own knowledge.
- Built 2026-12-03: ten units on the main track (A1 to early A2), a closed-first track of nineteen (cf01-cf11,
  cv01-cv08), an alphabet track of eight lessons; 1,018 sentences and story lines, 273 lexemes, every one an LLM's draft
  awaiting a reviewer who speaks Marathi. Voices cast 2026-12-03 (below); clips made since on a GPU (courses/mr/audio).

## Context

Marathi is the language of Maharashtra, spoken by some 80 million people, written in Devanagari (the same letters as
Hindi, with ळ and the eyelash ra ऱ्य of its own, and ॲ ऑ for English words). It is an Indo-Aryan language with three
genders, a direct and an oblique case (the stem a postposition takes), postpositions written joined to their noun,
a verb that agrees in person, number and gender, and a past that agrees with its object where the doer takes -ने.

What the library has (ADR 0079): Deshpande & Salpekar, *Teach Yourself Marathi* (1991), a short practical grammar
whose text layer is an OCR of uneven quality (read Devanagari from page images); Pandharipande's chapter in Cardona &
Jain, *The Indo-Aryan Languages* (2007); Masica, *The Indo-Aryan Languages* (1991). No dictionary: glosses and
spellings are Claude's knowledge of the standard language, checked against the grammars where they speak.

## Decision (proposed)

**A course `mr`, standard Marathi as Pune and Mumbai write it, for English speakers, in one orthography.**

- **`mr-Deva/standard`** (profiles/mr-Deva.standard.yaml): Devanagari as the Maharashtra government's spelling
  rules (1962, revised 2009) write it; Western punctuation, the danda read as a full stop; set in Noto Sans
  Devanagari (OFL-1.1, `@fontsource/noto-sans-devanagari`, the devanagari subset in one file) at 1.1 times the
  size of Latin text, line height 1.8. Typed answers are graded as grapheme clusters (aksharas): the keyboard typo
  model reads CLDR's Marathi layout; the verb's person endings are contrast sets (a slip from बोलतो to बोलते is
  another word, ADR 0066).
- **A transcription as ruby** (scheme `marathi-transcription`, profiles/mr-Latn.transcription.yaml): ISO 15919's
  letters as the word is said, with no schwa the word does not say (मुलगा mulgā, करतो karto). It is pinned on every
  token from the token's lexical form (`nabu readings`), off until the learner turns it on, then over every word or
  the words still new (ADR 0131). Shown, never asked or graded: no `answer`, no Latin orthography in the course.
  The alphabet track reads its letters and words in it (ADR 0133).
- **The lexicon** (`lexicons/mr`, the merge model from the start, ADR 0158-0159; packages/katantra/languages/mr/notes/rules.md): a lexeme's form is
  the same phonemic Latin, `_` marking a conjunct, which the profile's `spell` writes in Devanagari. A noun is its
  stem and the lexeme that brings its case and number (dir.sg, dir.pl, obl.sg, obl.pl), by its gender and its cited
  ending; an agreeing word takes a gender zero first; a verb its form (-त-, -ल-, the future, -णे, -त, -ऊन, -आयला, the
  command) and, if finite, its person. Postpositions are clitics (ADR 0166) on the oblique, each listed on its token
  with its own surface (घरात: घरा + त, as apc lists its suffix pronouns), so it stays a lexeme of the token. Case=Obl
  is Leipzig's OBL, a stated departure from UD (whose Hindi treebank says Acc), and VerbForm=Sup (-आयला) is SUP: two
  rows added to lexicons/gloss-labels.yaml.
- **Tracks.** The main track (u01-u10): greetings and names, the family, food, the town, the day, the market, the
  past (with -ने), the future, and Ganpati at home, a story and a roleplay scenario a unit. A closed-first track
  (ADR 0162; docs/rules/mr-closed.md): the pronouns, the copula, the possessives, the oblique and the postpositions,
  the verb's tenses and forms, the numbers, the conjunctions, in eleven units over 36 open words, then eight
  vocabulary units with the main track's lessons and stories. An alphabet track (units/abc.yaml, ADR 0088, 0133):
  eight lessons of letters and vowel signs.
- **An abugida's alphabet track.** A vowel sign (ा ि ी …), the virama and the anusvara are taught on क, as Marathi
  primers teach the barakhadi (का kā, कि ki), and found in a word wherever they stand; a conjunct is read as its
  letters (त्र is त and र). The profile names them for its track alone (`scriptTrack.marks`, a new optional key of
  schemas/orthography-profile.schema.json): never `match.marks`, which would make grading take a vowel for an
  optional mark. The compiler's alphabet reader (pipeline/src/nabu/compiler/script.py) reads a grapheme cluster that
  holds several letters once its marks are taken away as each of them; a profile's own multigraphs (uz sh) stay one.
  grc's and chg's bundles are unchanged by it.
- **Persons** (ADR 0075): the verb marks a speaker's and a listener's gender in the present and the past (मी जातो, a
  man; मी जाते, a woman; तू जातोस, जातेस): such sentences are tagged and drafted for both, and तू and तुम्ही (one
  person, or several or politely) are tagged `addressee: sg|pl`. Every person the language marks is exercised.
- **Accept sets** (ADR 0085): आम्ही or आपण for an English "we" that does not say whether the listener is in it; a
  subject pronoun the verb's ending names may be left out; a time word may stand before or after the subject; ते,
  त्या, ती for "they" whatever the gender.
- **Audio: OmniVoice's designed voices** (the owner, 2026-12-03, by ear). A listening test of twelve course items
  (four word cards, eight sentences) compared eSpeak NG, MMS-TTS's Marathi voice, OmniVoice cloning two OpenSLR 64
  speakers, and OmniVoice designing a voice from speaker attributes; the designed voices sounded best. Whisper
  large-v3-turbo's round trip agreed roughly (sentences: designed woman 0.08 of characters wrong, clones and designed
  man 0.13-0.14, MMS 0.27, eSpeak NG 0.52; the human references themselves 0.10-0.42). Two voices are cast
  (`nabu audio cast --instruct`): mr-f, "female, young adult, moderate pitch", and mr-m, "male, middle-aged,
  moderate pitch", each a designed reference every clip clones, on the base OmniVoice checkpoint es and bar pin,
  `language: mr`. Clips are CC-BY-NC-4.0 (the weights). Rated good (ADR 0091: a model trained on Marathi); no
  Marathi speaker has heard it yet, and clips the round trip fails stay out until a listener passes them. SYSPIN's
  Marathi VITS voices (CC-BY-4.0), Indic Parler-TTS (Apache-2.0) and IndicF5 (MIT) were not heard: one would allow
  commercial use.
- **Sources.** Facts only from the books (endings, what a postposition stands on, the order of the letters); no
  sentence, dialogue or translation of theirs. Every sentence is an LLM's draft (`llm:claude@mr-draft-v1`, status
  draft); the course's generator (reference library, `nabu/notes/mr/generator`) writes the lexicon and every unit
  from one line a sentence and checks each token against the rules through @nabu/core.

## Consequences

- The first Indic course and the first abugida's alphabet track: a script track's marks may now be named apart from
  grading's (`scriptTrack.marks`), and a cluster of several letters is read as each of them.
- Two gloss labels, OBL and SUP, with their `gloss.abbr.*` messages.
- A word whose oblique writes a vowel sign (घरात, शाळेत) has no gloss line pieces: core's `segmentSpelling` cannot
  part a vowel sign from its consonant, so the dialog shows the word whole. Words whose oblique writes nothing (आईने,
  तिला) are parted.
- A course in a script whose spacing marks and conjuncts need height: its line height is the profile's, and the
  visual matrix's LTR pass covers it.

## Questions for the owner

1. The sound statement: answered (the owner, 2026-12-13: "Vowel length is non-contrastive in Marathi, but I'm not
   so sure about the sibilants"). ि and ी, ु and ू (and the letters इ ई, उ ऊ) say one vowel each, stated as fixed
   correspondences: a typed word with the other one is an orthographic miss, and the word's spelling a leftover. The
   vowel signs are read as units of their own for it (`sound.splits`, a new optional key of the sound statement:
   Unicode clusters a sign with its consonant). श and ष are not stated until someone who knows is sure.
2. The transcription: answered (the owner, 2026-12-13: "I agree on 15919 as said"). ISO 15919 as the word is said,
   as built (no unspoken schwa, ṁ for the anusvara: mulgā, karto), not letter by letter (mulagā) nor a popular
   romanization (mulga). Its i/ī and u/ū follow the spelling (pāṇī, gurū), length
   specified though it is not contrastive (question 1; the owner, 2026-12-13: "with length specified").
3. -ला on a person who is the object (मी राहुलला पाहिले) and the compound tenses (करत होतो, केले आहे) are not taught
   yet: which first? Answered from the references, as the owner asked (2026-12-22: "check the refs"): -ला first. It is
   what an animate object takes in every tense and mood, an inanimate one taking nothing (Dhongade & Wali 2009 §5.3, p.
   191, and note 7, p. 193, on where it is required; Deshpande & Salpekar 1991 p. 46), so every verb taught needs it.
   Neither book ranks the two for a learner; the order is Claude's reading. Then the compound tenses. [#603](https://github.com/iwsfutcmd/nabu/issues/603).
4. A voice: answered (the owner, 2026-12-03): OmniVoice's designed voices, above.
