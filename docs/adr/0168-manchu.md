# 0168. Manchu: the Qing's written language, in its vertical script with Möllendorff's transliteration, read and written

- Status: Accepted (the owner, 2026-12-13; the lexicon paragraph brought up to date the same day)
- Date: 2026-12-03
- The owner asked for a Manchu course built with two tracks from the start (ADR 0162), and put the books in the
  library: Gorelova (2002), Norman (1978, and 2013), Möllendorff (1892), Roth Li (2000) and the Qing primers
  *Qingwen qimeng* and *Qingwen zhiyao*. Fonts: "feel free to use Noto Sans Mongolian".
- Built 2026-12-03: ten units on the main track (A1 to A2), a closed-first track of nineteen (cf01-cf11,
  cv01-cv08), an alphabet track of twelve lessons (letters, then syllables); 563 sentences and story lines, 352 lexemes, every one an LLM's draft
  awaiting a reviewer who reads Manchu.

## Context

Manchu was the language of the Qing state (1636-1912): its edicts, memorials, histories and translations of the
Chinese classics were written in it, and the bannermen learned it from Manchu-Chinese primers. Few speak it today
(Xibe, in Xinjiang, is its living descendant and has a script reform of its own); people learn it to read Qing
documents. So the course teaches the written language of the eighteenth century, read and written, never heard.

Its script is the Mongolian script as the Manchus reformed it in 1632, with dots and circles that tell apart what
the Mongolian letters leave alike. It is written in columns top to bottom, the columns running left to right, and
has no horizontal form. Unicode encodes it in the Mongolian block (U+1800-U+18AF): the letters Manchu shares with
Mongolian, the Sibe letters it uses and its own. Scholars write it in Möllendorff's transliteration (1892), as
Norman's dictionaries do: one Latin letter or fixed group for each letter of the script.

What the library has (ADR 0079; notes in `nabu/notes/mnc/references.md`): Gorelova's *Manchu Grammar* (the grammar
the course follows, by printed page), Norman's *Concise Manchu-English Lexicon* (glosses and principal parts), and
the books above. Vovin et al. (2023), *The Tungusic Languages*, charts each letter's code point (pp. xxiv-xxv).

## Decision (proposed)

**A course `mnc`, written Manchu, for English speakers, with two orthographies, every sentence pinned in both.**

- **`mnc-Mong/standard`** (profiles/mnc-Mong.standard.yaml), the course's target: the Manchu script, always
  vertical (`layout: {vertical: vertical-lr, verticalPolicy: always}`, CSS Writing Modes 4 and W3C's Requirements
  for Mongolian Text Layout), set in Noto Sans Mongolian (OFL-1.1, `@fontsource/noto-sans-mongolian`, one face
  unsplit, so no word's letters come from two subset files) at 1.4 times the size of Latin text. The Manchu Studies
  Group's fonts state no licence and are not used. Möllendorff's transliteration is pinned on every word as a
  reading (scheme `mollendorff`, ruby over the whole word, off until the learner turns it on, then over every word
  or new words only: ADR 0131). The Manchu comma and full stop (U+1808, U+1809) are its punctuation.
- **`mnc-Latn/mollendorff`** (profiles/mnc-Latn.mollendorff.yaml): the transliteration alone, as grammars and
  dictionaries write it; lower case but for names. ū and u, š and s are other letters of the script: their marks are
  required (ADR 0134).
- **Typing.** A learner may type the script with a Manchu keyboard or type Möllendorff's letters into the script's
  field: the script profile's `normalize` maps typed Latin (ng before n, c'y before c; v for ū and x for š, as the
  Manchu Studies Group's keyboard has them) to the letters it transliterates, and removes the variation selectors
  and the vowel separator (U+180B-U+180F), which choose a letter's shape, never the letter. Conformance vectors
  `normalize/mnc/*` pin it in both harnesses.
- **The genitive's i** stands apart from its noun (Gorelova pp. 175-176, as the case words all do) in the shape i
  has inside a word, which the encoding asks for with FVS1 (U+1873 U+180B). Content keeps the selector; the
  compiler's `text.non-canonical` check passes over variation selectors, which a profile may remove for grading
  without making the content non-canonical (`is_variation_selector`, by the Unicode property).
- **Read and written, no audio** (as lzh and chg, ADR 0071): `facets: [recognize, produce, read-script,
  write-script]`. No voice model speaks Manchu, and a voice borrowed from Mongolian or Xibe would teach sounds the
  written language does not have.
- **The lexicon** (`lexicons/mnc`, the merge model from the start, ADR 0158-0159; packages/katantra/languages/mnc/notes/rules.md): a lexeme's
  form is its transliteration; a verb is its stem and the one lexeme that brings its form (-mbi, -mbihe, -ha, -ra,
  -rakū, -hakū, -me, -fi, -ci, -ki, -kini, the bare stem), each an allomorph by the verb's harmony class (`e`, `o`;
  `ka`, `ke`, `ko` for the perfects in -ka); the question's -o (-n after -kū); the plural of nouns of people by
  class. The case words are words of their own (ADP), written apart. A personal or demonstrative pronoun writes its
  case as one word with it, so there the case word merges onto it (the owner, 2026-12-06: mini is bi + i.gen); si,
  i, ce, suwe and bi, be end in an unstable n (sin, min: sin-i, mim-be), not written at a word's end. bi and be
  never stand alone (`requires: [Case]`): their nominative is listed and brought by a zero `nom` that merges only onto
  a pronoun storing one (`on.stored`; the owner, 2026-12-08 and 12-09: a pronoun merges its case as any word does, and
  a citation form has no bearing on grammar). packages/katantra/languages/mnc/notes/rules.md has the detail. Glosses follow UD and Leipzig.
- **Tracks.** The main track (u01-u10): who someone is, where, going and coming, the market, the past, learning,
  numbers and time, the weather, the hunt, and the Qing's foundation myth (Bukūri Yongšon, retold in the course's
  own sentences, facts from Kim 2020). A closed-first track (ADR 0162; docs/rules/mnc-closed.md): the pronouns, case
  words, verb endings, postpositions and particles in eleven units over 37 open words, then eight vocabulary units
  with the main track's stories. An alphabet track (units/abc.yaml, ADR 0088, 0133): five lessons of letters, each
  followed by one or two of syllables (a consonant and its vowel, written joined: the owner asked for both,
  2026-12-03), each word asked as its Möllendorff reading.
- **Persons.** Manchu marks no person or gender on the verb. si (you, one) and suwe (you, several) are tagged
  (`persons: {addressee: sg|pl}`); English "we" takes be (the listener left out) and muse (the listener taken in)
  alike, unless the English says which ("let's", "you and I": muse). He and she are i or tere.
- **Accept sets** (ADR 0085): a subject pronoun the verb leaves understood may be left out; a time word may stand
  before or after the subject; i or tere for he and she.
- **Sources.** Facts only from the books (suffixes, their harmony, what a postposition governs, spellings, glosses);
  no sentence, dialogue or translation of theirs. Every sentence is an LLM's draft (`llm:claude@mnc-draft-v1`,
  status draft); the course's generator (reference library, `nabu/notes/mnc/generator`) writes the lexicon and every
  unit from one line a sentence and checks each token against the rules through @nabu/core.

## Consequences

- The first course in a vertical-only script whose letters join: <T>, word banks and readings are set
  `vertical-lr` on the prompt, reading and word-bank scopes; the visual matrix's vertical pass covers it.
- A second script (after sitelen pona) where a typed Latin answer is read as the script's letters.
- The variation-selector exemption applies to every course: a profile that removes a selector no longer makes
  content that keeps one non-canonical.

## The owner's answers (2026-12-03)

1. **The genitive stays apart.** The course writes abka i, never abkai (Gorelova pp. 175-176 joins it
   "occasionally"); no join is stated, so a typed abkai is not taken.
2. **Möllendorff, for now**, as Norman writes it; Abkai and Xinmanhan are not offered.
3. **Stories from the Qing primers.** Later units' stories may be the dialogues of *Qingwen qimeng* and *Qingwen
   zhiyao* (public domain), retyped from page images, as chg's are its sources' passages. manc.hu is another
   place to look (the owner has an account there): before anything is taken from it, its terms and the rights in
   each text (a Qing text is public domain, a modern transcription or translation may not be) are to be read.
4. **Read-only**, unless a voice is found that speaks Sibe (Xibe): only then is audio taken up again.
