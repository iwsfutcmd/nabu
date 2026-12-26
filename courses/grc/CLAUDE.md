# Attic Greek (courses/grc)

Notes for this language only; the root CLAUDE.md applies too. Its lexicon is packages/katantra/languages/grc, its rules in notes/ there (docs/rules/grc-closed.md: the closed-first track).

## The course (see docs/adr/0087)
- courses/grc is Attic, never Modern Greek: no voice may read its text. Every word token pins `readings: {attic: …}`,
  its spelling with each α, ι, υ outside a diphthong marked long (ᾱ) or short (ᾰ) unless a circumflex or subscript
  settles it; `cd pipeline && uv run nabu attic <reading>` checks one. After a change, `nabu audio generate ../courses/grc`
  (needs the tts group: `uv sync --group tts`). The voice is Piper's Greek rapunzelina given IPA (`attic.piper`), a stopgap
  rated bad (ADR 0091): its clips (CC-BY-NC-SA-4.0) are heard only in the audio check, never shipped.
- Grave = acute (silent); missing marks are CORRECT_MARKS unless they spell another course word. Write graves and
  enclitic accents as editions do, in every accept-set alternative too. A lexeme's spellings are lemmas (a grave-only
  variant is a dead glossary entry). Units read public-domain passages (Perseus); take only facts from CGCG and the CGL.
- The alphabet track asks a word as its lexeme's Attic reading in Latin, lengths kept (χώρᾱ chōrā, ADR 0133). A lemma
  no sentence spells gets `readings: {attic: …}` on its lexicon entry (ἀγορά: ᾰ̓γορᾱ́), with the lengths its inflected
  tokens show.
- A noun's gender is its lexeme's (stored where language.yaml's `defaults` do not give it; παῖς `chooses: [Gender]`);
  its tokens list the lexeme that brings case and number (ADR 0158: `{lexeme: logos, base: true}, {lexeme: gen.sg}`).
  Adjectives, pronouns and the article list a gender zero before it (ADR 0132 amendment): ὁ `[ho, masc, nom.sg]`,
  τὴν `[ho, fem, acc.sg]`, τὸ `[ho, neut, dir.sg]` (a neuter is one form as subject, object or address: `dir.sg`,
  Acc,Nom,Voc). A new sentence's tokens need them; ἐγώ, σύ, ἡμεῖς, ὑμεῖς choose case and number (their number is
  their own).

## Closed-first track (#57, docs/rules/grc-closed.md)
- `tracks: [closed-first]`: cf01-cf07 (the closed phase, 160 sentences) and cv01-cv10 (`phase: vocabulary`: the main
  track's u01-u10, ids renamed, each node introducing only what the track has not met). language.yaml `closed` names
  the closed classes (106 lexemes); docs/rules/grc-closed.md lists each with CGCG's section and page.
- Written by the generator in the library (`nabu/notes/grc/closed-first`: gen.py, one spec a unit; cv.py for the cv
  units); the specs are the source: edit a spec, rerun gen.py over every cf spec in order, then cv.py (also after any
  change to a main-track unit; it leaves main's gates out and keeps each cv unit's own), then `nabu variants ../courses/grc --write`, then build. gen.py writes the sentence's
  accent sandhi (graves, enclitics, ἔστι, movable ν, οὐκ/οὐχ/ἐξ) and pins readings from the forms' lengths.
- Authored lines take the sandhi `writing.beside` gives (#310): a two-syllable enclitic is cited accented (ἐσμέν, ἐστέ)
  and written by the word before it (σοφοί ἐσμεν, φίλοι ἐσμέν; CGCG 24.38). test_gate_builder.py pins cf01's and cf02's.

## Second words (#225)
- Class-chosen cells the lessons wrote on one word got a second member (the owner, 2026-12-19): βασιλεύς beside
  Πειραιεύς, πῦρ beside ἄστυ, χρυσοῦς beside διπλοῦς, ἀληθής beside οἰκογενής, ἄδικος beside βάρβαρος, δέχομαι
  (a -σ- aorist middle) beside διαιτάομαι, in u10's nodes the-king, golden, i-received; u10.more-forms writes the other
  cells on words already taught. Written by teach.py from a builder spec (library: nabu/notes/grc/gates). What is left
  short is cells no merge the course makes reaches (a neuter's nominative, accusative and vocative are dir.sg/dir.pl)
  or that no word of its part of speech is written in (#225 lists them).

## Gates (#61)
- Pools: main 933, closed-first 931 (`llm:claude@grc-gates-v1`), from the generator and specs in the library
  (`nabu/notes/grc/gates`: gen.py over `nabu gates` measure's targets, closed.py for the closed lexemes; its note gives
  the order). An atom no lesson or story of a track writes is no gate target (#359); `gate.missing`
  lists the written ones the pools do not cover yet (none since #634). A new main unit line can collide with a gate
  (`gate.seen` crosses tracks): rewrite the gate.
- What gates alone ask (#634, `llm:claude@grc-gates-v5`): never write these in a lesson of either track. ἄλσος but in the
  singular ἄλσος; τράπεζα but in the dative and genitive; δῶρον in the singular; τιμῶ with an ο-sound ending or in the
  aorist; καταμένω but in the present; τεῖχος and ἄστυ as τεῖχος, ἄστυ; the singular of πολίτης; ἄδικος in the nominative
  singular; ὦ Ἱππόκρατες; μητέρα; ἑλληνιῶ; the dative of ἀνδρωνῖτις; ὀνόματα; γείτων but in the nominative singular;
  a present participle of λέγω (main), of βαδίζω or ἀκούω (closed-first). u10 and cv10 were edited as YAML: cv.py's
  specs no longer give them.
- `nabu gates build` writes the same sandhi as data (#226): the polytonic profile's `writing.beside` says which of its
  `spell` statement's `beside` variations a word takes beside its neighbours (grave, enclitic, accented, esti, ouk,
  oukh, ek, elision, nu; REVIEW), reading the lexicon's `enclitic` (τις, γε; ἐγώ's and σύ's με μοι μου, σε σοι σου; εἰμί's
  present but εἶ, whose graved free forms a sentence writes). A new word's Attic reading is spelled by the attic
  scheme's own `spell` (its lengths kept), with the same variations. It elides where `elision` says (ἀλλ’, δ’, the prepositions that elide, before a vowel; #339),
  its reverse set taking the full form too (`optional`); an unaccented proclitic takes an acute before an enclitic
  (οὔκ εἰμι, CGCG 24.39, #355). The existential ἔστι (there is, ἔστι μοι, it is possible) is a
  token's `context: existential` (a spec word's `~existential`), which `writing.beside` writes ἔστι wherever it stands
  (CGCG 24.34 n. 1, 26.10; #339): annotate every such token, gen.py's cf03 line included when it is rerun. The movable ν is written as CGCG 1.39 has it
  and accepted both ways before a consonant (#339): a reverse line writes such a word `εἰσι[ν]`, and the builder's
  `nu` entry is `optional`. A line the course elides (ἦ δ’ ὅς) takes the full form in its reverse set too. τις is
  cited with the notation's grave (τῐ̀ς, stem τῐ̀ν) like εἰμί's forms; prosody's `grave` moves it to the new ending
  (τινὸς, spelled τινος, or τινός where the word before calls for it; #339). A lemma whose form lacks a
  length gets a reading without it: fix the form, not the reading. A length a circumflex hides in the lemma but an
  acute shows elsewhere is marked beside it (Κῡ͂ρος, Κῡ́ρου; -ῑ͂τῐς; νύξ's stem νῠ́κτ: #337).

## Merging
- grc merges (2026-11-29, packages/katantra/languages/grc/notes/rules.md): its 35 realisation rules are affixes' allomorphs, written from them in
  the rules' order; the rules left only take a lemma's cited ending off (`strip`). An allomorph's `base` reads its
  token's base lexeme's own form, the lemma (`ends`, `endsIn`), with blocking off too (it is no class): the middle
  endings after a verb cited in -ομαι, a declension by -ος, -η/-ᾱ, -ᾰ, -ης, -ον. A verb takes `pres`, `impf`, `aor`,
  `aor.sub` (-σ-, or nothing by class), `fut` or `perf`, then `1sg` … `3pl`; or `imp.2sg`/`imp.2pl`, `inf`, `ptcp`;
  `mid` for Voice=Mid. A nominal takes a case and number (`nom.sg` … `dat.pl`; a neuter's `dir.sg`, `dir.pl`), an
  agreeing word (and παῖς) a gender zero first (`masc`, `fem`, `neut`), a comparable adjective `cmp`; the second
  declension is a word's with a gender of its own, before the adjective's (else ὁδός declines as ὁδή). The personal
  pronouns ἐγώ, σύ, ἡμεῖς, ὑμεῖς merge their case (`nom`, `dat`, `acc`: case alone), their number their own (the owner,
  2026-12-08; REVIEW). A new grc token lists its lexemes, never `feats` on its base.
- Phrases (#59, packages/katantra/languages/grc/notes/phrases.md, written by Katantra's `npm run notes grc`): a subject marks its verb's
  person and number; the article, possessives and adjectives agree; a preposition stores the case it governs (class
  `preposition`, which keeps the stem rules off it); an owner is genitive. ἐγώ, σύ, ἡμεῖς, ὑμεῖς store their person and
  may be left out, never before a `postpositive` (μέν, δέ, οὖν, γε, δή). Noun subjects are not found by `nabu heads`
  (nom.sg brings Number): state a head where a sentence needs one. REVIEW.
- Second words (#573, `llm:claude@grc-second-words-v3`, gates `llm:claude@grc-gates-v9`): ν before -σι(ν) is taught on
  Ἕλλησι and ἀλεκτρυόσι, γενοῦ stands for the aorist middle's command. No lesson line may write γείτων outside the
  nominative (the gates' word for `grc-third-stem|short` too) nor ἀφικοῦ.
