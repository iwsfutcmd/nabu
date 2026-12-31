# Levantine Arabic (Lebanese) (courses/apc)

Notes for this language only; the root CLAUDE.md applies too. Its lexicon is packages/katantra/languages/apc, its rules in notes/ there (docs/rules/apc-closed.md: the closed-first track).

## The course (see docs/adr/0080)
- apc has thirty units, checked against Kline (2022); units 21–30 (B1) were put through the rules by a generator kept
  in the reference library (`nabu/notes/apc/generator`), then edited as sources. Lexemes spelled alike take a suffix (ra7.fut, fi.can, men.than,
  ba3d.still, jem3a.uni); multi-word patterns are rules (packages/katantra/languages/apc/language.yaml `rules`: rule:used-to,
  rule:was-doing, rule:shu-excl), named in a sentence's `uses`.
- Spelling: -o/-a (his/her, him/her; enno, la2anno) are ـه/ـها as Kline writes them, ـو/ـا accepted; -on (their) is ـهن.
  Vowel marks put a damma before ـه (بَيُّه): the voice says -o from it. New vocalizations mark ج as a sun letter.
- Vowel marks write the helping vowel in every cluster that ends a word (the owner, 2026-11-21): خِبِز, بِنِت, كِنِت,
  فيلِم; a damma after a damma inside the stem (صُبُح), a kasra before the past's -t (رُحِت). A new vocalization follows
  it; the Arabizi stays as written (khebz). No word stores it: it is a rule (docs/lexical-forms/apc.md). Inside a
  word it stands before an ending that begins with a consonant that is said (بِنِتْكُن, سْمِعِتْني), never before a
  vowel or the silent ه of their (إِبْنْهُن, ebnon). "She" in the past has the speaker's shape (3ajbetni, 3azmetna).
- A voice's `spoken` may name only items that voice reads: in a two-voice cast an item's voice can change (ADR 0078),
  and `nabu audio generate` then refuses. Use it for homographs in one-voice casts, not to keep old clips.
- Gender and number (ADR 0132 amendment, then ADR 0159): a noun's gender is its lexeme's, stored only where
  language.yaml's `defaults` do not give it (teta, Beirut `feats: {Gender: Fem}`; ahwe, قهوة, by its ة); its token
  lists its number's lexeme (ahwe + `sg`, wlad + `pl.noun`); an adjective or participle lists its agreement (kbire:
  kbir + `fs`; `ms`, `pl`); hayde, hiyye, enti still choose gender and number; in both scripts alike. So `iPlusOne`
  is 2. The verb-prefix contrast names verb forms (`forms`), so a noun's first letter stays a typo.
- "Wait" is natar (نطر), never stanna, which is South Levantine (Kline 2022, p. 135; #587). "While" is pronoun + w + circumstance
  (*ana w 3am ekol*, p. 177): the pronoun comes before w and is never left out; its w states `head` and `rel: cc`.
- na22a (choose) is taught so that lessons write -ayt on two words (ghannayt, na22ayt); the gates ask it on khallayt: never put khallayt in a lesson.

## Audio
- `pauseTime`: the woman's voice has 0.3, the man's none (it would remake approved lines). apc and fa keep no form clips.
- apc's voices (ADR 0058, 0078): Lahgtna on OmniVoice, local (`uv sync --group omnivoice`, CI skips it), reading the
  vowel-marked text, each cloning its reference (beirut-m, beirut-f; `nabu audio cast`; recasting makes clips stale). Clips are CC-BY-NC-4.0
  (the weights are non-commercial). bfloat16; CPU ~15 s a clip, a T4 ~11 s; generation resumes. Live test: NABU_OMNIVOICE=1.

## Closed-first track
- Second words for a spelling rule met on one (`llm:claude@apc-second-words-v1`, edited in the units): ra2y (akhad, a hamza on أ; both tracks), inshalla
  (el7amdella, God's name; closed-first). Their tokens pin their vowel marks: the marked layer counts only those. REVIEW.
- apc's closed-first track: units/cf01-cf13 and cv01-cv08, both orthographies from one line of lexemes, Arabizi's
  proclitics apart; docs/rules/apc-closed.md lists every closed lexeme with Kline's page.
  The dual of a noun in -iyye (`llm:claude@apc-dual-v1`): lessons write shamsiyyten, the gates ask sayfiyyten. Never put sayfiyyten in a lesson. Its tokens pin their own
  vowel marks for a word the main track writes, so no main-track clip goes stale.

## Rules and spelling
- apc's helping vowel at a word's end is the marked layer's `spell` (the form keeps the cluster: رُحْ+ت), never a
  rewrite; inside a word it is the rewrite `rule:apc-helping-vowel|inside`, which Arabizi may leave out.
- apc-Latn's free spellings are stated in its profile (the owner, 2026-11-23; each REVIEW with its measured cost):
  e/i, i/ee and e/ei before a consonant, o/u (with ou), an initial 2a/2y, and the helping vowel, one line per final
  cluster (a new word ending in another cluster needs its line; clusters ending in t, and 3d, stay out: they would
  merge the past's -t with -et, kent with kenet). Arabizi writes no length, so a short vowel takes the long spelling
  too. Each was proved to merge no two forms the course keeps apart: keep that proof for any new one.
- apc follows Kline where the course differed (the owner, 2026-11-23): re7t, er2os, a3zmak, shrab, sefart, be7ki,
  b3at(li), ليكوا; the old spellings are accepted. A verb's lemma is its he-past as the rules give it; a lexeme cited
  in another cell says so (`citation`: 2a3ed, seken, wa2ef, khayef), and `nabu forms` checks lemmas through that cell.
  A lemma whose letters the sentences write as another word takes its marks from the vocalization's `lexemes`.
  apc's clips carry word timings (`nabu audio align`).
- docs/lexical-forms/apc.yaml and apc-review.md are a frozen record.

## Merging
- apc merges (2026-11-28, ADR 0159 step 2; packages/katantra/languages/apc/notes/rules.md): its tokens list the lexemes that bring a verb's,
  adjective's or noun's values (`{lexeme: ind}, {lexeme: impf-3}, {lexeme: shereb, base: true}, {lexeme: pl.verb}`);
  one merged into its base has no `surface`, nor has a base that writes the whole token. The compiler folds them into
  the base's values (`_fold_merged`: the lexicon's `realises`, no realising in Python) for every step but the token
  check, which realises the lexemes (`Site.merged`). A cell is realised through the
  lexemes that bring it (core `mergeFor`, `realise` by cell); a cell none inflects (`Realisation.inflected`: writes a
  letter, chooses the stem, or is a zero beside forms it writes elsewhere) is no-rule when strict, unless the
  citation. `on.or` names further hosts (apc -e: an adjective or a noun, a verb only as its participle); a base's
  `requires: []` is a word that never inflects. Demonstratives, phrase interjections and the dual's base still choose
  values; a pronoun's gender and number are its own, stored (enti, ento; REVIEW). A new apc sentence's tokens list lexemes, never `feats` on a verb, adjective or noun.
  The compiler's `token.chosen-value` (error) catches a lexeme of a token that chooses a value some bound lexeme brings
  onto its part of speech, and `form.incomplete` (error) a token whose words still lack what they require (a phrase as a whole: one of its words brings what its category requires; a phrase whose
  category requires nothing, a formula such as por favor, is not checked; #106), in every merging language; demonstratives (`PronType=Dem`) and phrase lexemes are let through, and a pronoun
  merges its case like any word (the owner, 2026-12-08: its own values stored or in `chooses`).
- apc's phrase (#37, packages/katantra/languages/apc/notes/phrases.md, REVIEW): a subject marks its verb's person, gender and number and a
  participle's or predicate's gender and number; a subject pronoun drops only before a finite verb; an adjective
  follows its noun and agrees (its number alone after a plural). Personal pronouns store Person, Gender, Number; the
  possessive and object suffixes bring `Person[psor]`/`Person[obj]` and the rest.
- Definiteness agrees (#261, the owner 2026-12-20; Kline 2022 pp. 11-12; REVIEW): the article (el, hal) brings
  `Definite=Def`; a noun or adjective without it is `Ind` (the phrase role's `default`), and an attribute `agrees` in
  Definite. So a bare adjective after a definite noun is its predicate (el akl tayyeb), found by `findHeads`, never
  stated. Heads are stated only where findHeads leaves a word unsettled (`nabu heads ../courses/apc` must say 0): a
  subject beside a second noun that could be one (a time or place noun, `obl`: el ta2s 7elo el yom; bel shiti el ta2s
  bared), an ordinal's noun (`nmod`: hayde awwal marra), a subject of the first of two predicates. A relation inside one
  token (el's `det`, b's `case`) is no stated head (heads.py).
- Prepositions state `case` and determiners `det` onto their noun (#560; Kline 2022 p. 50; REVIEW). In Arabizi the
  article is a word apart and brings Definite as it does inside a word; 3al and bel state its `det`. A subject before
  a predicate and a verb (ana ta3ban, ma ra7 etla3) is stated on the predicate, or a swap leaves that as it was.
- Deflected agreement (#474, REVIEW; Kline 2022 pp. 11-12, Al-Masri 2015 pp. 105, 140): a plural that names no person has
  its verb, predicate and adjective in the plural or the feminine singular (el dafeter mrattabin, mrattabe): the phrase's
  `unmarked` with `as`. The course may write either; `nabu variants` adds the other. A noun of people says
  `semantic: [person]` in the lexicon and takes the plural alone: give it to every new one.

## Composed sentences (#38, ADR 0171)
- `composed: true`, `lexicalSwaps: {pos: [NOUN], each: 1}`. Subject swaps are pronouns only (closed class); a noun or
  name for another is a lexical swap. ana and nehna say no gender: a composed sentence's accept set takes both
  (`phrase-variants` `open`). A composed word the vocalization lacks is marked by the layer's `spell` (#313).
- A predicate the merge could give the wrong subject states it (`n`, `head`, `rel: nsubj`, as s.cv07.15); la7al is
  `Reflex=Yes` (its ending is its subject's).
