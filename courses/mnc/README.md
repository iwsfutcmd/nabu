# mnc: Manchu

A course in written Manchu, the language of the Qing state (1636-1912), for adult English speakers starting from
nothing, A1 to A2 ([ADR 0168](../../docs/adr/0168-manchu.md), Proposed). Read and written, never heard: no voice
speaks it. This file is the brief, brought up to what was built. All of it is drafted (563 sentences and story
lines, 352 lexemes; LLM drafts, status draft) and compiles clean; [REVIEW.md](../REVIEW.md#mnc-manchu) lists what a
reviewer who reads Manchu should look at first. The owner's answers to the ADR's questions (2026-12-03): the
genitive stays apart, Möllendorff for now, later stories from the Qing primers, and no audio unless a voice that
speaks Sibe (Xibe) is found.

## Three paths

- **The main track** (units/u01-u10): who someone is, where, going and coming, the market, the past, learning,
  numbers and time, the weather, the hunt, and the Qing's foundation myth (the three heavenly maidens at Lake
  Bulhūri, the magpie's red fruit, Bukūri Yongšon of the Aisin Gioro), retold in the course's own sentences.
- **The closed-first track** (units/cf01-cf11, then cv01-cv08; [docs/rules/mnc-closed.md](../../docs/rules/mnc-closed.md)):
  the pronouns, case words, verb endings, postpositions and particles first, over 37 open words, then the vocabulary
  with the main track's stories.
- **The alphabet track** (units/abc.yaml): the script in five lessons of letters, a, e, i, o, u, n, m first, then
  b s t d l, k g h ū, š c j y, r f w ng, each followed by a lesson of syllables, a consonant and its vowel joined
  (na ne ni no nu; ka ga ha ko beside ke ge he ki), since a letter changes shape by the vowel after it (the owner,
  2026-12-03: letters and syllables both); twelve lessons. Each word is asked as its Möllendorff reading. p and the
  letters for words from Chinese wait.

## What follows from the language and its script

- **The script is vertical and nothing else.** Words run top to bottom, columns left to right (vertical-lr); a
  letter's shape is chosen by the font from its place in the word. The course sets it in Noto Sans Mongolian, larger
  than the Latin around it, and pins Möllendorff's transliteration on every word as ruby the learner can turn on.
- **Two ways to answer.** The Manchu-script orthography takes a Manchu keyboard or Möllendorff's letters typed on an
  English one (v for ū and x for š too); the Latin orthography is the transliteration grammars use, where ū and š
  are other letters, their marks required.
- **A verb is a stem and an ending**, the ending chosen by the stem's vowels (gene-he, hūla-ha, o-ho), and the
  endings carry tense, aspect and mood: a slip that trades one for another is another form, never a typo.
- **The case words stand apart** (boo de, bithe be, hecen ci, ama i boo), the genitive's i in a shape of its own;
  the pronouns write theirs as one word (mini, mimbe, minde, minci).
- **No person on the verb, no gender.** You is si to one person and suwe to several (tagged); we is be without the
  listener and muse with them, both accepted where the English does not say which.

## Sources

Facts only (suffixes, their harmony, what a postposition governs, spellings, glosses), never the books' sentences:
Gorelova, *Manchu Grammar* (2002), by printed page; Norman, *A Concise Manchu-English Lexicon* (1978) and *A
Comprehensive Manchu-English Dictionary* (2013, its guide to the script); Möllendorff, *A Manchu Grammar* (1892);
Vovin et al., *The Tungusic Languages* (2023), for the code points. Kim (2020) for the facts of the foundation myth.
Notes in the reference library (`nabu/notes/mnc/references.md`).

The lexicon and every unit were written by a generator kept in the library (`nabu/notes/mnc/generator`: one line a
sentence, the lexicon in Python, each token checked against the rules through @nabu/core). The units are sources now;
edit them here, or the specs and run the generator again (its README says in which order).
