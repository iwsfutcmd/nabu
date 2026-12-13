# 0174. Javanese: aksara Jawa (Simplified) and PUJL Latin, words marked in the source and never shown

- Status: Proposed
- Date: 2026-12-13
- The owner asked for "a new Javanese course, built from the ground up" with a closed-first track and the main one,
  built for ADRs 0171, 0172 and 0173, every speech level, aksara Jawa and Latin, and a script track that teaches
  aksara Jawa: "the Latn orthography should be PUJL; the Java orthography should be Simplified (see the
  transliterasi library); the 'underlying' orthography should be jv-Java, but with U+200B separating words (which
  are not displayed in the text presented to the learner, as they break shaping)".
- Built 2026-12-13: twelve units on the main track (A1 to early A2: 63 lessons, 661 sentences, twelve stories), a
  closed-first track of twenty-one (cf01-cf11, 48 lessons and 404 sentences; cv01-cv10, 60 lessons, 572 sentences and
  ten stories), an alphabet track of six lessons (33 letters and signs); 407 lexemes. Every sentence, story line
  and lexeme is an LLM's draft awaiting a reviewer who speaks Javanese. No audio yet (below). The speech levels are
  [ADR 0175](0175-speech-levels.md).

## Context

Javanese is the language of Central and East Java, spoken by some 80 million people: the largest language of
Indonesia and one without a state of its own. It is written today in Latin letters (the Pedoman Umum Ejaan Bahasa
Jawa Huruf Latin yang Disempurnakan, PUJL: schools, the press, Robson and Wibisono's dictionary) and taught and
written, in schools, on street signs and by a growing community online, in aksara Jawa, the Brahmic script of the
Javanese court tradition, in Unicode since 5.2 (U+A980-U+A9DF). The First Javanese Script Congress (Kongres Aksara
Jawa I, Yogyakarta 2021) set out two ways of writing it: Tradisional, with the murda, the mahaprana and the swara
as the old manuscripts use them, and Simplified (Prasaja), which spells a word from its sounds with the twenty
letters of the carakan and shows where a derived word's root ends.

The owner's library (ADR 0079) has: Wedhawati et al., *Tata Bahasa Jawa Mutakhir* (2001: the reference grammar of
the Balai Bahasa); Robson, *Javanese Grammar for Students* (1992); Horne, *Beginning Javanese* (1961); Suharno, *A
Descriptive Study of Javanese* (1982); Robson & Wibisono, *Javanese-English Dictionary* (2002: the speech level of
every headword); the PUJL (Balai Bahasa DIY, 2011); and the Congress's *Tata Tulis Aksara Jawa: Simplified dan
Tradisional* (2021, "KAJ"). The owner's own transliterator, transliterasi-jawa (and the cldr-rbt transforms it
drives), writes Simplified aksara from PUJL Latin.

## Decision (proposed)

**A course `jv`, Javanese as Yogyakarta and Surakarta speak it (`jv-Java-ID`, variety `jv-ID`), for English
speakers, in two orthographies, aksara first.**

- **`jv-Java/simplified`** (profiles/jv-Java.simplified.yaml): Simplified as KAJ writes it and as transliterasi-jawa
  writes it (every aksara spelling of the course was checked against the transliterator): the carakan's twenty
  letters, a word-initial vowel on ha, ha/ya/wa between vowels, wignyan, layar and cecak, cakra and keret, pa cerek
  and nga lelet, a root's last consonant written twice before a vowel-initial suffix (ꦠꦱ꧀ꦱꦺ tasé), a word-initial
  nasal before a stop written after ha (ꦲꦩ꧀ꦧꦺꦴꦠꦼꦤ꧀ mboten), pada lingsa and pada lungsi. Set in Noto Sans Javanese
  (OFL-1.1, `@fontsource/noto-sans-javanese`, one file for the block) at 1.25 times Latin text, line height 2.2.
  Typed answers are graded aksara by aksara (grapheme clusters, spaces and punctuation removed: Simplified writes no
  space). It is the course's first orthography: what a learner sees unless they choose Latin.
- **`jv-Latn/pujl`** (profiles/jv-Latn.pujl.yaml): PUJL, é and è written as a dictionary writes them and accepted
  without their accents (everyday writing leaves them out); the [ɔ] of a word-final a or o a fixed correspondence
  (sega, never sego: an orthographic miss, ADR 0148); the possessor's -ku, -mu, -é and the passive's dak-, kok-, di-
  are contrast sets (ADR 0066: a slip from one to another is another word).
- **PUJL as ruby over aksara** (scheme `pujl`): every aksara token pins its PUJL spelling, shown over the whole word
  when the learner turns it on, then over every word or the words still new (ADR 0131). Never asked or graded in the
  aksara orthography: a learner who wants to type Latin picks the Latin orthography.
- **Words marked in the source, never shown.** Aksara Jawa runs its words together, and the shaping engine joins a
  word's last consonant (with its pangkon) to the next word's first, which takes its pasangan form. The source text
  of every aksara form marks each boundary between words with U+200B: a profile's `segmentation.wordMark` (a new
  optional key of schemas/orthography-profile.schema.json). The compiler checks the marks (`text.word-mark`, an
  error: a mark that does not stand alone between two words, or two words that meet without one) and drops them:
  no bundle carries one, since a mark between words would keep the font from joining them (the owner's rule in
  transliterasi-jawa: "No U+200B in the aksara it writes"). Core's token check (`checkTaggedText`'s `wordMark`) lets a
  token boundary fall inside a shaped cluster where the source marks a word there, and the glossary matcher keeps to
  the marked words (a tap never glosses the end of one word with the start of the next). Where a word's last pangkon
  stands before a word whose first letter carries a pasangan of its own, the text has a ZWNJ after it (KAJ's rule,
  as the transliterator writes it); answers are graded without the ZWNJ and the marks.
- **The lexicon** (`lexicons/jv`, the merge model from the start, ADR 0158-0159; docs/rules/jv.md): a lexeme's form
  is the word in PUJL's letters, `+` where a prefix or suffix joins, `-` between a doubled word's halves; each
  profile's `spell` writes it (conformance/spell-jv.json, 64 vectors). A verb is stored as its base (pangan) and
  cited in the active (mangan, `citation: {Voice: Act}`); it requires a voice: the active's nasal prefix (`av`: a
  rewrite with a branch per initial, `rule:jv-nasal`), the passive's di- (ngoko) or dipun- (krama), dak- and kok-
  (done by me, by you); a noun takes -é/-né (ngoko) or -ipun/-nipun (krama), -ku and -mu (clitics, ADR 0166).
  Verbs fall in three classes: most take the nasal prefix; a bare-active verb's active is its base (tuku, masak,
  dhahar: `bare-active`); a verb with no voice takes none (lunga, turu: `no-voice`, `requires: []`)
  (conformance/realise-jv.json, 34 vectors, two of them errors: av on lunga, di- on turu).
- **An engine change: a prefix reads its base.** An allomorph's `before` condition now reads the base lexeme's
  part of speech, class and own values (`TokenBase.ahead` in core's realiser), as a suffix's `after` always has:
  the active prefix has no form before a bare-active verb, none at all before a no-voice one. Every other course's
  bundle is byte-identical.
- **Tracks.** The main track (u01-u12): greetings and names, the family, food and drink, home and town, the day
  (and an elder's day, in krama inggil), the market, plans (when, where to, with whom), the passive, asking and
  telling (can, must, because), a visit (a guest, illness, having), what is around us (here and there, animals, the
  body, new and old), then times and the small words a main-track learner has not met yet (many, all, only, also,
  then, for, the one that, don't); a story a unit, each line in the level its
  speaker uses to its listener (Budi greets Bu Wulan in krama alus, she answers in krama lugu, he turns to Sari in
  ngoko). A closed-first track (ADR 0162; docs/rules/jv-closed.md): the pronouns
  in every level, the demonstratives, the question words, the prepositions, the voice prefixes and suffixes, the
  aspect words (wis, lagi, arep and their krama), the numbers and the conjunctions, eleven units over few open
  words, then ten vocabulary units with the main track's lessons and stories. An alphabet track (units/abc.yaml,
  ADR 0088, 0133): six lessons of the carakan in its order with the sandhangan, then cakra, keret, pa cerek and nga
  lelet; a sign taught on ꦏ and found wherever it stands, a pasangan read as its letters (`scriptTrack.marks`,
  ADR 0169); each word with its PUJL reading.
- **ADR 0172 from the start:** every allomorph, rule branch and spelling rule the course writes stands on at least
  two words of each track's lessons (`nabu atoms`). A voice prefix has no form before a verb with no voice (lunga,
  turu: the allomorph `none`); such an allomorph is a gap, which core's `atomInventory` names apart (`gaps`): no word
  writes it, `nabu atoms` reports it as `gap`, and no gate asks for it.
- **ADR 0173 from the start: a gate pool on both tracks.** 817 gate sentences (`gate: true`, on each unit's last
  lesson), 379 on the main track and 438 on the closed-first track (258 in its closed phase, 180 in its vocabulary
  units), each a line of the generator's `specs/gates/<unit>.txt` spelled in every level it is right in, saying
  nothing a lesson, story line or other gate says (`gate.seen`) with nothing a lesson of its track has not used by then
  (`gate.new-part`). Every target the pool must hold (`nabu gates ../courses/jv`) has its two sentences, one a
  direction (`gate.missing`: none): each closed word; the voices on verbs no lesson writes with them (the lessons write
  methik, nampa and nampi, nyimpen, ngethok, mbuwang and mbucal, njaluk, nggoreng and masak in the passive alone, and a
  gate asks their active: each branch of `rule:jv-nasal` and the bare active's empty prefix on a verb not seen with
  it); -é, -ipun, -ku and -mu on nouns not seen with them; and the aksara's spelling rules on words not seen spelled
  that way (a final l or r doubled before -é and -ipun: sambelé, montoré). Drafts (`llm:claude@jv-gates-v1`), REVIEW.
- **ADR 0171: nothing to compose yet.** The composer swaps a word whose head marks its values (chg's subject and its
  verb's person). No Javanese head marks a dependent: a verb says no person, number or gender of its subject, and a
  possessor is a clitic of its noun's own word (bukuku) or, in krama, a word that changes nothing (buku kula), so
  `nabu compose ../courses/jv` composes nothing and `composed` stays off. What Javanese would transform is the speech
  level (ngoko to krama: the same meaning, every word in its counterpart), which the generator already writes as
  sentences of their own: a card that asks it is question 5.
- **Sources.** Facts only (forms, speech levels, glosses, the spelling rules); no sentence, dialogue or definition
  of any book. Robson and Wibisono's dictionary checks each word's level and gloss. Every sentence is an LLM's draft
  (`llm:claude@jv-draft-v1`, status draft); the course's generator (reference library, `nabu/notes/jv/generator`)
  writes the lexicon and every unit from one line a sentence and checks each token against the rules through
  @nabu/core. The lexicon has 407 lexemes; the units 1,637 sentences, 817 gate sentences and 135 story lines.

## Consequences

- The first course whose primary orthography runs its words together in a script whose clusters join across them:
  a profile may now mark words in its source (`wordMark`), and the token check and the glossary read it.
- <T> renders a token as its own run where it must (ruby, a tap, a mark): there a word's last pangkon cannot take the
  next word's first letter as its pasangan, and the word shows its pangkon. Plain text keeps the joins.
- No clips: the course's `facets` leave out listening and speaking until a voice is cast (question 3).
- A Javanese a word-finally, and before such an a, is said [ɔ]: the Latin's one correspondence states the first and
  leaves the second for a reviewer (a correspondence reads the next letter, not the next syllable).

## Questions for the owner

1. Tradisional: Simplified writes no murda, mahaprana or swara. A second aksara orthography (`jv-Java/traditional`,
   transliterasi-jawa's Traditional output with the murda for names the owner lists) could be added beside it: is it
   wanted, and as a choice or a later track?
2. The Latin's é and è: accepted without their accents (everyday writing), or required (the dictionary's spelling,
   as es requires its accents, ADR 0148)?
3. A voice: MMS-TTS's Javanese (`facebook/mms-tts-jav`, CC-BY-NC-4.0) is a model of the language; OmniVoice may
   clone a Javanese speaker. Which should be heard first?
4. Dialects: the course is the standard of Yogyakarta and Surakarta. Should East Javanese (Surabaya) or Banyumasan
   forms be accepted where they differ?
5. A level card: Javanese schools drill "change it into krama" (owahana dadi basa krama). The sentences of one spec
   line are the same meaning in each level; a card could show one and ask the learner to type another level's (ADR
   0171's `transform`, with the level in place of the word). Is it wanted, and should it count as producing every
   word it changes?
