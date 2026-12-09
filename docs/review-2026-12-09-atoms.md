# What is taught: every course's atoms and their hosts (ADR 0172, step 1)

The measurement ADR 0172's order of work starts with (§8, step 1: report only). Nothing in a course, a bundle or
a learner's state changed. Written on 2026-12-09 by `cd pipeline && uv run nabu atoms ../courses/<id> --json f`
(pipeline/src/nabu/atoms.py), then tabulated; a snapshot, never regenerated in place.

## What was counted

- **Atoms** (§1, named by derivation, never stored). An allomorph of a lexeme that has several to choose among
  (core `allomorphAtom`: `lexeme:dat|after.endsIn=k`, `else` for the one used where no condition holds); a branch
  of a realisation or rewrite rule (`rule:uz-voicing|k`); a `spell` rule where another rule of the statement would
  take the same text (`spell:uz-Cyrl/standard|find=[eE];at=start:e`, е against э); and, where a scheme states its
  relation to an orthography (schluessel over chg-Arab, tiberian over hbo-Hebr), each thing a letter says where it
  says several (`reading:schluessel|ب=p~free`; `~free` where the statement relates them freely). Core names every
  one and says which a token took (`realise-token`'s `allomorphs` and `steps`, `spell`'s `atoms`, `reading-spells`'
  sites); the pipeline only counts.
- **Hosts, per track** (main, then each other track). *Written*: the lesson sentences' words taking the atom, by
  base lexeme. *In stories*: the same in story lines, apart (a story is read, not asked). *Askable*: the lexemes
  the track introduces whose paradigm, over the bundle's cells, takes the atom in a cell whose merged lexemes the
  track also introduces (for spell atoms, those lexemes' forms spelled; readings are pinned per word, so none).
- **Status, per track** (§1a: two words a track): *ok* (written on two words or more); *sentences* (two words or
  more could host it, fewer than two are written: sentences are missing); *one-word* (one word of the track could
  host it at all: a word is missing); *no-word* (none: words are missing); *story-only*; *–* not the track's (its
  lexeme is not introduced there, or nothing on the track could take it).
- **Repeated alternations**: bound lexemes whose allomorphs are chosen by the same conditions, on three or more.

## What it found

1. **uz is the one course with every allomorph on two words of each track** (the edits of earlier today). Its
   rewrites are not: voicing (yurak → yuragi, k; q → gʻ) is written on no main-track lesson word and on one
   closed-first word, though two or three words of each track could take it; vowel drop on no closed-first word.
2. **chg, the pilot**: 50 allomorph atoms; on the main track 28 ok, 11 need sentences, 7 have one possible word, 1
   has none (p3pl after pp2, -ŋizlar on a past verb: no cell of the course); the closed-first track 21 ok, 19 need
   sentences. Most of its gaps are sentences, not words: the forms are askable on 10 to 190 words each (the aorist
   participle's three allomorphs are written on one word between them). Rewrites: 3 ok, 3 need sentences, 2 one
   word (the fleeting y of su: one word has it). Spelling: 45 atoms, 37 ok. Reading (Schluessel over the Arabic):
   71 atoms, of which 59 are free relations, mostly a scribe's twin letter written once (jabbar, behadd) or a
   Persian letter written plain (پ for b, ف for ṗ). By §5 those are the lexeme's, not a rule's: the fixed ones
   are what reading asks (ا for a, ā, ä, e, i, u; ب for b and p; غ for ǧ and g), and of those only `ل=d`
   (ad-din: the article assimilated, one word) and `غ=q` (a story's) fall short.
3. **The class tables dominate the counts.** sk has 527 allomorph atoms, grc 412, hbo 150, es 140, mr 99: an
   ending per inflection class (or per lemma ending: es's -ar/-er/-ir, grc's -ος/-ομαι) per cell. Most of their
   *no-word* atoms are a class no word the track introduces belongs to, or a cell the course never makes. sk's
   allomorphs read as chosen by sound are mostly the stem's shape with its gender: Slovak's declension patterns read
   off the word, a class in effect. Under the ruling on question 3 every one of them needs two words of its class
   on each track. Whether a class-conditioned ending is one atom per class, or the class (the pattern) is the unit
   that needs its two hosts, is not decided by the rulings and changes the work by an order of magnitude.
4. **A base's own allomorphs have one possible host: itself.** apc's nine teens (khamsta3sh before a noun,
   khamsta3shar before a numeral), chg's man and san (män- before n and ǧ), four in hbo, one in fa. No course can
   write such an atom on two words; restated as one alternation (step 2) the teens are nine hosts of one atom.
5. **Repeated alternations** (step 2's candidates): uz one on eleven lexemes (a vowel-initial suffix drops its
   vowel after a vowel: -im/-m, -ing/-ng, -i/-si …); chg one on six (the same, -Im/-m); fa two (the clitics' -ye/-i
   after a vowel or a silent h, on fourteen lexemes; the person endings after a silent h, on five); apc one (the
   teens, nine); sk five and grc three, each a class table stated per ending (the person endings by present class on
   six lexemes; the oblique cases by declension on four).
6. **Rewrites**: across courses and tracks, 208 ok, 115 short of sentences, 130 with one possible word, 2 only in
   stories. The one-word rewrites are mostly rules the course's lexicon gives one word for (bar's 13: an ablaut,
   an umlaut, a sibilant, each on one verb or noun; chg's fleeting y of su): words are what they need.
7. **Spelling atoms** exist only where a script writes one sound several ways by context: uz-Cyrl, chg, apc, fa,
   hbo, mr, grc. sk, es, bar, tok, lzh, yue, mnc and the Latin transcriptions state one rule per text (the
   alphabet's, ADR 0149). Few fall short: 20 track-slots need sentences, 24 have one possible word.
8. **The reading side elsewhere is lexical.** Only two schemes state their relation to the script. hbo's passes
   over the points (`ignores`), so its 79 atoms are read off the consonants alone; in the pointed text the points
   write those vowels, and they say nothing of what the course teaches until the relation is stated over the
   points too. yue and lzh read a character by its lexeme (§5: a character's own reading is the lexeme's): yue has
   14 characters read two ways (行 haang4/hong4, 上 soeng5/soeng6) and 21 Jyutping syllables written by two or
   more characters (九/狗 gau2); lzh 9 to 10 per tradition (見 jiàn/xiàn). The tones a reading card trades are
   the scheme's `loses` sets, not atoms of a statement; measuring them waits on step 4 (atoms traced in reading
   cards).

## What it suggests (mine, for the owner)

- **Two questions before step 3.** (a) For a class-conditioned ending, is the atom the ending in that class (sk:
  some 500), or the class as a pattern the learner extends to a new member (sk: two dozen classes, and the
  patterns its shapes and genders pick)? The second fits "apply it
  to words never seen in that form" and makes the class the thing with two hosts. (b) A base's own allomorph (the
  teens): restate it as one alternation in step 2, or let it be the lexeme's?
- **chg first, as ruled.** Its gaps are mostly sentences, not words: 33 allomorph and rewrite atoms short of two lesson
  words on one track or both, most askable on words the course already has (man and san's own forms, the copula's
  -lAr and -dur after ŋ have one possible word: those need words). Step 3 for chg is a unit's worth of
  sentences per track, drafted by its generator.
- **uz's rewrites** take four sentences on the main track and five on the closed-first.

The tables below list every atom short of *ok* on some track, with its counts and up to three hosts.


| course | kind | atoms | track | ok | sentences | one-word | story-only | no-word | not the track's |
|---|---|---:|---|---:|---:|---:|---:|---:|---:|
| chg | allomorph | 50 | main | 28 | 11 | 7 | 0 | 1 | 3 |
| chg | allomorph | 50 | closed-first | 21 | 19 | 5 | 0 | 2 | 3 |
| chg | rule | 8 | main | 3 | 3 | 2 | 0 | 0 | 0 |
| chg | rule | 8 | closed-first | 4 | 0 | 2 | 0 | 0 | 2 |
| chg | spell | 45 | main | 37 | 5 | 3 | 0 | 0 | 0 |
| chg | spell | 45 | closed-first | 35 | 6 | 1 | 0 | 0 | 3 |
| chg | reading | 71 | main | 52 | 0 | 11 | 8 | 0 | 0 |
| chg | reading | 71 | closed-first | 42 | 0 | 7 | 3 | 0 | 19 |
| uz | allomorph | 34 | main | 26 | 0 | 0 | 0 | 0 | 8 |
| uz | allomorph | 34 | closed-first | 34 | 0 | 0 | 0 | 0 | 0 |
| uz | rule | 3 | main | 1 | 2 | 0 | 0 | 0 | 0 |
| uz | rule | 3 | closed-first | 0 | 3 | 0 | 0 | 0 | 0 |
| uz | spell | 4 | main | 4 | 0 | 0 | 0 | 0 | 0 |
| uz | spell | 4 | closed-first | 4 | 0 | 0 | 0 | 0 | 0 |
| apc | allomorph | 39 | main | 10 | 3 | 13 | 0 | 11 | 2 |
| apc | allomorph | 39 | closed-first | 5 | 4 | 13 | 0 | 15 | 2 |
| apc | rule | 28 | main | 18 | 2 | 5 | 0 | 0 | 3 |
| apc | rule | 28 | closed-first | 12 | 5 | 4 | 0 | 0 | 7 |
| apc | spell | 29 | main | 27 | 1 | 1 | 0 | 0 | 0 |
| apc | spell | 29 | closed-first | 23 | 2 | 2 | 0 | 0 | 2 |
| es | allomorph | 140 | main | 67 | 20 | 6 | 0 | 28 | 19 |
| es | allomorph | 140 | closed-first | 27 | 57 | 8 | 0 | 29 | 19 |
| es | rule | 42 | main | 22 | 9 | 11 | 0 | 0 | 0 |
| es | rule | 42 | closed-first | 10 | 7 | 13 | 0 | 0 | 12 |
| sk | allomorph | 527 | main | 93 | 189 | 90 | 0 | 155 | 0 |
| sk | allomorph | 527 | closed-first | 68 | 153 | 73 | 0 | 233 | 0 |
| sk | rule | 42 | main | 19 | 13 | 10 | 0 | 0 | 0 |
| sk | rule | 42 | closed-first | 10 | 17 | 8 | 0 | 0 | 7 |
| grc | allomorph | 412 | main | 42 | 106 | 56 | 1 | 207 | 0 |
| grc | rule | 44 | main | 12 | 23 | 7 | 0 | 0 | 2 |
| grc | spell | 2 | main | 2 | 0 | 0 | 0 | 0 | 0 |
| hbo | allomorph | 150 | main | 41 | 7 | 51 | 2 | 49 | 0 |
| hbo | allomorph | 150 | closed-first | 18 | 10 | 19 | 2 | 99 | 2 |
| hbo | rule | 73 | main | 44 | 6 | 20 | 2 | 0 | 1 |
| hbo | rule | 73 | closed-first | 17 | 16 | 13 | 0 | 0 | 27 |
| hbo | spell | 19 | main | 18 | 0 | 0 | 0 | 0 | 1 |
| hbo | spell | 19 | closed-first | 12 | 0 | 6 | 0 | 0 | 1 |
| hbo | reading | 79 | main | 71 | 0 | 7 | 0 | 0 | 1 |
| hbo | reading | 79 | closed-first | 52 | 0 | 15 | 0 | 0 | 12 |
| fa | allomorph | 61 | main | 14 | 2 | 5 | 0 | 10 | 30 |
| fa | allomorph | 61 | closed-first | 24 | 4 | 12 | 0 | 3 | 18 |
| fa | rule | 18 | main | 3 | 1 | 7 | 0 | 0 | 7 |
| fa | rule | 18 | closed-first | 9 | 1 | 6 | 0 | 0 | 2 |
| fa | spell | 18 | main | 13 | 2 | 3 | 0 | 0 | 0 |
| fa | spell | 18 | closed-first | 16 | 0 | 2 | 0 | 0 | 0 |
| bar | allomorph | 24 | main | 13 | 7 | 2 | 0 | 2 | 0 |
| bar | rule | 23 | main | 7 | 3 | 13 | 0 | 0 | 0 |
| mnc | allomorph | 23 | main | 9 | 5 | 6 | 0 | 3 | 0 |
| mnc | allomorph | 23 | closed-first | 8 | 6 | 6 | 0 | 3 | 0 |
| mnc | rule | 3 | main | 3 | 0 | 0 | 0 | 0 | 0 |
| mnc | rule | 3 | closed-first | 3 | 0 | 0 | 0 | 0 | 0 |
| mr | allomorph | 99 | main | 50 | 27 | 9 | 0 | 13 | 0 |
| mr | allomorph | 99 | closed-first | 55 | 22 | 9 | 0 | 13 | 0 |
| mr | rule | 13 | main | 5 | 2 | 4 | 0 | 0 | 2 |
| mr | rule | 13 | closed-first | 6 | 2 | 5 | 0 | 0 | 0 |
| mr | spell | 21 | main | 16 | 2 | 3 | 0 | 0 | 0 |
| mr | spell | 21 | closed-first | 16 | 2 | 3 | 0 | 0 | 0 |

## chg after step 3 (2026-12-09)

The tables below are the report as it was. Since then chg's lessons write every allomorph, rule and spell atom on two
words of each track: 62 sentences (25 main, 37 closed-first) (`llm:claude@chg-atoms-v1`, draft, REVIEW), each placed where its words are taught,
and göšt and mulk introduced on the closed-first track (cv08, cv06: it had no noun ending in a rounded vowel and two
consonants for -um). -ŋizlar (pp2 + -lar), which no word had, is written on both tracks; -ŋlar and -ŋizlar sentences
with the same English accept each other. The sentences were made from lines of lexemes through core (realise-token,
spell, token-morphs); the builder and its specs are in the reference library (`nabu/notes/chg/atoms`). After step 2,
7 more on the closed-first track (cv04, cv05), with köŋül and oǧul brought onto it: the fleeting vowel had no word
there, which the first pass missed (its status was `-`, not one-word). What is left:

- **man's and san's own forms** (meniŋ, maŋa; seniŋ, saŋa) and **su's fleeting y**: a base's own alternation, one
  host there can ever be. Question 2.
- **rule:chg-stem**: met only in the free spellings with a half-space (kel·di); a notation step, not a rule a learner
  applies. It should leave the inventory (it is the hyphen of a cited stem).
- **Spellings of one word**: K in Kašǧar, the vowel after a half-space in bē·iḫtiyār, an initial ā (āri), ʾ before i
  (Jibrāʾīl); and the reading ل=d (ud-Dīn): a sun letter's assimilation, one word in the course. Lexical until the
  course has a second such word.
- **Readings marked free** (the scribes' spellings Schluessel reads otherwise): lexical, as the report says.
- **Step 2** (done the same day): the "after a vowel | else" allomorphs of eleven affixes are one rule,
  `rule:chg-linking-vowel` (a linking vowel ĭ, Ŭ dropped after a vowel, Ă as y there, said elsewhere). poss3's -i/-si
  (a letter added) and the command's -iŋ (written after a vowel too) stay the affixes'. One bundle cell changed:
  -Ăli after a vowel, now -yli (oquyli), as the entry's example turmayli; its gloss said -li (REVIEW).

## chg

- Allomorphs chosen by: sound 28, elsewhere 18, grammar 4
- A base's own allomorphs (one possible host, itself): man, san
- Repeated alternation on 6 lexemes (cv-a, poss1p, poss2, poss2s, poss3, pres): `after.endsIn={V}* · else`

### chg allomorphs short of two words (28)

| atom | main | closed-first |
|---|---|---|
| `lexeme:aor.ptcp|after.endsIn={VL}*` | sentences: 0 written, 0 in stories, 20 askable | sentences: 0 written, 0 in stories, 10 askable |
| `lexeme:aor.ptcp|after.endsIn={V}*` | sentences: 0 written, 0 in stories, 16 askable | sentences: 0 written, 0 in stories, 8 askable |
| `lexeme:aor.ptcp|else` | sentences: 1 written, 1 in stories, 23 askable (al) | sentences: 1 written, 0 in stories, 12 askable (kal) |
| `lexeme:aor|after.endsIn={VL}*` | ok: 5 written, 4 in stories, 20 askable (aq.flow, ich, kes) | sentences: 1 written, 0 in stories, 10 askable (ach) |
| `lexeme:aor|after.endsIn={V}*` | ok: 3 written, 2 in stories, 16 askable (de, oqu, ye) | sentences: 0 written, 1 in stories, 8 askable |
| `lexeme:cop.pl|after.with=lexeme:cop.2` | one-word: 1 written, 0 in stories, 0 askable (musulman) | one-word: 1 written, 0 in stories, 0 askable (singil) |
| `lexeme:cop.pl|else` | one-word: 1 written, 1 in stories, 0 askable (ikan) | ok: 3 written, 0 in stories, 0 askable (emas, ini, yakhshi) |
| `lexeme:cv-a|after.endsIn={V}*` | sentences: 1 written, 0 in stories, 16 askable (oqu) | sentences: 1 written, 0 in stories, 8 askable (yu) |
| `lexeme:cv-p|after.endsIn={RV}*{C}*` | sentences: 1 written, 6 in stories, 15 askable (qop) | sentences: 1 written, 1 in stories, 6 askable (qop) |
| `lexeme:cv-p|after.endsIn={V}*` | ok: 4 written, 8 in stories, 16 askable (bagla, de, saqla) | sentences: 1 written, 2 in stories, 8 askable (yu) |
| `lexeme:dur|after.endsIn={NJ}*` | one-word: 1 written, 0 in stories, 0 askable (shahar) | ok: 4 written, 0 in stories, 0 askable (ini, mukhtasar, semiz) |
| `lexeme:imp|after.endsIn={RV}*{C}*` | ok: 2 written, 0 in stories, 15 askable (ettur, oltur) | sentences: 0 written, 0 in stories, 6 askable |
| `lexeme:man|before.startsIn=n` | one-word: 1 written, 1 in stories, 1 askable (man) | one-word: 1 written, 0 in stories, 1 askable (man) |
| `lexeme:man|before.startsIn=Ğ` | one-word: 1 written, 0 in stories, 1 askable (man) | one-word: 1 written, 0 in stories, 1 askable (man) |
| `lexeme:narr|after.endsIn={RV}*{C}*` | ok: 2 written, 3 in stories, 15 askable (bol, tush) | sentences: 0 written, 0 in stories, 6 askable |
| `lexeme:narr|after.endsIn={V}*` | sentences: 1 written, 0 in stories, 59 askable (kal) | sentences: 0 written, 0 in stories, 30 askable |
| `lexeme:narr|else` | ok: 4 written, 3 in stories, 28 askable (bar.go, sal, tap) | sentences: 1 written, 0 in stories, 16 askable (kal) |
| `lexeme:p3pl|after.with=lexeme:p2` | ok: 3 written, 2 in stories, 59 askable (al, bol, yur) | sentences: 1 written, 0 in stories, 30 askable (kul) |
| `lexeme:p3pl|after.with=lexeme:pp2` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:p3pl|after.with=lexeme:pp2s` | sentences: 1 written, 0 in stories, 59 askable (bar.go) | sentences: 1 written, 0 in stories, 30 askable (kul) |
| `lexeme:poss1p|after.endsIn={V}*` | sentences: 1 written, 1 in stories, 43 askable (mudda) | sentences: 0 written, 0 in stories, 17 askable |
| `lexeme:poss1s|after.endsIn={RV}*{C}*` | ok: 4 written, 1 in stories, 24 askable (oghul, oy, oz) | sentences: 1 written, 0 in stories, 9 askable (oz) |
| `lexeme:poss1s|after.endsIn={RV}*{C}*{C}*` | sentences: 0 written, 0 in stories, 3 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:poss1s|else` | ok: 9 written, 3 in stories, 190 askable (at.name, ayaq, itimad) | sentences: 1 written, 0 in stories, 55 askable (koz) |
| `lexeme:poss2s|after.endsIn={V}*` | sentences: 1 written, 0 in stories, 43 askable (ana) | sentences: 0 written, 0 in stories, 17 askable |
| `lexeme:poss2|after.endsIn={V}*` | sentences: 1 written, 0 in stories, 43 askable (ata) | sentences: 1 written, 0 in stories, 17 askable (ini) |
| `lexeme:san|before.startsIn=n` | one-word: 0 written, 0 in stories, 1 askable | one-word: 1 written, 0 in stories, 1 askable (san) |
| `lexeme:san|before.startsIn=Ğ` | one-word: 1 written, 1 in stories, 1 askable (san) | one-word: 1 written, 0 in stories, 1 askable (san) |

### chg rules short of two words (5)

| atom | main | closed-first |
|---|---|---|
| `rule:chg-fleeting-n|n` | sentences: 1 written, 3 in stories, 2 askable (bu) | ok: 2 written, 2 in stories, 2 askable (bu, ul) |
| `rule:chg-fleeting-vowel|stays` | sentences: 1 written, 0 in stories, 2 askable (oghul) | – |
| `rule:chg-fleeting-y|drop` | one-word: 1 written, 0 in stories, 1 askable (su) | one-word: 1 written, 0 in stories, 1 askable (su) |
| `rule:chg-fleeting-y|y` | one-word: 1 written, 1 in stories, 1 askable (su) | one-word: 1 written, 1 in stories, 1 askable (su) |
| `rule:chg-stem` | sentences: 1 written, 0 in stories, 59 askable (kal) | ok: 3 written, 0 in stories, 30 askable (ach, kal, kat) |

### chg spells short of two words (10)

| atom | main | closed-first |
|---|---|---|
| `spell:chg-Arab/standard|find=G;after={BV}{NV}*{VL}\+` | sentences: 1 written, 1 in stories, 11 askable (at.shoot) | sentences: 0 written, 1 in stories, 6 askable |
| `spell:chg-Arab/standard|find=G;after={VL}\+` | sentences: 0 written, 0 in stories, 9 askable | sentences: 1 written, 0 in stories, 4 askable (kat) |
| `spell:chg-Arab/standard|find=K;after=\+{NS}*` | sentences: 1 written, 1 in stories, 15 askable (er) | sentences: 0 written, 0 in stories, 5 askable |
| `spell:chg-Arab/standard|find=[AĀBČDFGǦHḤḪIĪJKLMNOQRSṢŠTṬUŪWYZẒŻÄÖÜEĒǴ]:K` | one-word: 1 written, 0 in stories, 1 askable (kashghar) | – |
| `spell:chg-Arab/standard|find=[eiïīēouöüūō]̦;after=[·]` | one-word: 1 written, 1 in stories, 1 askable (beikhtiyar) | – |
| `spell:chg-Arab/standard|find=ā;at=start` | ok: 3 written, 3 in stories, 3 askable (adam, aftab, awaz) | one-word: 1 written, 0 in stories, 1 askable (ari) |
| `spell:chg-Arab/standard|find=ʾ;before=[iīeē]` | one-word: 1 written, 1 in stories, 1 askable (jibrail) | – |
| `spell:chg-Latn/schluessel|find=G;after={BV}{NV}*{VL}\+` | ok: 2 written, 2 in stories, 71 askable (at.shoot, osh) | sentences: 0 written, 1 in stories, 22 askable |
| `spell:chg-Latn/schluessel|find=G;after={VL}\+` | sentences: 1 written, 0 in stories, 26 askable (haqq) | sentences: 1 written, 0 in stories, 6 askable (kat) |
| `spell:chg-Latn/schluessel|find=K;after=\+{NV}*` | sentences: 1 written, 1 in stories, 15 askable (er) | sentences: 0 written, 0 in stories, 5 askable |

### chg readings short of two words (26)

| atom | main | closed-first |
|---|---|---|
| `reading:schluessel|=b~free` | one-word: 1 written, 0 in stories, 0 askable (jabbar) | – |
| `reading:schluessel|=d~free` | one-word: 1 written, 1 in stories, 0 askable (behadd) | one-word: 1 written, 1 in stories, 0 askable (behadd) |
| `reading:schluessel|=l~free` | ok: 4 written, 4 in stories, 0 askable (allik, mahallat, mulla) | one-word: 1 written, 0 in stories, 0 askable (allik) |
| `reading:schluessel|=n~free` | one-word: 1 written, 1 in stories, 0 askable (jannat) | – |
| `reading:schluessel|=q~free` | ok: 2 written, 2 in stories, 0 askable (haqq, toqquz) | one-word: 1 written, 1 in stories, 0 askable (toqquz) |
| `reading:schluessel|=s~free` | one-word: 1 written, 1 in stories, 0 askable (issiq) | – |
| `reading:schluessel|=y~free` | ok: 2 written, 3 in stories, 0 askable (beikhtiyar, mutahayyir) | story-only: 0 written, 1 in stories, 0 askable |
| `reading:schluessel|=ü~free` | one-word: 1 written, 2 in stories, 0 askable (kunchuluk) | – |
| `reading:schluessel|=č~free` | ok: 2 written, 2 in stories, 0 askable (acciq, nachcha) | one-word: 1 written, 1 in stories, 0 askable (nachcha) |
| `reading:schluessel|=ż~free` | one-word: 1 written, 1 in stories, 0 askable (biz-zarura) | – |
| `reading:schluessel|=ʿ~free` | one-word: 1 written, 0 in stories, 0 askable (mudda) | – |
| `reading:schluessel|=ṣ~free` | one-word: 1 written, 0 in stories, 0 askable (alqissa) | – |
| `reading:schluessel|آ=ā~free` | ok: 3 written, 3 in stories, 0 askable (adam, aftab, awaz) | one-word: 1 written, 0 in stories, 0 askable (ari) |
| `reading:schluessel|ا=u~free` | one-word: 1 written, 1 in stories, 0 askable (uddin) | – |
| `reading:schluessel|ج=č~free` | ok: 4 written, 8 in stories, 0 askable (at.shoot, chiqar, kal) | one-word: 1 written, 3 in stories, 0 askable (kal) |
| `reading:schluessel|غ=q` | story-only: 0 written, 1 in stories, 0 askable | – |
| `reading:schluessel|ف=ṗ~free` | story-only: 0 written, 6 in stories, 0 askable | story-only: 0 written, 2 in stories, 0 askable |
| `reading:schluessel|ل=d` | one-word: 1 written, 1 in stories, 0 askable (uddin) | – |
| `reading:schluessel|ل=l~free` | story-only: 0 written, 1 in stories, 0 askable | – |
| `reading:schluessel|ّ=b~free` | story-only: 0 written, 1 in stories, 0 askable | – |
| `reading:schluessel|ّ=q~free` | story-only: 0 written, 1 in stories, 0 askable | – |
| `reading:schluessel|ّ=ʿ~free` | story-only: 0 written, 1 in stories, 0 askable | – |
| `reading:schluessel|ّ=ṣ~free` | story-only: 0 written, 1 in stories, 0 askable | – |
| `reading:schluessel|پ=b~free` | story-only: 0 written, 3 in stories, 0 askable | story-only: 0 written, 2 in stories, 0 askable |
| `reading:schluessel|ی=y~free` | one-word: 1 written, 0 in stories, 0 askable (keyin) | ok: 3 written, 0 in stories, 0 askable (de, keyin, ye) |
| `reading:schluessel|ی=ē~free` | ok: 2 written, 2 in stories, 0 askable (behadd, beikhtiyar) | one-word: 1 written, 1 in stories, 0 askable (behadd) |

## uz

- Allomorphs chosen by: sound 18, elsewhere 16
- Spell statements naming no atom (one rule per text): uz-Latn/standard
- Repeated alternation on 11 lexemes (cvb-a, cvb-b, imp, opt-1pl, poss-1pl, poss-1sg, poss-2, poss-2sg, poss-3, pres, vn): `after.endsIn={V} · else`

### uz rules short of two words (3)

| atom | main | closed-first |
|---|---|---|
| `rule:uz-voicing|k` | sentences: 0 written, 0 in stories, 2 askable | sentences: 1 written, 0 in stories, 3 askable (eshik) |
| `rule:uz-voicing|q` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 3 askable |
| `rule:uz-vowel-drop` | ok: 2 written, 1 in stories, 3 askable (ogil, singil) | sentences: 0 written, 1 in stories, 2 askable |

## apc

- Allomorphs chosen by: grammar 19, class 7, sound 7, elsewhere 6
- A base's own allomorphs (one possible host, itself): 7da3sh, arba3ta3sh, khamsta3sh, saba3ta3sh, setta3sh, tleta3sh, tmenta3sh, tna3sh, tsa3ta3sh
- Spell statements naming no atom (one rule per text): apc-Arab/standard
- Repeated alternation on 9 lexemes (7da3sh, arba3ta3sh, khamsta3sh, saba3ta3sh, setta3sh, tleta3sh, tmenta3sh, tna3sh, tsa3ta3sh): `before.pos=NOUN · before.pos=NUM`

### apc allomorphs short of two words (32)

| atom | main | closed-first |
|---|---|---|
| `lexeme:7da3sh|before.pos=NOUN` | one-word: 1 written, 0 in stories, 0 askable (7da3sh) | one-word: 1 written, 0 in stories, 0 askable (7da3sh) |
| `lexeme:7da3sh|before.pos=NUM` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:arba3ta3sh|before.pos=NOUN` | one-word: 1 written, 0 in stories, 0 askable (arba3ta3sh) | one-word: 1 written, 0 in stories, 0 askable (arba3ta3sh) |
| `lexeme:arba3ta3sh|before.pos=NUM` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:fs|after.class=invariable` | ok: 4 written, 1 in stories, 6 askable (akbar, awwal, azghar) | sentences: 0 written, 0 in stories, 13 askable |
| `lexeme:fs|after.class=nisba` | ok: 2 written, 2 in stories, 2 askable (amerkene, lebnene) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:fs|after.endsIn=.َا` | ok: 5 written, 0 in stories, 5 askable (a7mar, abyad, akhdar) | sentences: 0 written, 0 in stories, 5 askable |
| `lexeme:khamsta3sh|before.pos=NOUN` | one-word: 1 written, 0 in stories, 0 askable (khamsta3sh) | one-word: 1 written, 0 in stories, 0 askable (khamsta3sh) |
| `lexeme:khamsta3sh|before.pos=NUM` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:la-1sg|after.endsIn=.*+?[اىي]` | ok: 3 written, 0 in stories, 0 askable (2al, de22, jab) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:la-1sg|after.endsIn=.ّ` | one-word: 1 written, 1 in stories, 0 askable (de22) | one-word: 1 written, 0 in stories, 0 askable (de22) |
| `lexeme:la-1sg|after.endsIn=وا۟` | one-word: 1 written, 0 in stories, 0 askable (de22) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:la-1sg|else` | ok: 5 written, 2 in stories, 0 askable (2al, b3at, de22) | one-word: 1 written, 0 in stories, 0 askable (katab) |
| `lexeme:la-2ms|after.endsIn=.*+?[اىي]` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:pl|after.class=colour` | sentences: 0 written, 0 in stories, 5 askable | sentences: 0 written, 0 in stories, 5 askable |
| `lexeme:pl|after.class=invariable` | sentences: 0 written, 0 in stories, 6 askable | sentences: 0 written, 0 in stories, 13 askable |
| `lexeme:pl|after.class=nisba` | sentences: 1 written, 0 in stories, 2 askable (lebnene) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:poss-2fs|after.endsIn=.*+?[اىي]` | one-word: 1 written, 0 in stories, 0 askable (fi.can) | one-word: 1 written, 0 in stories, 0 askable (fi.can) |
| `lexeme:poss-2fs|after.with=lexeme:b` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:poss-2ms|after.endsIn=.*+?[اىي]` | one-word: 1 written, 0 in stories, 0 askable (fi.can) | one-word: 1 written, 1 in stories, 0 askable (fi.can) |
| `lexeme:saba3ta3sh|before.pos=NOUN` | one-word: 1 written, 0 in stories, 0 askable (saba3ta3sh) | one-word: 1 written, 0 in stories, 0 askable (saba3ta3sh) |
| `lexeme:saba3ta3sh|before.pos=NUM` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:setta3sh|before.pos=NOUN` | one-word: 1 written, 0 in stories, 0 askable (setta3sh) | one-word: 1 written, 0 in stories, 0 askable (setta3sh) |
| `lexeme:setta3sh|before.pos=NUM` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:tleta3sh|before.pos=NOUN` | one-word: 1 written, 0 in stories, 0 askable (tleta3sh) | one-word: 1 written, 0 in stories, 0 askable (tleta3sh) |
| `lexeme:tleta3sh|before.pos=NUM` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:tmenta3sh|before.pos=NOUN` | no-word: 0 written, 0 in stories, 0 askable | one-word: 1 written, 0 in stories, 0 askable (tmenta3sh) |
| `lexeme:tmenta3sh|before.pos=NUM` | one-word: 1 written, 0 in stories, 0 askable (tmenta3sh) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:tna3sh|before.pos=NOUN` | one-word: 1 written, 0 in stories, 0 askable (tna3sh) | one-word: 1 written, 0 in stories, 0 askable (tna3sh) |
| `lexeme:tna3sh|before.pos=NUM` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:tsa3ta3sh|before.pos=NOUN` | one-word: 1 written, 0 in stories, 0 askable (tsa3ta3sh) | one-word: 1 written, 0 in stories, 0 askable (tsa3ta3sh) |
| `lexeme:tsa3ta3sh|before.pos=NUM` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |

### apc rules short of two words (12)

| atom | main | closed-first |
|---|---|---|
| `rule:apc-article|wasl` | ok: 2 written, 0 in stories, 0 askable (emte7an, esm) | one-word: 1 written, 0 in stories, 0 askable (emte7an) |
| `rule:apc-defective|ay` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 3 askable |
| `rule:apc-feminine-t|consonant` | ok: 2 written, 1 in stories, 0 askable (jar, salame) | one-word: 1 written, 0 in stories, 0 askable (3elbe) |
| `rule:apc-feminine-t|doubled` | one-word: 1 written, 1 in stories, 0 askable (marra) | – |
| `rule:apc-feminine|a` | ok: 7 written, 6 in stories, 23 askable (2ata3, fata7, m2akhkhar) | sentences: 1 written, 0 in stories, 14 askable (mrid) |
| `rule:apc-geminate` | one-word: 1 written, 1 in stories, 1 askable (kan) | one-word: 1 written, 0 in stories, 1 askable (kan) |
| `rule:apc-geminate|dative` | one-word: 1 written, 1 in stories, 0 askable (2al) | – |
| `rule:apc-helping-vowel|glide` | one-word: 1 written, 1 in stories, 0 askable (3ayle) | one-word: 1 written, 1 in stories, 0 askable (3ayle) |
| `rule:apc-madda` | ok: 2 written, 0 in stories, 2 askable (akal, akhad) | sentences: 0 written, 1 in stories, 2 askable |
| `rule:apc-sukun` | one-word: 1 written, 0 in stories, 0 askable (7add) | ok: 2 written, 1 in stories, 0 askable (de22, shadd) |
| `rule:apc-syncope|adjective` | sentences: 1 written, 1 in stories, 3 askable (m2akhkhar) | sentences: 0 written, 0 in stories, 3 askable |
| `rule:apc-syncope|she` | ok: 3 written, 0 in stories, 17 askable (3ajab, 3azam, tabakh) | sentences: 1 written, 0 in stories, 11 askable (katab) |

### apc spells short of two words (5)

| atom | main | closed-first |
|---|---|---|
| `spell:apc-Arab/standard#vocalized|find=ْ;after=^ا۟ل` | ok: 3 written, 1 in stories, 0 askable (el7amdella, kanoun-awwal, tishrin-awwal) | one-word: 1 written, 0 in stories, 0 askable (el7amdella) |
| `spell:apc-Latn/arabizi|find={C}:ء` | sentences: 0 written, 0 in stories, 2 askable | sentences: 0 written, 0 in stories, 2 askable |
| `spell:apc-Latn/arabizi|find=آ;at=start` | one-word: 1 written, 0 in stories, 1 askable (ab) | – |
| `spell:apc-Latn/arabizi|find=آٜ;at=start` | ok: 2 written, 0 in stories, 2 askable (akal, akhad) | sentences: 0 written, 1 in stories, 2 askable |
| `spell:apc-Latn/arabizi|find=ل۟` | ok: 3 written, 1 in stories, 3 askable (kanoun-tene, ma3-essalame, tishrin-tene) | one-word: 1 written, 0 in stories, 1 askable (ma3-essalame) |

## es

- Allomorphs chosen by: lemma ending 106, class 19, grammar 10, elsewhere 5
- Spell statements naming no atom (one rule per text): es-Latn/standard

### es allomorphs short of two words (95)

| atom | main | closed-first |
|---|---|---|
| `lexeme:1pl|after.class=strong;after.feats.Mood=Ind;after.feats.Tense=Past` | sentences: 1 written, 1 in stories, 10 askable (venir) | sentences: 0 written, 0 in stories, 7 askable |
| `lexeme:1pl|after.class=strong;after.feats.Mood=Sub;after.feats.Tense=Imp` | sentences: 0 written, 0 in stories, 10 askable | sentences: 0 written, 0 in stories, 7 askable |
| `lexeme:1pl|after.feats.Mood=Cnd;base.endsIn=[aeií]r` | ok: 2 written, 0 in stories, 160 askable (abrir, traer) | sentences: 0 written, 0 in stories, 49 askable |
| `lexeme:1pl|after.feats.Mood=Imp;base.ends=ar` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.feats.Mood=Imp;base.endsIn=[eií]r` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.feats.Mood=Ind;after.feats.Tense=Imp;base.ends=ar` | ok: 4 written, 4 in stories, 107 askable (acostarse, bailar, bañarse) | sentences: 0 written, 0 in stories, 28 askable |
| `lexeme:1pl|after.feats.Mood=Ind;after.feats.Tense=Imp;base.endsIn=[eií]r` | sentences: 1 written, 0 in stories, 53 askable (ver) | sentences: 1 written, 0 in stories, 22 askable (comer) |
| `lexeme:1pl|after.feats.Mood=Ind;after.feats.Tense=Past;base.endsIn=[eií]r` | ok: 3 written, 2 in stories, 43 askable (coger, comer, ver) | sentences: 0 written, 0 in stories, 14 askable |
| `lexeme:1pl|after.feats.Mood=Ind;after.feats.Tense=Pres;base.endsIn=[ií]r` | ok: 2 written, 2 in stories, 20 askable (decir, vivir) | sentences: 1 written, 0 in stories, 6 askable (vivir) |
| `lexeme:1pl|after.feats.Mood=Sub;after.feats.Tense=Imp;base.ends=ar` | sentences: 0 written, 1 in stories, 104 askable | sentences: 0 written, 0 in stories, 26 askable |
| `lexeme:1pl|after.feats.Mood=Sub;after.feats.Tense=Imp;base.endsIn=[eií]r` | sentences: 1 written, 0 in stories, 43 askable (abrir) | sentences: 0 written, 0 in stories, 14 askable |
| `lexeme:1pl|after.feats.Mood=Sub;after.feats.Tense=Pres;base.ends=ar` | ok: 3 written, 1 in stories, 107 askable (brindar, estar, levantar) | sentences: 0 written, 0 in stories, 28 askable |
| `lexeme:1pl|after.feats.Mood=Sub;after.feats.Tense=Pres;base.endsIn=[eií]r` | ok: 2 written, 0 in stories, 56 askable (aprender, poder) | sentences: 0 written, 0 in stories, 24 askable |
| `lexeme:1pl|after.pos=VERB` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:1sg|after.class=strong;after.feats.Mood=Ind;after.feats.Tense=Past` | ok: 3 written, 3 in stories, 10 askable (decir, querer, tener) | sentences: 1 written, 0 in stories, 7 askable (hacer) |
| `lexeme:1sg|after.class=strong;after.feats.Mood=Sub;after.feats.Tense=Imp` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.feats.Mood=Cnd;base.endsIn=[aeií]r` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.feats.Mood=Imp;after.feats.Polarity=Neg;base.ends=ar` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.feats.Mood=Imp;after.feats.Polarity=Neg;base.endsIn=[eií]r` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.feats.Mood=Imp;base.endsIn=[aeií]r` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.feats.Mood=Ind;after.feats.Tense=Imp;base.ends=ar` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.feats.Mood=Ind;after.feats.Tense=Imp;base.endsIn=[eií]r` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.feats.Mood=Sub;after.feats.Tense=Imp;base.ends=ar` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.feats.Mood=Sub;after.feats.Tense=Imp;base.endsIn=[eií]r` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.feats.Mood=Sub;after.feats.Tense=Pres;base.ends=ar` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.feats.Mood=Sub;after.feats.Tense=Pres;base.endsIn=[eií]r` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.pos=VERB` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:2sg|after.class=strong;after.feats.Mood=Ind;after.feats.Tense=Past` | ok: 2 written, 3 in stories, 10 askable (decir, hacer) | sentences: 1 written, 0 in stories, 7 askable (hacer) |
| `lexeme:2sg|after.class=strong;after.feats.Mood=Sub;after.feats.Tense=Imp` | sentences: 0 written, 0 in stories, 10 askable | sentences: 1 written, 0 in stories, 7 askable (venir) |
| `lexeme:2sg|after.feats.Mood=Cnd;base.endsIn=[aeií]r` | sentences: 1 written, 2 in stories, 160 askable (hacer) | sentences: 1 written, 0 in stories, 49 askable (poder) |
| `lexeme:2sg|after.feats.Mood=Imp;after.feats.Polarity=Neg;base.ends=ar` | ok: 3 written, 2 in stories, 105 askable (colgar, echar, preocupar) | sentences: 1 written, 0 in stories, 26 askable (hablar) |
| `lexeme:2sg|after.feats.Mood=Imp;after.feats.Polarity=Neg;base.endsIn=[eií]r` | ok: 3 written, 2 in stories, 54 askable (abrir, coger, revolver) | sentences: 0 written, 0 in stories, 22 askable |
| `lexeme:2sg|after.feats.Mood=Imp;base.ends=ar` | ok: 8 written, 7 in stories, 106 askable (ahorrar, cuidarse, echar) | sentences: 1 written, 1 in stories, 27 askable (hablar) |
| `lexeme:2sg|after.feats.Mood=Ind;after.feats.Tense=Fut;base.endsIn=[aeií]r` | ok: 2 written, 0 in stories, 160 askable (comprar, venir) | sentences: 1 written, 0 in stories, 49 askable (ir) |
| `lexeme:2sg|after.feats.Mood=Ind;after.feats.Tense=Imp;base.ends=ar` | sentences: 1 written, 1 in stories, 107 askable (empinar) | sentences: 1 written, 0 in stories, 28 askable (trabajar) |
| `lexeme:2sg|after.feats.Mood=Ind;after.feats.Tense=Imp;base.endsIn=[eií]r` | ok: 2 written, 2 in stories, 53 askable (saber, vivir) | sentences: 0 written, 0 in stories, 22 askable |
| `lexeme:2sg|after.feats.Mood=Ind;after.feats.Tense=Past;base.ends=ar` | ok: 4 written, 3 in stories, 104 askable (comprar, congelarse, hablar) | sentences: 1 written, 0 in stories, 26 askable (pagar) |
| `lexeme:2sg|after.feats.Mood=Ind;after.feats.Tense=Past;base.endsIn=[eií]r` | ok: 2 written, 2 in stories, 43 askable (coger, conocer) | sentences: 1 written, 0 in stories, 14 askable (comer) |
| `lexeme:2sg|after.feats.Mood=Sub;after.feats.Tense=Imp;base.ends=ar` | sentences: 1 written, 0 in stories, 104 askable (ganar) | sentences: 0 written, 0 in stories, 26 askable |
| `lexeme:2sg|after.feats.Mood=Sub;after.feats.Tense=Imp;base.endsIn=[eií]r` | sentences: 0 written, 1 in stories, 43 askable | sentences: 0 written, 0 in stories, 14 askable |
| `lexeme:2sg|after.feats.Mood=Sub;after.feats.Tense=Pres;base.ends=ar` | ok: 13 written, 4 in stories, 106 askable (ahorrar, ayudar, casarse) | sentences: 0 written, 0 in stories, 27 askable |
| `lexeme:2sg|after.feats.Mood=Sub;after.feats.Tense=Pres;base.endsIn=[eií]r` | ok: 11 written, 3 in stories, 56 askable (aprender, comer, cumplir) | sentences: 1 written, 0 in stories, 24 askable (venir) |
| `lexeme:2sg|after.pos=VERB` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:3pl|after.class=strong;after.feats.Mood=Ind;after.feats.Tense=Past` | sentences: 1 written, 2 in stories, 12 askable (hacer) | sentences: 0 written, 0 in stories, 9 askable |
| `lexeme:3pl|after.class=strong;after.feats.Mood=Sub;after.feats.Tense=Imp` | sentences: 0 written, 1 in stories, 10 askable | sentences: 0 written, 0 in stories, 7 askable |
| `lexeme:3pl|after.feats.Mood=Cnd;base.endsIn=[aeií]r` | ok: 3 written, 2 in stories, 160 askable (llamar, poder, venir) | sentences: 0 written, 0 in stories, 49 askable |
| `lexeme:3pl|after.feats.Mood=Imp;base.ends=ar` | sentences: 1 written, 0 in stories, 106 askable (llamar) | sentences: 0 written, 0 in stories, 27 askable |
| `lexeme:3pl|after.feats.Mood=Imp;base.endsIn=[eií]r` | ok: 2 written, 2 in stories, 54 askable (comer, venir) | sentences: 1 written, 1 in stories, 22 askable (comer) |
| `lexeme:3pl|after.feats.Mood=Ind;after.feats.Tense=Fut;base.endsIn=[aeií]r` | ok: 2 written, 0 in stories, 160 askable (asar, bailar) | sentences: 0 written, 0 in stories, 49 askable |
| `lexeme:3pl|after.feats.Mood=Ind;after.feats.Tense=Imp;base.ends=ar` | ok: 5 written, 1 in stories, 107 askable (bañarse, hablar, jugar) | sentences: 1 written, 0 in stories, 28 askable (hablar) |
| `lexeme:3pl|after.feats.Mood=Ind;after.feats.Tense=Imp;base.endsIn=[eií]r` | ok: 4 written, 1 in stories, 53 askable (haber, hacer, tener) | sentences: 0 written, 0 in stories, 22 askable |
| `lexeme:3pl|after.feats.Mood=Ind;after.feats.Tense=Past;base.ends=ar` | ok: 8 written, 3 in stories, 104 askable (arreglar, jugar, llamar) | sentences: 1 written, 0 in stories, 26 askable (estudiar) |
| `lexeme:3pl|after.feats.Mood=Ind;after.feats.Tense=Past;base.endsIn=[eií]r` | ok: 5 written, 1 in stories, 43 askable (comer, reunirse, salir) | sentences: 0 written, 0 in stories, 14 askable |
| `lexeme:3pl|after.feats.Mood=Sub;after.feats.Tense=Imp;base.ends=ar` | ok: 2 written, 0 in stories, 104 askable (cambiar, hablar) | sentences: 0 written, 0 in stories, 26 askable |
| `lexeme:3pl|after.feats.Mood=Sub;after.feats.Tense=Imp;base.endsIn=[eií]r` | sentences: 0 written, 0 in stories, 43 askable | sentences: 0 written, 0 in stories, 14 askable |
| `lexeme:3pl|after.feats.Mood=Sub;after.feats.Tense=Pres;base.ends=ar` | ok: 4 written, 1 in stories, 107 askable (estar, levantar, pasar) | sentences: 0 written, 0 in stories, 28 askable |
| `lexeme:3pl|after.feats.Mood=Sub;after.feats.Tense=Pres;base.endsIn=[eií]r` | ok: 4 written, 1 in stories, 56 askable (comer, ser, tener) | sentences: 0 written, 0 in stories, 24 askable |
| `lexeme:3pl|after.pos=VERB` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:3sg|after.class=strong;after.feats.Mood=Sub;after.feats.Tense=Imp` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.feats.Mood=Cnd;base.endsIn=[aeií]r` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.feats.Mood=Imp;base.ends=ar` | ok: 8 written, 3 in stories, 105 askable (caminar, comprar, descansar) | sentences: 1 written, 1 in stories, 26 askable (tomar) |
| `lexeme:3sg|after.feats.Mood=Imp;base.endsIn=[eií]r` | ok: 4 written, 1 in stories, 54 askable (comer, ir, venir) | sentences: 1 written, 0 in stories, 22 askable (venir) |
| `lexeme:3sg|after.feats.Mood=Ind;after.feats.Tense=Fut;base.endsIn=[aeií]r` | ok: 11 written, 2 in stories, 163 askable (asar, bailar, caminar) | sentences: 1 written, 0 in stories, 52 askable (venir) |
| `lexeme:3sg|after.feats.Mood=Ind;after.feats.Tense=Imp;base.ends=ar` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.feats.Mood=Ind;after.feats.Tense=Imp;base.endsIn=[eií]r` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.feats.Mood=Ind;after.feats.Tense=Past;base.ends=ar` | ok: 20 written, 7 in stories, 104 askable (arreglar, cantar, cobrar) | sentences: 1 written, 0 in stories, 26 askable (llegar) |
| `lexeme:3sg|after.feats.Mood=Ind;after.feats.Tense=Past;base.endsIn=[eií]r` | ok: 17 written, 4 in stories, 43 askable (amanecer, aprender, caerse) | sentences: 1 written, 0 in stories, 14 askable (vivir) |
| `lexeme:3sg|after.feats.Mood=Sub;after.feats.Tense=Imp;base.ends=ar` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.feats.Mood=Sub;after.feats.Tense=Imp;base.endsIn=[eií]r` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.feats.Mood=Sub;after.feats.Tense=Pres;base.ends=ar` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.feats.Mood=Sub;after.feats.Tense=Pres;base.endsIn=[eií]r` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.pos=VERB` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:fem|after.class=article;after.feats.Number=Sing;before.class=stressed-a;before.pos=NOUN` | ok: 2 written, 2 in stories, 0 askable (el, un) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:fem|after.class=comparative` | sentences: 1 written, 0 in stories, 3 askable (peor) | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:fem|after.feats.VerbForm=Part` | ok: 2 written, 0 in stories, 161 askable (agradecer, cosechar) | sentences: 0 written, 0 in stories, 50 askable |
| `lexeme:fem|base.ends=or` | sentences: 1 written, 2 in stories, 1 askable (doctor) | one-word: 1 written, 1 in stories, 0 askable (doctor) |
| `lexeme:ger|base.ends=ar` | ok: 5 written, 3 in stories, 106 askable (bailar, bañarse, hablar) | sentences: 1 written, 0 in stories, 27 askable (hablar) |
| `lexeme:ger|else` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:masc|after.feats.VerbForm=Part` | sentences: 1 written, 0 in stories, 161 askable (hacer) | sentences: 0 written, 0 in stories, 50 askable |
| `lexeme:neut|after.class=short-masculine;base.ends=e` | sentences: 1 written, 1 in stories, 2 askable (ese) | ok: 2 written, 0 in stories, 2 askable (ese, este) |
| `lexeme:neut|else` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:part|after.feats.Gender=Fem,Masc,Neut` | ok: 3 written, 0 in stories, 161 askable (agradecer, cosechar, hacer) | sentences: 0 written, 0 in stories, 50 askable |
| `lexeme:sg.verb|after.class=strong;after.feats.Mood=Ind;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sg.verb|after.feats.Mood=Imp;after.feats.Polarity=Neg;base.ends=ar` | sentences: 0 written, 0 in stories, 105 askable | sentences: 0 written, 0 in stories, 26 askable |
| `lexeme:sg.verb|after.feats.Mood=Imp;after.feats.Polarity=Neg;base.endsIn=[eií]r` | sentences: 1 written, 0 in stories, 54 askable (abrir) | sentences: 0 written, 0 in stories, 22 askable |
| `lexeme:sg.verb|after.feats.Mood=Imp;base.endsIn=[aeií]r` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sg.verb|after.feats.Mood=Ind;after.feats.Tense=Fut;base.endsIn=[aeií]r` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sg.verb|after.feats.Mood=Ind;after.feats.Tense=Imp;base.ends=ar` | ok: 14 written, 6 in stories, 107 askable (bailar, cocinar, contestar) | sentences: 1 written, 1 in stories, 28 askable (esperar) |
| `lexeme:sg.verb|after.feats.Mood=Ind;after.feats.Tense=Imp;base.endsIn=[eií]r` | ok: 13 written, 6 in stories, 53 askable (comer, entender, escribir) | sentences: 1 written, 0 in stories, 22 askable (vivir) |
| `lexeme:sg.verb|after.feats.Mood=Ind;after.feats.Tense=Past;base.endsIn=[aeií]r` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sg.verb|after.feats.Mood=Ind;after.feats.Tense=Pres;base.endsIn=[aeií]r` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sg.verb|after.feats.Mood=Sub;after.feats.Tense=Imp;base.ends=ar` | ok: 3 written, 1 in stories, 104 askable (contar, hablar, jubilarse) | sentences: 0 written, 0 in stories, 26 askable |
| `lexeme:sg.verb|after.feats.Mood=Sub;after.feats.Tense=Imp;base.endsIn=[eií]r` | ok: 2 written, 0 in stories, 43 askable (leer, vivir) | sentences: 0 written, 0 in stories, 14 askable |
| `lexeme:sg.verb|after.feats.Mood=Sub;after.feats.Tense=Pres;base.ends=ar` | ok: 5 written, 0 in stories, 106 askable (comprar, estar, hablar) | sentences: 1 written, 0 in stories, 27 askable (estar) |
| `lexeme:sg.verb|after.pos=VERB` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |

### es rules short of two words (30)

| atom | main | closed-first |
|---|---|---|
| `rule:es-accent|hiatus` | ok: 2 written, 3 in stories, 6 askable (freír, leer) | one-word: 0 written, 0 in stories, 1 askable |
| `rule:es-accent|monosyllable` | sentences: 1 written, 0 in stories, 2 askable (ver) | one-word: 0 written, 0 in stories, 1 askable |
| `rule:es-end-stress|a` | one-word: 1 written, 1 in stories, 1 askable (estar) | one-word: 1 written, 1 in stories, 1 askable (estar) |
| `rule:es-end-stress|e` | one-word: 1 written, 1 in stories, 1 askable (estar) | one-word: 1 written, 0 in stories, 1 askable (estar) |
| `rule:es-future-stem|dr` | ok: 2 written, 1 in stories, 6 askable (tener, venir) | sentences: 1 written, 0 in stories, 5 askable (venir) |
| `rule:es-future-stem|syncope` | sentences: 1 written, 1 in stories, 4 askable (poder) | ok: 2 written, 0 in stories, 4 askable (poder, querer) |
| `rule:es-go|c` | ok: 2 written, 1 in stories, 2 askable (decir, hacer) | one-word: 0 written, 0 in stories, 1 askable |
| `rule:es-go|ig` | sentences: 1 written, 1 in stories, 3 askable (oír) | – |
| `rule:es-merge|ii` | one-word: 0 written, 0 in stories, 1 askable | – |
| `rule:es-merge|j` | sentences: 0 written, 1 in stories, 2 askable | – |
| `rule:es-oy` | one-word: 1 written, 1 in stories, 1 askable (estar) | one-word: 1 written, 1 in stories, 1 askable (estar) |
| `rule:es-participle|ad` | ok: 11 written, 3 in stories, 107 askable (batear, casarse, cosechar) | sentences: 1 written, 0 in stories, 28 askable (estar) |
| `rule:es-plural|accent-gain` | sentences: 0 written, 0 in stories, 2 askable | – |
| `rule:es-plural|accent-loss` | ok: 5 written, 4 in stories, 22 askable (apagón, canción, refrán) | sentences: 1 written, 1 in stories, 6 askable (tostón) |
| `rule:es-plural|ies` | sentences: 0 written, 0 in stories, 2 askable | one-word: 0 written, 0 in stories, 1 askable |
| `rule:es-plural|same` | ok: 3 written, 1 in stories, 8 askable (guardacostas, jueves, lunes) | sentences: 0 written, 0 in stories, 3 askable |
| `rule:es-raising|e-i` | sentences: 1 written, 0 in stories, 7 askable (pedir) | sentences: 0 written, 0 in stories, 2 askable |
| `rule:es-raising|o-u` | ok: 3 written, 1 in stories, 3 askable (dormir, dormirse, morir) | one-word: 0 written, 0 in stories, 1 askable |
| `rule:es-short-imperative|z` | one-word: 1 written, 0 in stories, 1 askable (hacer) | one-word: 0 written, 0 in stories, 1 askable |
| `rule:es-spelling|c-qu` | sentences: 0 written, 1 in stories, 7 askable | one-word: 0 written, 0 in stories, 1 askable |
| `rule:es-spelling|g-gu` | ok: 4 written, 0 in stories, 5 askable (colgar, jugar, llegar) | sentences: 0 written, 0 in stories, 3 askable |
| `rule:es-spelling|g-j` | one-word: 1 written, 1 in stories, 1 askable (coger) | one-word: 1 written, 1 in stories, 1 askable (coger) |
| `rule:es-spelling|gu-g` | one-word: 0 written, 0 in stories, 1 askable | – |
| `rule:es-spelling|z-c` | ok: 3 written, 3 in stories, 8 askable (hacer, raíz, vez) | sentences: 1 written, 0 in stories, 3 askable (hacer) |
| `rule:es-stem-change|hiatus` | one-word: 1 written, 1 in stories, 1 askable (reunirse) | – |
| `rule:es-stem-change|u-ue` | one-word: 1 written, 1 in stories, 1 askable (jugar) | one-word: 1 written, 0 in stories, 1 askable (jugar) |
| `rule:es-stem|future` | sentences: 0 written, 0 in stories, 2 askable | – |
| `rule:es-y|i-y` | ok: 3 written, 1 in stories, 6 askable (caerse, construir, leer) | one-word: 0 written, 0 in stories, 1 askable |
| `rule:es-y|oir` | one-word: 1 written, 1 in stories, 1 askable (oír) | – |
| `rule:es-y|uir` | one-word: 0 written, 0 in stories, 1 askable | – |

## sk

- Allomorphs chosen by: class 255, sound 199, grammar 62, elsewhere 11
- Spell statements naming no atom (one rule per text): sk-Latn/standard
- Repeated alternation on 4 lexemes (dat.sg, gen.sg, ins.sg, loc.sg): `after.class=animal;after.own.Animacy=Anim;after.own.Gender=Masc · after.class=dva · after.class=kost;after.own.Gender=Fem … (31)`
- Repeated alternation on 4 lexemes (dat.pl, gen.pl, ins.pl, loc.pl): `after.class=animal;after.own.Animacy=Anim;after.own.Gender=Masc · after.class=dva · after.class=kost;after.own.Gender=Fem … (23)`
- Repeated alternation on 6 lexemes (1pl, 1sg, 2pl, 2sg, 3pl, 3sg): `after.class=athematic;after.feats.Tense=Pres · after.class=cesat;after.feats.Tense=Pres · after.class=e-present;after.feats.Tense=Pres … (14)`
- Repeated alternation on 4 lexemes (dat, gen, ins, loc): `after.class=co · after.class=kto · else`
- Repeated alternation on 4 lexemes (pst.f, pst.m, pst.n, pst.pl): `after.class=imperative-only · else`

### sk allomorphs short of two words (469)

| atom | main | closed-first |
|---|---|---|
| `lexeme:1pl|after.class=athematic;after.feats.Tense=Pres` | sentences: 1 written, 1 in stories, 3 askable (jesť) | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:1pl|after.class=cesat;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 3 askable | sentences: 1 written, 0 in stories, 2 askable (písať) |
| `lexeme:1pl|after.class=e-present;after.feats.Tense=Pres` | sentences: 1 written, 2 in stories, 10 askable (ísť) | ok: 2 written, 1 in stories, 4 askable (môcť, ísť) |
| `lexeme:1pl|after.class=future;after.feats.Tense=Fut` | one-word: 1 written, 1 in stories, 1 askable (byť) | one-word: 1 written, 1 in stories, 1 askable (byť) |
| `lexeme:1pl|after.class=kricat;after.feats.Tense=Pres` | sentences: 1 written, 1 in stories, 4 askable (spať) | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:1pl|after.class=niest;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 3 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.class=triet;after.feats.Tense=Pres` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.class=vidiet;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:1pl|after.class=zut;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 2 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:1pl|after.ends=+ie+ť;after.feats.Tense=Pres` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:1pl|after.ends=ov+a+ť;after.feats.Tense=Pres` | sentences: 1 written, 0 in stories, 7 askable (maľovať) | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:1pl|after.endsIn={C}n+ú+ť;after.feats.Tense=Pres` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.class=athematic;after.feats.Tense=Pres` | sentences: 1 written, 0 in stories, 3 askable (jesť) | ok: 2 written, 0 in stories, 2 askable (jesť, vedieť) |
| `lexeme:1sg|after.class=cesat;after.feats.Tense=Pres` | ok: 2 written, 0 in stories, 3 askable (napísať, písať) | sentences: 1 written, 0 in stories, 2 askable (písať) |
| `lexeme:1sg|after.class=kricat;after.feats.Tense=Pres` | sentences: 1 written, 0 in stories, 4 askable (spať) | sentences: 1 written, 0 in stories, 3 askable (spať) |
| `lexeme:1sg|after.class=niest;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 3 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.class=triet;after.feats.Tense=Pres` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.class=zut;after.feats.Tense=Pres` | ok: 2 written, 1 in stories, 2 askable (piť, žiť) | one-word: 1 written, 0 in stories, 1 askable (piť) |
| `lexeme:1sg|after.ends=+ie+ť;after.feats.Tense=Pres` | one-word: 1 written, 1 in stories, 1 askable (rozumieť) | one-word: 1 written, 0 in stories, 1 askable (rozumieť) |
| `lexeme:1sg|after.endsIn={C}n+ú+ť;after.feats.Tense=Pres` | one-word: 1 written, 0 in stories, 1 askable (stretnúť) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.class=athematic;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 3 askable | sentences: 1 written, 0 in stories, 2 askable (vedieť) |
| `lexeme:2pl|after.class=cesat;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 3 askable | sentences: 1 written, 0 in stories, 2 askable (písať) |
| `lexeme:2pl|after.class=e-present;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 10 askable | ok: 3 written, 0 in stories, 4 askable (chcieť, môcť, ísť) |
| `lexeme:2pl|after.class=future;after.feats.Tense=Fut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.class=kricat;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 4 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:2pl|after.class=niest;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 3 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.class=triet;after.feats.Tense=Pres` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.class=vidiet;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:2pl|after.class=zut;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 2 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:2pl|after.ends=+a+ť;after.feats.Tense=Pres` | sentences: 1 written, 3 in stories, 20 askable (mať-sa) | ok: 2 written, 2 in stories, 4 askable (dať-si, mať) |
| `lexeme:2pl|after.ends=+i+ť;after.feats.Tense=Pres` | sentences: 0 written, 2 in stories, 17 askable | sentences: 1 written, 0 in stories, 8 askable (hovoriť) |
| `lexeme:2pl|after.ends=+ie+ť;after.feats.Tense=Pres` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:2pl|after.ends=ov+a+ť;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 7 askable | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:2pl|after.endsIn={C}n+ú+ť;after.feats.Tense=Pres` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.class=athematic;after.feats.Tense=Pres` | ok: 2 written, 0 in stories, 3 askable (jesť, vedieť) | sentences: 1 written, 0 in stories, 2 askable (vedieť) |
| `lexeme:2sg|after.class=cesat;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 3 askable | sentences: 1 written, 0 in stories, 2 askable (písať) |
| `lexeme:2sg|after.class=future;after.feats.Tense=Fut` | one-word: 1 written, 1 in stories, 1 askable (byť) | one-word: 1 written, 0 in stories, 1 askable (byť) |
| `lexeme:2sg|after.class=kricat;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 4 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:2sg|after.class=niest;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 3 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.class=triet;after.feats.Tense=Pres` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.class=vidiet;after.feats.Tense=Pres` | sentences: 1 written, 1 in stories, 3 askable (vidieť) | ok: 2 written, 0 in stories, 2 askable (musieť, vidieť) |
| `lexeme:2sg|after.class=zut;after.feats.Tense=Pres` | ok: 2 written, 0 in stories, 2 askable (piť, žiť) | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:2sg|after.ends=+i+ť;after.feats.Tense=Pres` | sentences: 1 written, 1 in stories, 17 askable (hovoriť) | sentences: 1 written, 0 in stories, 8 askable (robiť) |
| `lexeme:2sg|after.ends=+ie+ť;after.feats.Tense=Pres` | one-word: 1 written, 0 in stories, 1 askable (rozumieť) | one-word: 1 written, 1 in stories, 1 askable (rozumieť) |
| `lexeme:2sg|after.ends=ov+a+ť;after.feats.Tense=Pres` | sentences: 1 written, 0 in stories, 7 askable (študovať) | sentences: 1 written, 1 in stories, 4 askable (pracovať) |
| `lexeme:2sg|after.endsIn={C}n+ú+ť;after.feats.Tense=Pres` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.class=athematic;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:3pl|after.class=cesat;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 3 askable | sentences: 1 written, 0 in stories, 2 askable (písať) |
| `lexeme:3pl|after.class=e-present;after.feats.Tense=Pres` | sentences: 1 written, 1 in stories, 10 askable (ísť) | sentences: 1 written, 0 in stories, 4 askable (ísť) |
| `lexeme:3pl|after.class=future;after.feats.Tense=Fut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.class=kricat;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 4 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:3pl|after.class=niest;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 3 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.class=triet;after.feats.Tense=Pres` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.class=vidiet;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 3 askable | ok: 2 written, 0 in stories, 2 askable (musieť, vidieť) |
| `lexeme:3pl|after.class=zut;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 2 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:3pl|after.ends=+a+ť;after.feats.Tense=Pres` | sentences: 1 written, 0 in stories, 20 askable (mať) | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:3pl|after.ends=+i+ť;after.feats.Tense=Pres` | sentences: 1 written, 1 in stories, 17 askable (chutiť) | sentences: 0 written, 0 in stories, 8 askable |
| `lexeme:3pl|after.ends=+ie+ť;after.feats.Tense=Pres` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:3pl|after.ends=ov+a+ť;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 7 askable | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:3pl|after.endsIn={C}n+ú+ť;after.feats.Tense=Pres` | one-word: 0 written, 1 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.class=athematic;after.feats.Tense=Pres` | sentences: 1 written, 0 in stories, 3 askable (vedieť) | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:3sg|after.class=cesat;after.feats.Tense=Pres` | sentences: 0 written, 0 in stories, 3 askable | sentences: 1 written, 0 in stories, 2 askable (písať) |
| `lexeme:3sg|after.class=future;after.feats.Tense=Fut` | one-word: 1 written, 0 in stories, 1 askable (byť) | one-word: 1 written, 1 in stories, 1 askable (byť) |
| `lexeme:3sg|after.class=niest;after.feats.Tense=Pres` | ok: 3 written, 1 in stories, 3 askable (niesť, riecť, viezť) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.class=triet;after.feats.Tense=Pres` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.class=vidiet;after.feats.Tense=Pres` | sentences: 1 written, 0 in stories, 3 askable (sedieť) | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:3sg|after.class=zut;after.feats.Tense=Pres` | sentences: 1 written, 0 in stories, 2 askable (piť) | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:3sg|after.ends=+ie+ť;after.feats.Tense=Pres` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:3sg|after.ends=ov+a+ť;after.feats.Tense=Pres` | ok: 2 written, 2 in stories, 7 askable (opytovať-sa, študovať) | sentences: 1 written, 0 in stories, 4 askable (študovať) |
| `lexeme:3sg|after.endsIn={C}n+ú+ť;after.feats.Tense=Pres` | one-word: 1 written, 0 in stories, 1 askable (stretnúť) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=animal;after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=dva` | one-word: 1 written, 1 in stories, 1 askable (dva) | one-word: 1 written, 1 in stories, 1 askable (dva) |
| `lexeme:acc.pl|after.class=dva;after.feats.Animacy=Anim;after.feats.Gender=Masc` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=dva;after.feats.Gender=Masc` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=kost;after.own.Gender=Fem` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:acc.pl|after.class=passive-ny;after.feats.Animacy=Anim;after.feats.Gender=Masc;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=passive-ny;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=pronominal-hard` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:acc.pl|after.class=pronominal-hard;after.feats.Animacy=Anim;after.feats.Gender=Masc` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=pronominal-soft` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=pronominal-soft;after.feats.Animacy=Anim;after.feats.Gender=Masc` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=ten` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=ten;after.feats.Animacy=Anim;after.feats.Gender=Masc` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=tri` | sentences: 1 written, 1 in stories, 2 askable (tri) | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:acc.pl|after.class=tri;after.feats.Animacy=Anim;after.feats.Gender=Masc` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.ends=+e;after.own.Gender=Neut` | sentences: 1 written, 0 in stories, 2 askable (vajce) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.ends=+ie;after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:acc.pl|after.ends=+á;after.pos=PROPN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.ends=+ý;after.pos=PROPN` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.endsIn=+[aä];after.own.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.endsIn=+[íi]` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.endsIn=+[íi];after.feats.Animacy=Anim;after.feats.Gender=Masc` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.endsIn=+[ýy]` | ok: 2 written, 3 in stories, 37 askable (bryndzový, nový) | sentences: 0 written, 0 in stories, 23 askable |
| `lexeme:acc.pl|after.endsIn=+[ýy];after.feats.Animacy=Anim;after.feats.Gender=Masc` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.endsIn={C};after.own.Gender=Fem` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:acc.pl|after.endsIn={SOFTI}+[ae];after.own.Gender=Fem` | ok: 5 written, 2 in stories, 18 askable (fľaša, korčule, kraslica) | sentences: 0 written, 0 in stories, 10 askable |
| `lexeme:acc.pl|after.endsIn={SOFT};after.own.Animacy=Inan;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 6 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:acc.pl|after.feats.Animacy=Anim;after.feats.Degree=Cmp,Sup;after.feats.Gender=Masc;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.feats.Degree=Cmp,Sup;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 22 askable | sentences: 0 written, 0 in stories, 8 askable |
| `lexeme:acc.pl|after.own.Animacy=Inan;after.own.Gender=Masc` | ok: 2 written, 1 in stories, 53 askable (kvet, zemiak) | sentences: 1 written, 0 in stories, 21 askable (zemiak) |
| `lexeme:acc.pl|after.own.Gender=Neut` | ok: 3 written, 2 in stories, 19 askable (auto, euro, jablko) | sentences: 1 written, 2 in stories, 16 askable (euro) |
| `lexeme:acc.sg|after.class=animal;after.own.Animacy=Anim;after.own.Gender=Masc` | ok: 2 written, 2 in stories, 2 askable (kapor, rak) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.class=dva` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.class=kost;after.own.Gender=Fem` | one-word: 1 written, 0 in stories, 1 askable (jar) | one-word: 1 written, 0 in stories, 1 askable (jar) |
| `lexeme:acc.sg|after.class=passive-ny;after.feats.Animacy=Anim;after.feats.Gender=Masc;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.class=passive-ny;after.feats.Gender=Fem;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.class=passive-ny;after.feats.Gender=Masc;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.class=passive-ny;after.feats.Gender=Neut;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.class=plural-only` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.class=pronominal-hard;after.feats.Animacy=Anim;after.feats.Gender=Masc` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:acc.sg|after.class=pronominal-hard;after.feats.Gender=Fem` | sentences: 0 written, 0 in stories, 2 askable | sentences: 1 written, 0 in stories, 2 askable (jeden) |
| `lexeme:acc.sg|after.class=pronominal-hard;after.feats.Gender=Masc` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:acc.sg|after.class=pronominal-hard;after.feats.Gender=Neut` | sentences: 1 written, 0 in stories, 2 askable (jeden) | sentences: 1 written, 0 in stories, 2 askable (jeden) |
| `lexeme:acc.sg|after.class=pronominal-soft;after.feats.Animacy=Anim;after.feats.Gender=Masc` | sentences: 0 written, 0 in stories, 4 askable | sentences: 1 written, 0 in stories, 4 askable (môj) |
| `lexeme:acc.sg|after.class=pronominal-soft;after.feats.Gender=Fem` | sentences: 0 written, 0 in stories, 4 askable | ok: 2 written, 0 in stories, 4 askable (môj, tvoj) |
| `lexeme:acc.sg|after.class=pronominal-soft;after.feats.Gender=Masc` | sentences: 1 written, 1 in stories, 4 askable (náš) | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:acc.sg|after.class=pronominal-soft;after.feats.Gender=Neut` | sentences: 0 written, 0 in stories, 4 askable | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:acc.sg|after.class=ten;after.feats.Animacy=Anim;after.feats.Gender=Masc` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:acc.sg|after.class=ten;after.feats.Gender=Fem` | one-word: 1 written, 0 in stories, 1 askable (ten) | one-word: 1 written, 0 in stories, 1 askable (ten) |
| `lexeme:acc.sg|after.class=ten;after.feats.Gender=Masc` | one-word: 1 written, 0 in stories, 1 askable (ten) | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:acc.sg|after.class=ten;after.feats.Gender=Neut` | one-word: 1 written, 0 in stories, 1 askable (ten) | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:acc.sg|after.class=tri` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.ends=+e;after.own.Gender=Neut` | sentences: 1 written, 1 in stories, 2 askable (more) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.ends=+ie;after.own.Gender=Neut` | sentences: 1 written, 0 in stories, 3 askable (námestie) | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:acc.sg|after.ends=+á;after.pos=PROPN` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.ends=+ý;after.pos=PROPN` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.endsIn=+[aä];after.own.Gender=Neut` | one-word: 1 written, 0 in stories, 1 askable (dieťa) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.endsIn=+[íi];after.feats.Animacy=Anim;after.feats.Gender=Masc` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:acc.sg|after.endsIn=+[íi];after.feats.Gender=Fem` | sentences: 0 written, 0 in stories, 3 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:acc.sg|after.endsIn=+[íi];after.feats.Gender=Masc` | sentences: 1 written, 0 in stories, 3 askable (budúci) | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:acc.sg|after.endsIn=+[íi];after.feats.Gender=Neut` | sentences: 0 written, 0 in stories, 3 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:acc.sg|after.endsIn=+[ýy];after.feats.Animacy=Anim;after.feats.Gender=Masc` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:acc.sg|after.endsIn=+[ýy];after.feats.Gender=Neut` | ok: 2 written, 0 in stories, 40 askable (sladký, zelený) | sentences: 1 written, 0 in stories, 27 askable (modrý) |
| `lexeme:acc.sg|after.endsIn={C};after.own.Gender=Fem` | ok: 2 written, 0 in stories, 3 askable (jeseň, posteľ) | sentences: 1 written, 0 in stories, 3 askable (jeseň) |
| `lexeme:acc.sg|after.endsIn={SOFT};after.own.Animacy=Inan;after.own.Gender=Masc` | ok: 4 written, 0 in stories, 7 askable (deň, hokej, týždeň) | sentences: 1 written, 0 in stories, 4 askable (čaj) |
| `lexeme:acc.sg|after.feats.Animacy=Anim;after.feats.Degree=Cmp,Sup;after.feats.Gender=Masc;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.feats.Degree=Cmp,Sup;after.feats.Gender=Fem;after.pos=ADJ` | sentences: 0 written, 1 in stories, 27 askable | sentences: 0 written, 0 in stories, 22 askable |
| `lexeme:acc.sg|after.feats.Degree=Cmp,Sup;after.feats.Gender=Masc;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.feats.Degree=Cmp,Sup;after.feats.Gender=Neut;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.own.Animacy=Anim;after.own.Gender=Masc` | ok: 3 written, 0 in stories, 23 askable (brat, otec, samko) | sentences: 1 written, 0 in stories, 8 askable (brat) |
| `lexeme:acc|after.class=kto` | sentences: 1 written, 0 in stories, 2 askable (nikto) | sentences: 1 written, 0 in stories, 2 askable (kto) |
| `lexeme:cmp|after.class=no-degree` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:cmp|after.pos=ADV` | ok: 2 written, 1 in stories, 41 askable (dobre, teplo) | sentences: 0 written, 0 in stories, 41 askable |
| `lexeme:dat.pl|after.class=animal;after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.class=dva` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.class=kost;after.own.Gender=Fem` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:dat.pl|after.class=passive-ny;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.class=pronominal-hard` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.class=pronominal-soft` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.class=ten` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.class=tri` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.ends=+e;after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.ends=+ie;after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:dat.pl|after.ends=+á;after.pos=PROPN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.ends=+ý;after.pos=PROPN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.endsIn=+[ay];after.own.Gender=Fem` | sentences: 0 written, 0 in stories, 51 askable | sentences: 0 written, 0 in stories, 33 askable |
| `lexeme:dat.pl|after.endsIn=+[aä];after.own.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.endsIn=+[íi]` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.endsIn=+[ýy]` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.endsIn={C};after.own.Gender=Fem` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:dat.pl|after.endsIn={SOFTI}+[ae];after.own.Gender=Fem` | sentences: 0 written, 0 in stories, 16 askable | sentences: 0 written, 0 in stories, 10 askable |
| `lexeme:dat.pl|after.endsIn={SOFT};after.own.Animacy=Inan;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 7 askable | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:dat.pl|after.feats.Degree=Cmp,Sup;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 16 askable | sentences: 1 written, 0 in stories, 5 askable (brat) |
| `lexeme:dat.pl|after.own.Animacy=Inan;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 50 askable | sentences: 0 written, 0 in stories, 21 askable |
| `lexeme:dat.pl|after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 15 askable | sentences: 0 written, 0 in stories, 15 askable |
| `lexeme:dat.sg|after.class=animal;after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.class=dva` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.class=kost;after.own.Gender=Fem` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:dat.sg|after.class=passive-ny;after.feats.Gender=Fem;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.class=passive-ny;after.feats.Gender=Masc,Neut;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.class=plural-only` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.class=pronominal-hard;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.class=pronominal-hard;after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.class=pronominal-soft;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.class=pronominal-soft;after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.class=ten;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.class=ten;after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.class=tri` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.ends=+e;after.own.Gender=Neut` | sentences: 1 written, 1 in stories, 2 askable (more) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.ends=+ie;after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:dat.sg|after.ends=+á;after.pos=PROPN` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.ends=+ý;after.pos=PROPN` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.endsIn=+[aä];after.own.Gender=Neut` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.endsIn=+[íi];after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.endsIn=+[íi];after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.endsIn=+[ýy];after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.endsIn=+[ýy];after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.endsIn={C};after.own.Gender=Fem` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:dat.sg|after.endsIn={SOFTI}+[ae];after.own.Gender=Fem` | sentences: 0 written, 0 in stories, 16 askable | sentences: 0 written, 0 in stories, 10 askable |
| `lexeme:dat.sg|after.endsIn={SOFT};after.own.Animacy=Inan;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 7 askable | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:dat.sg|after.feats.Degree=Cmp,Sup;after.feats.Gender=Fem;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.feats.Degree=Cmp,Sup;after.feats.Gender=Masc,Neut;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.own.Animacy=Anim;after.own.Gender=Masc` | ok: 2 written, 0 in stories, 22 askable (dedko, samko) | sentences: 1 written, 0 in stories, 8 askable (brat) |
| `lexeme:dat.sg|after.own.Animacy=Inan;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 52 askable | sentences: 0 written, 0 in stories, 21 askable |
| `lexeme:dat.sg|after.own.Gender=Neut` | sentences: 1 written, 0 in stories, 19 askable (slovensko) | sentences: 0 written, 0 in stories, 16 askable |
| `lexeme:dat|after.class=co` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:dat|after.class=kto` | sentences: 0 written, 0 in stories, 2 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:dat|else` | sentences: 0 written, 0 in stories, 5 askable | sentences: 0 written, 0 in stories, 5 askable |
| `lexeme:gen.pl|after.class=animal;after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.class=dva` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.class=kost;after.own.Gender=Fem` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:gen.pl|after.class=passive-ny;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.class=pronominal-hard` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.class=pronominal-soft` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.class=ten` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.class=tri` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.ends=+e;after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.ends=+ie;after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:gen.pl|after.ends=+á;after.pos=PROPN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.ends=+ý;after.pos=PROPN` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.endsIn=+[aä];after.own.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.endsIn=+[íi]` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.endsIn=+[ýy]` | sentences: 0 written, 1 in stories, 37 askable | sentences: 0 written, 0 in stories, 23 askable |
| `lexeme:gen.pl|after.endsIn={C};after.own.Gender=Fem` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:gen.pl|after.endsIn={SOFTI}+[ae];after.own.Gender=Fem` | sentences: 1 written, 0 in stories, 18 askable (košice) | sentences: 0 written, 0 in stories, 10 askable |
| `lexeme:gen.pl|after.endsIn={SOFT};after.own.Animacy=Inan;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 6 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:gen.pl|after.feats.Degree=Cmp,Sup;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 22 askable | sentences: 0 written, 0 in stories, 8 askable |
| `lexeme:gen.pl|after.own.Animacy=Inan;after.own.Gender=Masc` | ok: 4 written, 2 in stories, 52 askable (darček, rok, stromček) | sentences: 1 written, 0 in stories, 21 askable (dom) |
| `lexeme:gen.sg|after.class=animal;after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.class=dva` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.class=kost;after.own.Gender=Fem` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:gen.sg|after.class=passive-ny;after.feats.Gender=Fem;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.class=passive-ny;after.feats.Gender=Masc,Neut;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.class=plural-only` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.class=pronominal-hard;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.class=pronominal-hard;after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.class=pronominal-soft;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.class=pronominal-soft;after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.class=ten;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.class=ten;after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.class=tri` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.ends=+e;after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.ends=+ie;after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:gen.sg|after.ends=+á;after.pos=PROPN` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.ends=+ý;after.pos=PROPN` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.endsIn=+[aä];after.own.Gender=Neut` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.endsIn=+[íi];after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.endsIn=+[íi];after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.endsIn=+[ýy];after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.endsIn=+[ýy];after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.endsIn={C};after.own.Gender=Fem` | sentences: 1 written, 0 in stories, 3 askable (kaviareň) | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:gen.sg|after.endsIn={SOFTI}+[ae];after.own.Gender=Fem` | ok: 3 written, 2 in stories, 16 askable (kačica, práca, tretica) | sentences: 1 written, 1 in stories, 10 askable (práca) |
| `lexeme:gen.sg|after.endsIn={SOFT};after.own.Animacy=Inan;after.own.Gender=Masc` | sentences: 1 written, 0 in stories, 7 askable (čaj) | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:gen.sg|after.feats.Degree=Cmp,Sup;after.feats.Gender=Fem;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.feats.Degree=Cmp,Sup;after.feats.Gender=Masc,Neut;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 23 askable | sentences: 1 written, 0 in stories, 8 askable (brat) |
| `lexeme:gen|after.class=co` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:gen|after.class=kto` | sentences: 0 written, 0 in stories, 2 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:gen|else` | sentences: 0 written, 0 in stories, 5 askable | sentences: 0 written, 0 in stories, 5 askable |
| `lexeme:imp.1pl|after.class=athematic` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:imp.1pl|after.class=cesat` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:imp.1pl|after.class=e-present` | sentences: 0 written, 0 in stories, 9 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:imp.1pl|after.class=kricat` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:imp.1pl|after.class=niest` | sentences: 0 written, 0 in stories, 3 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:imp.1pl|after.class=no-imperative` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:imp.1pl|after.class=triet` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:imp.1pl|after.class=vidiet` | sentences: 0 written, 0 in stories, 2 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:imp.1pl|after.class=zut` | sentences: 0 written, 0 in stories, 2 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:imp.1pl|after.ends=+a+ť` | sentences: 0 written, 0 in stories, 20 askable | sentences: 1 written, 0 in stories, 4 askable (čítať) |
| `lexeme:imp.1pl|after.ends=+i+ť` | sentences: 0 written, 0 in stories, 15 askable | sentences: 0 written, 0 in stories, 7 askable |
| `lexeme:imp.1pl|after.ends=+ie+ť` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:imp.1pl|after.ends=ov+a+ť` | sentences: 0 written, 0 in stories, 7 askable | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:imp.1pl|after.endsIn={C}n+ú+ť` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:imp.2pl|after.class=athematic` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:imp.2pl|after.class=cesat` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:imp.2pl|after.class=e-present` | sentences: 1 written, 0 in stories, 9 askable (ísť) | ok: 2 written, 1 in stories, 3 askable (prejsť, ísť) |
| `lexeme:imp.2pl|after.class=kricat` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:imp.2pl|after.class=niest` | sentences: 0 written, 0 in stories, 3 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:imp.2pl|after.class=no-imperative` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:imp.2pl|after.class=triet` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:imp.2pl|after.class=vidiet` | sentences: 0 written, 0 in stories, 2 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:imp.2pl|after.class=zut` | sentences: 0 written, 0 in stories, 2 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:imp.2pl|after.ends=+a+ť` | sentences: 0 written, 0 in stories, 20 askable | sentences: 1 written, 0 in stories, 4 askable (čítať) |
| `lexeme:imp.2pl|after.ends=+i+ť` | sentences: 1 written, 0 in stories, 15 askable (prepáčiť) | ok: 2 written, 1 in stories, 7 askable (odbočiť, prepáčiť) |
| `lexeme:imp.2pl|after.ends=+ie+ť` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:imp.2pl|after.ends=ov+a+ť` | sentences: 0 written, 0 in stories, 7 askable | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:imp.2pl|after.endsIn={C}n+ú+ť` | sentences: 1 written, 0 in stories, 1 askable (sadnúť-si) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:imp.2sg|after.class=athematic` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:imp.2sg|after.class=cesat` | sentences: 0 written, 0 in stories, 3 askable | sentences: 1 written, 0 in stories, 2 askable (písať) |
| `lexeme:imp.2sg|after.class=e-present` | ok: 3 written, 2 in stories, 9 askable (pomôcť, prejsť, ísť) | sentences: 1 written, 0 in stories, 3 askable (ísť) |
| `lexeme:imp.2sg|after.class=imperative-only` | one-word: 1 written, 1 in stories, 1 askable (poď) | one-word: 1 written, 0 in stories, 1 askable (poď) |
| `lexeme:imp.2sg|after.class=imperative-only;after.feats.Polarity=Neg` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:imp.2sg|after.class=kricat` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:imp.2sg|after.class=niest` | sentences: 0 written, 0 in stories, 3 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:imp.2sg|after.class=no-imperative` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:imp.2sg|after.class=triet` | one-word: 1 written, 0 in stories, 1 askable (pozrieť) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:imp.2sg|after.class=vidiet` | sentences: 0 written, 0 in stories, 2 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:imp.2sg|after.class=zut` | sentences: 0 written, 0 in stories, 2 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:imp.2sg|after.ends=+a+ť` | ok: 2 written, 0 in stories, 20 askable (dať, počkať) | sentences: 1 written, 0 in stories, 4 askable (čítať) |
| `lexeme:imp.2sg|after.ends=+i+ť` | ok: 2 written, 2 in stories, 15 askable (hovoriť, odbočiť) | sentences: 0 written, 0 in stories, 7 askable |
| `lexeme:imp.2sg|after.ends=+ie+ť` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:imp.2sg|after.ends=ov+a+ť` | sentences: 1 written, 0 in stories, 7 askable (maľovať) | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:imp.2sg|after.endsIn={C}n+ú+ť` | sentences: 1 written, 0 in stories, 1 askable (ľahnúť-si) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.pl|after.class=animal;after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.pl|after.class=dva` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.pl|after.class=kost;after.own.Gender=Fem` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:ins.pl|after.class=passive-ny;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.pl|after.class=pronominal-hard` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.pl|after.class=pronominal-soft` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.pl|after.class=ten` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.pl|after.class=tri` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.pl|after.ends=+e;after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.pl|after.ends=+ie;after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:ins.pl|after.ends=+á;after.pos=PROPN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.pl|after.ends=+ý;after.pos=PROPN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.pl|after.endsIn=+[ay];after.own.Gender=Fem` | sentences: 1 written, 0 in stories, 52 askable (predavačka) | sentences: 1 written, 0 in stories, 33 askable (sestra) |
| `lexeme:ins.pl|after.endsIn=+[aä];after.own.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.pl|after.endsIn=+[íi]` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.pl|after.endsIn=+[ýy]` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.pl|after.endsIn={C};after.own.Gender=Fem` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:ins.pl|after.endsIn={SOFTI}+[ae];after.own.Gender=Fem` | sentences: 0 written, 0 in stories, 16 askable | sentences: 0 written, 0 in stories, 10 askable |
| `lexeme:ins.pl|after.endsIn={SOFT};after.own.Animacy=Inan;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 7 askable | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:ins.pl|after.feats.Degree=Cmp,Sup;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.pl|after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 1 written, 0 in stories, 16 askable (kamarát) | sentences: 1 written, 0 in stories, 5 askable (brat) |
| `lexeme:ins.pl|after.own.Animacy=Inan;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 50 askable | sentences: 0 written, 0 in stories, 21 askable |
| `lexeme:ins.pl|after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 15 askable | sentences: 0 written, 0 in stories, 15 askable |
| `lexeme:ins.sg|after.class=animal;after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.class=dva` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.class=kost;after.own.Gender=Fem` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:ins.sg|after.class=passive-ny;after.feats.Gender=Fem;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.class=passive-ny;after.feats.Gender=Masc,Neut;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.class=plural-only` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.class=pronominal-hard;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.class=pronominal-hard;after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.class=pronominal-soft;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.class=pronominal-soft;after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.class=ten;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.class=ten;after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.class=tri` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.ends=+e;after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.ends=+ie;after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:ins.sg|after.ends=+á;after.pos=PROPN` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.ends=+ý;after.pos=PROPN` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.endsIn=+[aä];after.own.Gender=Neut` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.endsIn=+[íi];after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.endsIn=+[íi];after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.endsIn=+[ýy];after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.endsIn=+[ýy];after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.endsIn={C};after.own.Gender=Fem` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:ins.sg|after.endsIn={SOFTI}+[ae];after.own.Gender=Fem` | sentences: 0 written, 0 in stories, 16 askable | sentences: 0 written, 0 in stories, 10 askable |
| `lexeme:ins.sg|after.endsIn={SOFT};after.own.Animacy=Inan;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 7 askable | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:ins.sg|after.feats.Degree=Cmp,Sup;after.feats.Gender=Fem;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.feats.Degree=Cmp,Sup;after.feats.Gender=Masc,Neut;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ins.sg|after.own.Animacy=Anim;after.own.Gender=Masc` | ok: 3 written, 0 in stories, 23 askable (dominik, majster, otec) | sentences: 1 written, 0 in stories, 8 askable (brat) |
| `lexeme:ins.sg|after.own.Gender=Neut` | ok: 2 written, 0 in stories, 19 askable (auto, mlieko) | sentences: 0 written, 0 in stories, 16 askable |
| `lexeme:ins|after.class=co` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:ins|after.class=kto` | sentences: 0 written, 0 in stories, 2 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:ins|else` | sentences: 0 written, 0 in stories, 5 askable | sentences: 0 written, 0 in stories, 5 askable |
| `lexeme:loc.pl|after.class=animal;after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.pl|after.class=dva` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.pl|after.class=kost;after.own.Gender=Fem` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:loc.pl|after.class=passive-ny;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.pl|after.class=pronominal-hard` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.pl|after.class=pronominal-soft` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.pl|after.class=ten` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.pl|after.class=tri` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.pl|after.ends=+e;after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.pl|after.ends=+ie;after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:loc.pl|after.ends=+á;after.pos=PROPN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.pl|after.ends=+ý;after.pos=PROPN` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.pl|after.endsIn=+[aä];after.own.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.pl|after.endsIn=+[íi]` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.pl|after.endsIn=+[ýy]` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.pl|after.endsIn={C};after.own.Gender=Fem` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:loc.pl|after.endsIn={SOFTI}+[ae];after.own.Gender=Fem` | sentences: 1 written, 0 in stories, 18 askable (košice) | sentences: 0 written, 0 in stories, 10 askable |
| `lexeme:loc.pl|after.endsIn={SOFT};after.own.Animacy=Inan;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 7 askable | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:loc.pl|after.feats.Degree=Cmp,Sup;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.pl|after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 22 askable | sentences: 0 written, 0 in stories, 8 askable |
| `lexeme:loc.pl|after.own.Animacy=Inan;after.own.Gender=Masc` | sentences: 1 written, 0 in stories, 53 askable (trh) | sentences: 1 written, 0 in stories, 21 askable (dom) |
| `lexeme:loc.pl|after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 19 askable | sentences: 0 written, 0 in stories, 16 askable |
| `lexeme:loc.sg|after.class=animal;after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.sg|after.class=dva` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.sg|after.class=kost;after.own.Gender=Fem` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:loc.sg|after.class=passive-ny;after.feats.Gender=Fem;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.sg|after.class=passive-ny;after.feats.Gender=Masc,Neut;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.sg|after.class=plural-only` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.sg|after.class=pronominal-hard;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.sg|after.class=pronominal-hard;after.feats.Gender=Masc,Neut` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:loc.sg|after.class=pronominal-soft;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.sg|after.class=pronominal-soft;after.feats.Gender=Masc,Neut` | sentences: 0 written, 0 in stories, 4 askable | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:loc.sg|after.class=ten;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.sg|after.class=ten;after.feats.Gender=Masc,Neut` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:loc.sg|after.class=tri` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.sg|after.ends=+e;after.own.Gender=Neut` | sentences: 0 written, 1 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.sg|after.ends=+ie;after.own.Gender=Neut` | ok: 2 written, 1 in stories, 3 askable (námestie, poschodie) | sentences: 1 written, 0 in stories, 2 askable (námestie) |
| `lexeme:loc.sg|after.ends=+á;after.pos=PROPN` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.sg|after.ends=+ý;after.pos=PROPN` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.sg|after.endsIn=+[aä];after.own.Gender=Neut` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.sg|after.endsIn=+[íi];after.feats.Gender=Fem` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.sg|after.endsIn=+[íi];after.feats.Gender=Masc,Neut` | sentences: 1 written, 1 in stories, 3 askable (tretí) | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:loc.sg|after.endsIn=+[ýy];after.feats.Gender=Fem` | ok: 3 written, 3 in stories, 37 askable (siedmy, ôsmy, šiesty) | sentences: 0 written, 0 in stories, 23 askable |
| `lexeme:loc.sg|after.endsIn=+[ýy];after.feats.Gender=Masc,Neut` | ok: 2 written, 1 in stories, 40 askable (druhý, prvý) | sentences: 0 written, 0 in stories, 27 askable |
| `lexeme:loc.sg|after.endsIn={C};after.own.Gender=Fem` | ok: 2 written, 0 in stories, 3 askable (kaviareň, posteľ) | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:loc.sg|after.endsIn={SOFT};after.own.Animacy=Inan;after.own.Gender=Masc` | sentences: 1 written, 0 in stories, 7 askable (máj) | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:loc.sg|after.feats.Degree=Cmp,Sup;after.feats.Gender=Fem;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.sg|after.feats.Degree=Cmp,Sup;after.feats.Gender=Masc,Neut;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:loc.sg|after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 1 written, 0 in stories, 22 askable (samko) | sentences: 1 written, 0 in stories, 8 askable (brat) |
| `lexeme:loc|after.class=co` | sentences: 0 written, 0 in stories, 3 askable | sentences: 1 written, 0 in stories, 3 askable (čo) |
| `lexeme:loc|after.class=kto` | sentences: 0 written, 0 in stories, 2 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:loc|else` | sentences: 0 written, 0 in stories, 5 askable | sentences: 0 written, 0 in stories, 5 askable |
| `lexeme:nom.pl|after.class=animal;after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.class=dva` | one-word: 1 written, 0 in stories, 1 askable (dva) | one-word: 1 written, 1 in stories, 1 askable (dva) |
| `lexeme:nom.pl|after.class=dva;after.feats.Animacy=Anim;after.feats.Gender=Masc` | one-word: 1 written, 1 in stories, 1 askable (dva) | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.pl|after.class=dva;after.feats.Gender=Masc` | one-word: 1 written, 0 in stories, 1 askable (dva) | one-word: 1 written, 0 in stories, 1 askable (dva) |
| `lexeme:nom.pl|after.class=kost;after.own.Gender=Fem` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.pl|after.class=passive-ny;after.feats.Animacy=Anim;after.feats.Gender=Masc;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.class=passive-ny;after.feats.Voice=Pass` | sentences: 1 written, 0 in stories, 3 askable (zapísať) | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.pl|after.class=pronominal-hard` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.pl|after.class=pronominal-hard;after.feats.Animacy=Anim;after.feats.Gender=Masc` | sentences: 1 written, 0 in stories, 2 askable (všetok) | sentences: 1 written, 0 in stories, 2 askable (všetok) |
| `lexeme:nom.pl|after.class=pronominal-soft` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.class=pronominal-soft;after.feats.Animacy=Anim;after.feats.Gender=Masc` | sentences: 0 written, 0 in stories, 4 askable | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:nom.pl|after.class=short` | one-word: 1 written, 0 in stories, 1 askable (rád) | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.pl|after.class=short;after.feats.Animacy=Anim;after.feats.Gender=Masc` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.pl|after.class=ten` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.class=ten;after.feats.Animacy=Anim;after.feats.Gender=Masc` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.pl|after.class=tri` | ok: 2 written, 0 in stories, 2 askable (tri, štyri) | sentences: 1 written, 0 in stories, 2 askable (tri) |
| `lexeme:nom.pl|after.class=tri;after.feats.Animacy=Anim;after.feats.Gender=Masc` | one-word: 0 written, 1 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.pl|after.ends=+e;after.own.Gender=Neut` | sentences: 1 written, 0 in stories, 2 askable (vajce) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.ends=+ie;after.own.Gender=Neut` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:nom.pl|after.ends=+á;after.pos=PROPN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.ends=+ý;after.pos=PROPN` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.endsIn=+[aä];after.own.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.endsIn=+[íi]` | sentences: 0 written, 0 in stories, 2 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.endsIn=+[íi];after.feats.Animacy=Anim;after.feats.Gender=Masc` | sentences: 0 written, 0 in stories, 3 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.pl|after.endsIn=+[ýy];after.feats.Animacy=Anim;after.feats.Gender=Masc` | sentences: 1 written, 0 in stories, 40 askable (dobrý) | sentences: 0 written, 0 in stories, 27 askable |
| `lexeme:nom.pl|after.endsIn={C};after.own.Gender=Fem` | sentences: 1 written, 1 in stories, 3 askable (kaviareň) | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:nom.pl|after.endsIn={SOFTI}+[ae];after.own.Gender=Fem` | ok: 4 written, 2 in stories, 18 askable (košice, kraslica, ulica) | sentences: 0 written, 0 in stories, 10 askable |
| `lexeme:nom.pl|after.endsIn={SOFT};after.own.Animacy=Inan;after.own.Gender=Masc` | sentences: 0 written, 0 in stories, 6 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:nom.pl|after.feats.Animacy=Anim;after.feats.Degree=Cmp,Sup;after.feats.Gender=Masc;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.feats.Degree=Cmp,Sup;after.pos=ADJ` | sentences: 1 written, 0 in stories, 27 askable (vysoký) | sentences: 0 written, 0 in stories, 22 askable |
| `lexeme:nom.pl|after.own.Animacy=Anim;after.own.Gender=Masc` | ok: 4 written, 0 in stories, 22 askable (kamarát, lekár, učiteľ) | sentences: 0 written, 0 in stories, 8 askable |
| `lexeme:nom.pl|after.own.Gender=Neut` | ok: 2 written, 1 in stories, 19 askable (jablko, mesto) | sentences: 1 written, 2 in stories, 16 askable (jablko) |
| `lexeme:nom.sg|after.class=animal;after.own.Animacy=Anim;after.own.Gender=Masc` | sentences: 1 written, 1 in stories, 2 askable (rak) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.class=dva` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.class=kost;after.own.Gender=Fem` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.sg|after.class=passive-ny;after.feats.Gender=Fem;after.feats.Voice=Pass` | ok: 2 written, 1 in stories, 3 askable (napísať, vydať) | one-word: 1 written, 0 in stories, 1 askable (napísať) |
| `lexeme:nom.sg|after.class=passive-ny;after.feats.Gender=Masc;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.class=passive-ny;after.feats.Gender=Neut;after.feats.Voice=Pass` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.class=plural-only` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.class=pronominal-hard;after.feats.Gender=Fem` | sentences: 1 written, 0 in stories, 2 askable (jeden) | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:nom.sg|after.class=pronominal-hard;after.feats.Gender=Masc` | sentences: 1 written, 0 in stories, 2 askable (jeden) | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:nom.sg|after.class=pronominal-hard;after.feats.Gender=Neut` | one-word: 1 written, 1 in stories, 1 askable (všetok) | one-word: 1 written, 0 in stories, 1 askable (všetok) |
| `lexeme:nom.sg|after.class=pronominal-soft;after.feats.Gender=Neut` | sentences: 1 written, 0 in stories, 4 askable (môj) | ok: 2 written, 0 in stories, 4 askable (náš, tvoj) |
| `lexeme:nom.sg|after.class=short;after.feats.Gender=Fem` | one-word: 1 written, 0 in stories, 1 askable (rád) | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.sg|after.class=short;after.feats.Gender=Masc` | one-word: 1 written, 1 in stories, 1 askable (rád) | one-word: 1 written, 0 in stories, 1 askable (rád) |
| `lexeme:nom.sg|after.class=short;after.feats.Gender=Neut` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.sg|after.class=ten;after.feats.Gender=Fem` | one-word: 1 written, 0 in stories, 1 askable (ten) | one-word: 1 written, 0 in stories, 1 askable (ten) |
| `lexeme:nom.sg|after.class=ten;after.feats.Gender=Masc` | one-word: 1 written, 0 in stories, 1 askable (ten) | one-word: 1 written, 0 in stories, 1 askable (ten) |
| `lexeme:nom.sg|after.class=ten;after.feats.Gender=Neut` | one-word: 1 written, 1 in stories, 1 askable (ten) | one-word: 1 written, 1 in stories, 1 askable (ten) |
| `lexeme:nom.sg|after.class=tri` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.ends=+e;after.own.Gender=Neut` | sentences: 1 written, 1 in stories, 2 askable (vajce) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.ends=+ie;after.own.Gender=Neut` | ok: 2 written, 2 in stories, 3 askable (námestie, počasie) | sentences: 1 written, 1 in stories, 2 askable (počasie) |
| `lexeme:nom.sg|after.ends=+á;after.pos=PROPN` | one-word: 1 written, 1 in stories, 1 askable (tóthová) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.ends=+ý;after.pos=PROPN` | one-word: 1 written, 1 in stories, 1 askable (dobšinský) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.endsIn=+[aä];after.own.Gender=Neut` | one-word: 0 written, 0 in stories, 1 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.endsIn=+[íi];after.feats.Gender=Fem` | sentences: 1 written, 0 in stories, 3 askable (čí) | one-word: 1 written, 0 in stories, 1 askable (čí) |
| `lexeme:nom.sg|after.endsIn=+[íi];after.feats.Gender=Masc` | sentences: 1 written, 0 in stories, 3 askable (čí) | one-word: 1 written, 0 in stories, 1 askable (čí) |
| `lexeme:nom.sg|after.endsIn=+[íi];after.feats.Gender=Neut` | sentences: 0 written, 0 in stories, 3 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.sg|after.pos=NOUN` | one-word: 1 written, 1 in stories, 1 askable (pani) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:pst.f|after.class=imperative-only` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:pst.m|after.class=imperative-only` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:pst.n|after.class=imperative-only` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:pst.n|else` | ok: 3 written, 3 in stories, 76 askable (byť, pršať, vyhrať) | sentences: 1 written, 0 in stories, 32 askable (byť) |
| `lexeme:pst.pl|after.class=imperative-only` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sup|after.class=no-degree` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sup|after.pos=ADV` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |

### sk rules short of two words (32)

| atom | main | closed-first |
|---|---|---|
| `rule:sk-comparative|ejsi` | ok: 2 written, 0 in stories, 13 askable (lacný, teplo) | sentences: 1 written, 0 in stories, 11 askable (lacný) |
| `rule:sk-comparative|k` | one-word: 0 written, 0 in stories, 1 askable | sentences: 0 written, 0 in stories, 2 askable |
| `rule:sk-fleeting` | ok: 7 written, 2 in stories, 14 askable (cukor, december, kapor) | sentences: 0 written, 0 in stories, 8 askable |
| `rule:sk-genitive-plural|ce` | one-word: 0 written, 0 in stories, 1 askable | – |
| `rule:sk-genitive-plural|i` | sentences: 0 written, 0 in stories, 3 askable | one-word: 0 written, 0 in stories, 1 askable |
| `rule:sk-genitive-plural|insert-e` | one-word: 0 written, 0 in stories, 1 askable | – |
| `rule:sk-genitive-plural|insert-ie` | sentences: 1 written, 2 in stories, 23 askable (tatry) | sentences: 1 written, 2 in stories, 16 askable (hruška) |
| `rule:sk-genitive-plural|insert-o` | sentences: 0 written, 0 in stories, 9 askable | sentences: 0 written, 0 in stories, 4 askable |
| `rule:sk-imperative|i` | ok: 4 written, 1 in stories, 5 askable (pozrieť, prejsť, sadnúť-si) | sentences: 1 written, 0 in stories, 2 askable (prejsť) |
| `rule:sk-noun-chlap|ins-pl-ami` | one-word: 0 written, 0 in stories, 1 askable | – |
| `rule:sk-noun-chlap|nom-pl-c` | sentences: 0 written, 0 in stories, 2 askable | one-word: 0 written, 0 in stories, 1 askable |
| `rule:sk-noun-chlap|nom-pl-ia` | sentences: 1 written, 0 in stories, 3 askable (učiteľ) | one-word: 0 written, 0 in stories, 1 askable |
| `rule:sk-noun-chlap|nom-pl-ovia` | sentences: 0 written, 0 in stories, 8 askable | sentences: 0 written, 0 in stories, 4 askable |
| `rule:sk-noun-dub|gen-u` | ok: 4 written, 0 in stories, 28 askable (cukor, poprad, čaj) | sentences: 1 written, 0 in stories, 11 askable (dom) |
| `rule:sk-noun-dub|ins-pl-ami` | sentences: 0 written, 0 in stories, 16 askable | sentences: 0 written, 0 in stories, 8 askable |
| `rule:sk-noun-dub|loc-i` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `rule:sk-noun-dub|loc-u` | ok: 4 written, 0 in stories, 22 askable (juh, slovensko, trh) | sentences: 1 written, 0 in stories, 12 askable (trh) |
| `rule:sk-past|ie-e` | sentences: 1 written, 0 in stories, 7 askable (chcieť) | ok: 2 written, 0 in stories, 5 askable (chcieť, vidieť) |
| `rule:sk-past|iel` | ok: 2 written, 0 in stories, 4 askable (prísť, ísť) | sentences: 0 written, 0 in stories, 2 askable |
| `rule:sk-past|nu` | one-word: 1 written, 1 in stories, 1 askable (stretnúť) | – |
| `rule:sk-past|ol` | ok: 2 written, 0 in stories, 7 askable (jesť, pomôcť) | sentences: 0 written, 0 in stories, 2 askable |
| `rule:sk-present-cesat|alternation` | ok: 2 written, 0 in stories, 3 askable (napísať, písať) | sentences: 1 written, 0 in stories, 2 askable (písať) |
| `rule:sk-present-chytat|soft` | one-word: 1 written, 0 in stories, 0 askable (vracať-sa) | one-word: 1 written, 1 in stories, 0 askable (vracať-sa) |
| `rule:sk-pronominal|co` | sentences: 0 written, 0 in stories, 2 askable | sentences: 1 written, 0 in stories, 2 askable (čo) |
| `rule:sk-pronominal|kto` | sentences: 1 written, 0 in stories, 2 askable (nikto) | sentences: 1 written, 0 in stories, 2 askable (kto) |
| `rule:sk-pronominal|nom-pl-c` | one-word: 1 written, 0 in stories, 1 askable (všetok) | one-word: 1 written, 0 in stories, 1 askable (všetok) |
| `rule:sk-pronominal|short` | sentences: 1 written, 1 in stories, 3 askable (môj) | ok: 2 written, 0 in stories, 3 askable (môj, náš) |
| `rule:sk-pronominal|ten` | one-word: 1 written, 1 in stories, 1 askable (ten) | one-word: 1 written, 1 in stories, 1 askable (ten) |
| `rule:sk-rhythmic|diphthong` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 2 askable |
| `rule:sk-shortening` | ok: 2 written, 1 in stories, 3 askable (rád, stôl) | sentences: 1 written, 0 in stories, 3 askable (stôl) |
| `rule:sk-soft|ia` | sentences: 0 written, 0 in stories, 2 askable | – |
| `rule:sk-soft|j` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |

## grc

- Allomorphs chosen by: class 225, lemma ending 135, grammar 50, elsewhere 2
- Repeated alternation on 6 lexemes (1pl, 1sg, 2pl, 2sg, 3pl, 3sg): `after.class=attic-future-middle;after.feats.Mood=Ind;after.feats.Tense=Fut · after.class=attic-future;after.feats.Mood=Ind;after.feats.Tense=Fut · after.class=future-middle;after.feats.Mood=Ind;after.feats.Tense=Fut … (22)`
- Repeated alternation on 3 lexemes (dat.pl, dat.sg, gen.sg): `after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Fem · after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Masc,Neut · after.class=contracted;after.feats.Gender=Fem … (20)`
- Repeated alternation on 3 lexemes (aor, aor.stem, aor.sub): `after.class=liquid-aorist · after.class=root-aorist · after.class=second-aorist … (5)`

### grc allomorphs short of two words (370)

| atom | main |
|---|---|
| `lexeme:1pl|after.class=attic-future-middle;after.feats.Mood=Ind;after.feats.Tense=Fut` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:1pl|after.class=attic-future;after.feats.Mood=Ind;after.feats.Tense=Fut` | sentences: 1 written, 1 in stories, 3 askable (perimeno) |
| `lexeme:1pl|after.class=future-middle;after.feats.Mood=Ind;after.feats.Tense=Fut` | sentences: 0 written, 0 in stories, 6 askable |
| `lexeme:1pl|after.class=liquid-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.class=liquid-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.class=root-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.class=root-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.class=second-aorist-middle;after.feats.Mood=Ind;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.class=second-aorist-middle;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.class=second-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.class=second-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.feats.Aspect=Imp;after.feats.Tense=Past;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.feats.Aspect=Imp;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.feats.Mood=Ind;after.feats.Tense=Fut;after.pos=VERB` | sentences: 0 written, 0 in stories, 9 askable |
| `lexeme:1pl|after.feats.Mood=Ind;after.feats.Tense=Fut;after.pos=VERB;base.ends=ομαι` | sentences: 0 written, 0 in stories, 5 askable |
| `lexeme:1pl|after.feats.Mood=Ind;after.feats.Tense=Past;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.feats.Mood=Ind;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.feats.Mood=Ind;after.feats.Tense=Pres;after.feats.Voice=Mid;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.feats.Mood=Ind;after.feats.Tense=Pres;after.pos=VERB;base.ends=ομαι` | sentences: 0 written, 0 in stories, 7 askable |
| `lexeme:1pl|after.feats.Mood=Sub;after.feats.Tense=Past;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1pl|after.feats.Mood=Sub;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.class=attic-future-middle;after.feats.Mood=Ind;after.feats.Tense=Fut` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:1sg|after.class=attic-future;after.feats.Mood=Ind;after.feats.Tense=Fut` | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:1sg|after.class=future-middle;after.feats.Mood=Ind;after.feats.Tense=Fut` | sentences: 0 written, 0 in stories, 6 askable |
| `lexeme:1sg|after.class=liquid-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:1sg|after.class=liquid-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.class=root-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | sentences: 1 written, 1 in stories, 4 askable (katabaino) |
| `lexeme:1sg|after.class=root-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.class=second-aorist-middle;after.feats.Mood=Ind;after.feats.Tense=Past` | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:1sg|after.class=second-aorist-middle;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.class=second-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | sentences: 0 written, 0 in stories, 6 askable |
| `lexeme:1sg|after.class=second-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.feats.Aspect=Imp;after.feats.Tense=Past;after.pos=VERB` | sentences: 0 written, 0 in stories, 19 askable |
| `lexeme:1sg|after.feats.Aspect=Imp;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | sentences: 1 written, 1 in stories, 5 askable (diaitaomai) |
| `lexeme:1sg|after.feats.Mood=Ind;after.feats.Tense=Fut;after.pos=VERB` | sentences: 0 written, 0 in stories, 9 askable |
| `lexeme:1sg|after.feats.Mood=Ind;after.feats.Tense=Fut;after.pos=VERB;base.ends=ομαι` | sentences: 0 written, 0 in stories, 5 askable |
| `lexeme:1sg|after.feats.Mood=Ind;after.feats.Tense=Past;after.pos=VERB` | sentences: 0 written, 0 in stories, 12 askable |
| `lexeme:1sg|after.feats.Mood=Ind;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:1sg|after.feats.Mood=Ind;after.feats.Tense=Pres;after.feats.Voice=Mid;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.feats.Mood=Sub;after.feats.Tense=Past;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:1sg|after.feats.Mood=Sub;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.class=attic-future-middle;after.feats.Mood=Ind;after.feats.Tense=Fut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.class=attic-future;after.feats.Mood=Ind;after.feats.Tense=Fut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.class=future-middle;after.feats.Mood=Ind;after.feats.Tense=Fut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.class=liquid-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.class=liquid-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:2pl|after.class=root-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.class=root-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:2pl|after.class=second-aorist-middle;after.feats.Mood=Ind;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.class=second-aorist-middle;after.feats.Mood=Sub;after.feats.Tense=Past` | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:2pl|after.class=second-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.class=second-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | sentences: 0 written, 0 in stories, 6 askable |
| `lexeme:2pl|after.feats.Aspect=Imp;after.feats.Tense=Past;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.feats.Aspect=Imp;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.feats.Mood=Ind;after.feats.Tense=Fut;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.feats.Mood=Ind;after.feats.Tense=Fut;after.pos=VERB;base.ends=ομαι` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.feats.Mood=Ind;after.feats.Tense=Past;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.feats.Mood=Ind;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.feats.Mood=Ind;after.feats.Tense=Pres;after.feats.Voice=Mid;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2pl|after.feats.Mood=Ind;after.feats.Tense=Pres;after.pos=VERB;base.ends=ομαι` | sentences: 0 written, 0 in stories, 7 askable |
| `lexeme:2pl|after.feats.Mood=Sub;after.feats.Tense=Past;after.pos=VERB` | sentences: 1 written, 1 in stories, 12 askable (ameleo) |
| `lexeme:2pl|after.feats.Mood=Sub;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:2sg|after.class=attic-future-middle;after.feats.Mood=Ind;after.feats.Tense=Fut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.class=attic-future;after.feats.Mood=Ind;after.feats.Tense=Fut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.class=future-middle;after.feats.Mood=Ind;after.feats.Tense=Fut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.class=liquid-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.class=liquid-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.class=root-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.class=root-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.class=second-aorist-middle;after.feats.Mood=Ind;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.class=second-aorist-middle;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.class=second-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.class=second-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.feats.Aspect=Imp;after.feats.Tense=Past;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.feats.Aspect=Imp;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.feats.Mood=Ind;after.feats.Tense=Fut;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.feats.Mood=Ind;after.feats.Tense=Fut;after.pos=VERB;base.ends=ομαι` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.feats.Mood=Ind;after.feats.Tense=Past;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.feats.Mood=Ind;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.feats.Mood=Ind;after.feats.Tense=Pres;after.feats.Voice=Mid;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.feats.Mood=Ind;after.feats.Tense=Pres;after.pos=VERB;base.ends=ομαι` | sentences: 1 written, 0 in stories, 7 askable (poreuomai) |
| `lexeme:2sg|after.feats.Mood=Sub;after.feats.Tense=Past;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:2sg|after.feats.Mood=Sub;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.class=attic-future-middle;after.feats.Mood=Ind;after.feats.Tense=Fut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.class=attic-future;after.feats.Mood=Ind;after.feats.Tense=Fut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.class=future-middle;after.feats.Mood=Ind;after.feats.Tense=Fut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.class=liquid-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.class=liquid-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.class=root-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.class=root-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.class=second-aorist-middle;after.feats.Mood=Ind;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.class=second-aorist-middle;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.class=second-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.class=second-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.feats.Aspect=Imp;after.feats.Tense=Past;after.pos=VERB` | sentences: 1 written, 1 in stories, 19 askable (theo) |
| `lexeme:3pl|after.feats.Aspect=Imp;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | sentences: 0 written, 0 in stories, 5 askable |
| `lexeme:3pl|after.feats.Mood=Ind;after.feats.Tense=Fut;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.feats.Mood=Ind;after.feats.Tense=Fut;after.pos=VERB;base.ends=ομαι` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.feats.Mood=Ind;after.feats.Tense=Past;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.feats.Mood=Ind;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.feats.Mood=Ind;after.feats.Tense=Pres;after.feats.Voice=Mid;after.pos=VERB` | sentences: 0 written, 0 in stories, 19 askable |
| `lexeme:3pl|after.feats.Mood=Sub;after.feats.Tense=Past;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3pl|after.feats.Mood=Sub;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.class=attic-future-middle;after.feats.Mood=Ind;after.feats.Tense=Fut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.class=attic-future;after.feats.Mood=Ind;after.feats.Tense=Fut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.class=future-middle;after.feats.Mood=Ind;after.feats.Tense=Fut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.class=liquid-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:3sg|after.class=liquid-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.class=root-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:3sg|after.class=root-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.class=second-aorist-middle;after.feats.Mood=Ind;after.feats.Tense=Past` | sentences: 1 written, 1 in stories, 2 askable (gignomai) |
| `lexeme:3sg|after.class=second-aorist-middle;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.class=second-aorist;after.feats.Mood=Ind;after.feats.Tense=Past` | sentences: 0 written, 0 in stories, 6 askable |
| `lexeme:3sg|after.class=second-aorist;after.feats.Mood=Sub;after.feats.Tense=Past` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.feats.Aspect=Imp;after.feats.Tense=Past;after.pos=VERB` | sentences: 1 written, 1 in stories, 19 askable (thelazo) |
| `lexeme:3sg|after.feats.Aspect=Imp;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | sentences: 0 written, 0 in stories, 5 askable |
| `lexeme:3sg|after.feats.Mood=Ind;after.feats.Tense=Fut;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.feats.Mood=Ind;after.feats.Tense=Fut;after.pos=VERB;base.ends=ομαι` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.feats.Mood=Ind;after.feats.Tense=Past;after.pos=VERB` | sentences: 0 written, 0 in stories, 12 askable |
| `lexeme:3sg|after.feats.Mood=Ind;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:3sg|after.feats.Mood=Ind;after.feats.Tense=Pres;after.feats.Voice=Mid;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.feats.Mood=Sub;after.feats.Tense=Past;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:3sg|after.feats.Mood=Sub;after.feats.Tense=Past;after.pos=VERB;base.ends=ομαι` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Masc` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=contracted;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=contracted;after.feats.Gender=Masc` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=contracted;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=pronominal;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=pronominal;after.feats.Gender=Masc` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=pronominal;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=sigma-name` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=sigma-stem;after.feats.Gender=Fem,Masc` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=sigma-stem;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=third` | sentences: 1 written, 0 in stories, 12 askable (pais) |
| `lexeme:acc.pl|after.class=third-neuter` | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:acc.pl|after.class=two-ending;after.feats.Gender=Fem,Masc` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.class=two-ending;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.feats.Gender=Fem;base.endsIn={OS}*ς` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.feats.Gender=Masc;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.feats.Gender=Masc;base.endsIn={OS}*ς` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.feats.Gender=Neut;base.endsIn={OS}*ς` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.pl|after.own.Gender=Fem,Masc,Neut;base.endsIn={OS}*ς` | sentences: 0 written, 0 in stories, 8 askable |
| `lexeme:acc.pl|base.ends=ᾰ` | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:acc.pl|base.endsIn={FA}*` | sentences: 1 written, 0 in stories, 4 askable (adelphe) |
| `lexeme:acc.pl|base.endsIn={FA}*ς` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:acc.pl|base.endsIn={OS}*ν` | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:acc.sg|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.class=contracted;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.class=contracted;after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.class=delta-stem;base.ends=ῐς` | sentences: 1 written, 2 in stories, 4 askable (gynaikonitis) |
| `lexeme:acc.sg|after.class=pronominal;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.class=sigma-name` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:acc.sg|after.class=sigma-stem;after.feats.Gender=Fem,Masc` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.class=sigma-stem;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.class=third-neuter` | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:acc.sg|after.class=two-ending;after.feats.Gender=Fem,Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|after.feats.Gender=Fem;base.endsIn={OS}*ς` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:acc.sg|after.feats.Gender=Masc,Neut;base.endsIn={OS}*ς` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:acc.sg|after.feats.Gender=Masc;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:acc.sg|base.endsIn={FA}*ς` | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:acc.sg|base.endsIn={OS}*ν` | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:aor.stem|after.class=liquid-aorist` | one-word: 1 written, 1 in stories, 1 askable (perimeno) |
| `lexeme:aor.stem|after.class=root-aorist` | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:aor.stem|after.class=second-aorist` | sentences: 1 written, 1 in stories, 6 askable (proserchomai) |
| `lexeme:aor.stem|after.class=second-aorist-middle` | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:aor.stem|after.pos=VERB` | sentences: 0 written, 0 in stories, 14 askable |
| `lexeme:aor.sub|after.class=liquid-aorist` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:aor.sub|after.class=root-aorist` | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:aor.sub|after.class=second-aorist` | sentences: 0 written, 0 in stories, 6 askable |
| `lexeme:aor.sub|after.class=second-aorist-middle` | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:aor.sub|after.pos=VERB` | sentences: 1 written, 1 in stories, 13 askable (ameleo) |
| `lexeme:aor|after.class=liquid-aorist` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:aor|after.class=root-aorist` | sentences: 1 written, 1 in stories, 4 askable (katabaino) |
| `lexeme:aor|after.class=second-aorist` | sentences: 0 written, 0 in stories, 6 askable |
| `lexeme:aor|after.class=second-aorist-middle` | sentences: 1 written, 1 in stories, 2 askable (gignomai) |
| `lexeme:aor|after.pos=VERB` | sentences: 0 written, 0 in stories, 13 askable |
| `lexeme:cmp|after.class=comparable` | sentences: 1 written, 1 in stories, 3 askable (sophos) |
| `lexeme:cmp|else` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.class=contracted;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.class=contracted;after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.class=pronominal;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.class=pronominal;after.feats.Gender=Masc,Neut` | one-word: 1 written, 1 in stories, 1 askable (ho) |
| `lexeme:dat.pl|after.class=sigma-name` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.class=sigma-stem;after.feats.Gender=Fem,Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.class=third` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.class=third-neuter` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.class=two-ending;after.feats.Gender=Fem,Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.feats.Gender=Fem;base.endsIn={OS}*ς` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.feats.Gender=Masc,Neut;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|after.feats.Gender=Masc,Neut;base.endsIn={OS}*ς` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:dat.pl|after.own.Gender=Fem,Masc,Neut;base.endsIn={OS}*ς` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|base.ends=ᾰ` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|base.endsIn={FA}*` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|base.endsIn={FA}*ς` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.pl|base.endsIn={OS}*ν` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.class=contracted;after.feats.Gender=Fem` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:dat.sg|after.class=contracted;after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.class=pronominal;after.feats.Gender=Fem` | sentences: 1 written, 1 in stories, 2 askable (ho) |
| `lexeme:dat.sg|after.class=pronominal;after.feats.Gender=Masc,Neut` | one-word: 1 written, 1 in stories, 1 askable (ho) |
| `lexeme:dat.sg|after.class=sigma-name` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:dat.sg|after.class=sigma-stem;after.feats.Gender=Fem,Masc,Neut` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:dat.sg|after.class=third-neuter` | sentences: 1 written, 1 in stories, 3 askable (oros) |
| `lexeme:dat.sg|after.class=two-ending;after.feats.Gender=Fem,Masc,Neut` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:dat.sg|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.feats.Gender=Masc,Neut;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dat.sg|after.feats.Gender=Masc,Neut;base.endsIn={OS}*ς` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:dat.sg|base.ends=ᾰ` | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:dat.sg|base.endsIn={FA}*ς` | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:dat.sg|base.endsIn={OS}*ν` | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:dir.pl|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.pl|after.class=contracted;after.feats.Gender=Neut` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:dir.pl|after.class=pronominal;after.feats.Gender=Neut` | sentences: 1 written, 1 in stories, 3 askable (ho) |
| `lexeme:dir.pl|after.class=sigma-name` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.pl|after.class=sigma-stem;after.feats.Gender=Neut` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:dir.pl|after.class=third` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.pl|after.class=third-neuter` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.pl|after.class=two-ending;after.feats.Gender=Neut` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:dir.pl|after.feats.Gender=Neut;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.pl|after.feats.Gender=Neut;base.endsIn={OS}*ς` | sentences: 1 written, 1 in stories, 11 askable (isos) |
| `lexeme:dir.pl|after.own.Gender=Fem,Masc,Neut;base.endsIn={OS}*ς` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.pl|base.ends=ᾰ` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.pl|base.endsIn={FA}*` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.pl|base.endsIn={FA}*ς` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.pl|base.endsIn={OS}*ν` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.sg|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.sg|after.class=contracted;after.feats.Gender=Neut` | one-word: 1 written, 1 in stories, 1 askable (diplous) |
| `lexeme:dir.sg|after.class=sigma-name` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.sg|after.class=sigma-stem;after.feats.Gender=Neut` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:dir.sg|after.class=third` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.sg|after.class=two-ending;after.feats.Gender=Neut` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:dir.sg|after.feats.Gender=Neut;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | story-only: 0 written, 1 in stories, 0 askable |
| `lexeme:dir.sg|after.feats.Gender=Neut;base.endsIn={OS}*ς` | sentences: 0 written, 0 in stories, 11 askable |
| `lexeme:dir.sg|after.own.Gender=Fem,Masc,Neut;base.endsIn={OS}*ς` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.sg|after.own.Gender=Neut` | one-word: 1 written, 0 in stories, 1 askable (astu) |
| `lexeme:dir.sg|base.ends=ᾰ` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.sg|base.endsIn={FA}*` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.sg|base.endsIn={FA}*ς` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:fut|after.class=attic-future` | sentences: 1 written, 1 in stories, 3 askable (perimeno) |
| `lexeme:fut|after.class=attic-future-middle` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:fut|after.pos=VERB` | sentences: 0 written, 0 in stories, 20 askable |
| `lexeme:gen.pl|after.class=comparable;after.feats.Degree=Cmp` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.class=contracted;after.feats.Gender=Fem,Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.class=pronominal` | one-word: 1 written, 1 in stories, 1 askable (ho) |
| `lexeme:gen.pl|after.class=sigma-name` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.class=sigma-stem;after.feats.Gender=Fem,Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.class=third` | sentences: 0 written, 0 in stories, 11 askable |
| `lexeme:gen.pl|after.class=third-neuter` | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:gen.pl|after.class=two-ending;after.feats.Gender=Fem,Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.feats.Gender=Fem,Masc,Neut;base.endsIn={OS}*ς` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:gen.pl|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.pl|after.feats.Gender=Masc,Neut;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | one-word: 1 written, 1 in stories, 0 askable (boao) |
| `lexeme:gen.pl|after.own.Gender=Fem,Masc,Neut;base.endsIn={OS}*ς` | sentences: 0 written, 0 in stories, 8 askable |
| `lexeme:gen.pl|base.ends=ᾰ` | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:gen.pl|base.endsIn={FA}*` | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:gen.pl|base.endsIn={FA}*ς` | one-word: 1 written, 1 in stories, 1 askable (stratiotes) |
| `lexeme:gen.pl|base.endsIn={OS}*ν` | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:gen.sg|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.class=contracted;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.class=contracted;after.feats.Gender=Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.class=pronominal;after.feats.Gender=Fem` | one-word: 1 written, 0 in stories, 1 askable (ho) |
| `lexeme:gen.sg|after.class=pronominal;after.feats.Gender=Masc,Neut` | sentences: 1 written, 1 in stories, 2 askable (ho) |
| `lexeme:gen.sg|after.class=sigma-name` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:gen.sg|after.class=sigma-stem;after.feats.Gender=Fem,Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.class=third-neuter` | sentences: 1 written, 1 in stories, 3 askable (teichos) |
| `lexeme:gen.sg|after.class=two-ending;after.feats.Gender=Fem,Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.feats.Gender=Fem;base.endsIn={OS}*ς` | one-word: 1 written, 0 in stories, 1 askable (emos) |
| `lexeme:gen.sg|after.feats.Gender=Masc,Neut;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:gen.sg|after.feats.Gender=Masc,Neut;base.endsIn={OS}*ς` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:gen.sg|base.ends=ᾰ` | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:gen.sg|base.endsIn={FA}*ς` | sentences: 1 written, 1 in stories, 4 askable (lysias) |
| `lexeme:gen.sg|base.endsIn={OS}*ν` | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:imp.2pl|after.class=liquid-aorist;after.feats.Aspect=Perf` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:imp.2pl|after.class=root-aorist;after.feats.Aspect=Perf` | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:imp.2pl|after.class=second-aorist;after.feats.Aspect=Perf` | sentences: 0 written, 0 in stories, 6 askable |
| `lexeme:imp.2pl|after.feats.Aspect=Perf;after.pos=VERB` | sentences: 0 written, 0 in stories, 12 askable |
| `lexeme:imp.2pl|after.feats.Aspect=Perf;after.pos=VERB;base.ends=ομαι` | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:imp.2pl|after.pos=VERB;base.ends=ομαι` | sentences: 0 written, 0 in stories, 5 askable |
| `lexeme:imp.2sg|after.class=liquid-aorist;after.feats.Aspect=Perf` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:imp.2sg|after.class=root-aorist;after.feats.Aspect=Perf` | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:imp.2sg|after.class=second-aorist;after.feats.Aspect=Perf` | sentences: 1 written, 1 in stories, 6 askable (proserchomai) |
| `lexeme:imp.2sg|after.feats.Aspect=Perf;after.pos=VERB` | sentences: 0 written, 0 in stories, 12 askable |
| `lexeme:imp.2sg|after.feats.Aspect=Perf;after.pos=VERB;base.ends=ομαι` | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:imp.2sg|after.pos=VERB;base.ends=ομαι` | sentences: 0 written, 0 in stories, 6 askable |
| `lexeme:inf|after.class=liquid-aorist;after.feats.Aspect=Perf` | one-word: 1 written, 1 in stories, 1 askable (perimeno) |
| `lexeme:inf|after.class=root-aorist;after.feats.Aspect=Perf` | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:inf|after.class=second-aorist-middle;after.feats.Aspect=Perf` | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:inf|after.class=second-aorist;after.feats.Aspect=Perf` | sentences: 0 written, 0 in stories, 6 askable |
| `lexeme:inf|after.feats.Aspect=Perf;after.pos=VERB` | sentences: 0 written, 0 in stories, 12 askable |
| `lexeme:inf|after.feats.Aspect=Perf;after.pos=VERB;base.ends=ομαι` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:inf|after.pos=VERB` | sentences: 0 written, 0 in stories, 19 askable |
| `lexeme:inf|after.pos=VERB;base.ends=ομαι` | sentences: 0 written, 0 in stories, 5 askable |
| `lexeme:nom.pl|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Masc` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.class=contracted;after.feats.Gender=Fem` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.pl|after.class=contracted;after.feats.Gender=Masc` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.pl|after.class=contracted;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.class=pronominal;after.feats.Gender=Fem` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.pl|after.class=pronominal;after.feats.Gender=Masc` | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:nom.pl|after.class=pronominal;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.class=sigma-name` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.class=sigma-stem;after.feats.Gender=Fem,Masc` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.pl|after.class=sigma-stem;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.class=third-neuter` | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:nom.pl|after.class=two-ending;after.feats.Gender=Fem,Masc` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.pl|after.class=two-ending;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.feats.Gender=Fem;base.endsIn={OS}*ς` | sentences: 1 written, 0 in stories, 11 askable (hetoimos) |
| `lexeme:nom.pl|after.feats.Gender=Masc;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|after.feats.Gender=Neut;base.endsIn={OS}*ς` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.pl|base.ends=ᾰ` | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:nom.pl|base.endsIn={FA}*` | sentences: 1 written, 0 in stories, 7 askable (hemera) |
| `lexeme:nom.pl|base.endsIn={FA}*ς` | sentences: 1 written, 0 in stories, 4 askable (stratiotes) |
| `lexeme:nom.pl|base.endsIn={OS}*ν` | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:nom.sg|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Fem` | sentences: 1 written, 0 in stories, 3 askable (sophos) |
| `lexeme:nom.sg|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Masc` | sentences: 1 written, 1 in stories, 3 askable (sophos) |
| `lexeme:nom.sg|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.class=contracted;after.feats.Gender=Fem` | one-word: 1 written, 0 in stories, 1 askable (diplous) |
| `lexeme:nom.sg|after.class=contracted;after.feats.Gender=Masc` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.sg|after.class=contracted;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.class=pronominal;after.feats.Gender=Fem` | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:nom.sg|after.class=pronominal;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.class=sigma-name` | one-word: 1 written, 0 in stories, 1 askable (sokrates) |
| `lexeme:nom.sg|after.class=sigma-stem;after.feats.Gender=Fem,Masc` | one-word: 1 written, 1 in stories, 1 askable (oikogenes) |
| `lexeme:nom.sg|after.class=sigma-stem;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.class=third-neuter` | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:nom.sg|after.class=two-ending;after.feats.Gender=Fem,Masc` | one-word: 1 written, 0 in stories, 1 askable (barbaros) |
| `lexeme:nom.sg|after.class=two-ending;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.feats.Gender=Fem,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.feats.Gender=Masc;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.feats.Gender=Neut;base.endsIn={OS}*ς` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:nom.sg|after.own.Gender=Fem,Masc` | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:nom.sg|base.endsIn={OS}*ν` | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:ptcp|after.pos=VERB;base.ends=ω` | one-word: 1 written, 2 in stories, 0 askable (boao) |
| `lexeme:ptcp|else` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Masc` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|after.class=comparable;after.feats.Degree=Cmp;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|after.class=contracted;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|after.class=contracted;after.feats.Gender=Masc` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|after.class=contracted;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|after.class=pronominal;after.feats.Gender=Fem` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|after.class=pronominal;after.feats.Gender=Masc` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|after.class=pronominal;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|after.class=sigma-name` | one-word: 1 written, 1 in stories, 1 askable (sokrates) |
| `lexeme:voc.sg|after.class=sigma-stem;after.feats.Gender=Fem,Masc,Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|after.class=third-neuter` | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:voc.sg|after.class=two-ending;after.feats.Gender=Fem,Masc` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|after.class=two-ending;after.feats.Gender=Neut` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|after.feats.Gender=Fem;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|after.feats.Gender=Fem;base.endsIn={OS}*ς` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|after.feats.Gender=Masc;after.feats.VerbForm=Part;after.pos=VERB;base.ends=ω` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|after.feats.Gender=Masc;base.endsIn={OS}*ς` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|after.feats.Gender=Neut;base.endsIn={OS}*ς` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:voc.sg|base.ends=ᾰ` | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:voc.sg|base.endsIn={FA}*ς` | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:voc.sg|base.endsIn={OS}*ν` | sentences: 0 written, 0 in stories, 3 askable |

### grc rules short of two words (30)

| atom | main |
|---|---|
| `rule:grc-accent|aorist-infinitive` | sentences: 1 written, 1 in stories, 15 askable (perimeno) |
| `rule:grc-accent|comparative` | sentences: 1 written, 1 in stories, 3 askable (sophos) |
| `rule:grc-accent|e-grade` | sentences: 1 written, 0 in stories, 2 askable (thygater) |
| `rule:grc-accent|mobile` | sentences: 0 written, 0 in stories, 4 askable |
| `rule:grc-accent|second-aorist-infinitive` | sentences: 0 written, 0 in stories, 5 askable |
| `rule:grc-accent|vocative` | one-word: 1 written, 1 in stories, 1 askable (sokrates) |
| `rule:grc-attic-future|iz` | sentences: 0 written, 0 in stories, 2 askable |
| `rule:grc-augment|elision` | one-word: 1 written, 1 in stories, 1 askable (katabaino) |
| `rule:grc-augment|temporal` | sentences: 1 written, 1 in stories, 9 askable (diaitaomai) |
| `rule:grc-comparative|omega` | sentences: 1 written, 1 in stories, 2 askable (sophos) |
| `rule:grc-contract-length` | sentences: 1 written, 1 in stories, 3 askable (ameleo) |
| `rule:grc-contraction|a-e` | sentences: 1 written, 1 in stories, 3 askable (horao) |
| `rule:grc-contraction|a-ei` | sentences: 0 written, 0 in stories, 3 askable |
| `rule:grc-contraction|a-ein` | sentences: 0 written, 0 in stories, 2 askable |
| `rule:grc-contraction|e-a` | sentences: 0 written, 0 in stories, 2 askable |
| `rule:grc-contraction|e-e` | sentences: 0 written, 0 in stories, 3 askable |
| `rule:grc-contraction|e-i` | sentences: 1 written, 1 in stories, 2 askable (oros) |
| `rule:grc-contraction|e-long` | sentences: 0 written, 0 in stories, 7 askable |
| `rule:grc-contraction|eta` | sentences: 0 written, 0 in stories, 4 askable |
| `rule:grc-final-stop` | sentences: 1 written, 0 in stories, 5 askable (pais) |
| `rule:grc-first-vocative` | one-word: 0 written, 0 in stories, 1 askable |
| `rule:grc-liquid-aorist|lengthening` | one-word: 1 written, 1 in stories, 1 askable (perimeno) |
| `rule:grc-sigma|dental` | sentences: 0 written, 0 in stories, 4 askable |
| `rule:grc-sigma|labial` | sentences: 0 written, 0 in stories, 2 askable |
| `rule:grc-sigma|velar` | sentences: 0 written, 0 in stories, 3 askable |
| `rule:grc-third-stem|delta-nu` | sentences: 1 written, 2 in stories, 4 askable (gynaikonitis) |
| `rule:grc-third-stem|e-grade` | sentences: 1 written, 0 in stories, 3 askable (thygater) |
| `rule:grc-third-stem|kappa` | one-word: 1 written, 1 in stories, 1 askable (opisthophylax) |
| `rule:grc-third-stem|mat` | one-word: 0 written, 0 in stories, 1 askable |
| `rule:grc-third-stem|short` | one-word: 1 written, 1 in stories, 1 askable (alektryon) |

## hbo

- Allomorphs chosen by: sound 60, class 39, grammar 33, elsewhere 18
- A base's own allomorphs (one possible host, itself): et, hinneh, mah, min

### hbo allomorphs short of two words (133)

| atom | main | closed-first |
|---|---|---|
| `lexeme:coh|after.endsIn=.{SEG}ה` | sentences: 1 written, 1 in stories, 15 askable (raah) | sentences: 1 written, 0 in stories, 5 askable (raah) |
| `lexeme:coh|else` | ok: 4 written, 4 in stories, 101 askable (gadal, hippil, sur) | sentences: 1 written, 0 in stories, 25 askable (yada) |
| `lexeme:du|after.class=diphthong` | sentences: 1 written, 0 in stories, 4 askable (ayin.eye) | sentences: 1 written, 0 in stories, 3 askable (ayin.eye) |
| `lexeme:du|after.class=segolate` | sentences: 1 written, 1 in stories, 8 askable (regel) | sentences: 1 written, 0 in stories, 4 askable (regel) |
| `lexeme:du|else` | sentences: 0 written, 0 in stories, 98 askable | sentences: 0 written, 0 in stories, 45 askable |
| `lexeme:et|before.with=lexeme:sfx-1cp` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:et|before.with=lexeme:sfx-1cs` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:et|before.with=lexeme:sfx-2fs` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:et|before.with=lexeme:sfx-2mp` | one-word: 1 written, 1 in stories, 0 askable (et) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:et|before.with=lexeme:sfx-2ms` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:et|before.with=lexeme:sfx-3fs` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:et|before.with=lexeme:sfx-3mp` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:et|before.with=lexeme:sfx-3ms` | no-word: 0 written, 0 in stories, 0 askable | one-word: 1 written, 0 in stories, 0 askable (et) |
| `lexeme:fs.verb|after.endsIn=.{HIR}י.` | ok: 3 written, 2 in stories, 21 askable (gama, lun, nagad) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:fs.verb|after.endsIn=וֹ.` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:fs.verb|after.endsIn=וּ.` | ok: 3 written, 2 in stories, 5 askable (mut, qum, shuv) | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:fs.verb|before.with=lexeme:par` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:fs|after.class=fem-et` | one-word: 1 written, 1 in stories, 1 askable (aher) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:fs|after.class=gentilic` | one-word: 1 written, 0 in stories, 0 askable (ivri) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:fs|after.feats.Voice=Pass` | sentences: 1 written, 0 in stories, 87 askable (barukh) | sentences: 0 written, 0 in stories, 30 askable |
| `lexeme:hinneh|before.with=lexeme:energic` | one-word: 1 written, 1 in stories, 0 askable (hinneh) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:hinneh|before.with=lexeme:sfx-1cs` | one-word: 1 written, 1 in stories, 0 askable (hinneh) | story-only: 0 written, 1 in stories, 0 askable |
| `lexeme:hinneh|before.with=lexeme:sfx-1cs;context=pause` | one-word: 1 written, 1 in stories, 0 askable (hinneh) | one-word: 1 written, 0 in stories, 0 askable (hinneh) |
| `lexeme:impf-3|before.feats.Gender=Fem;before.feats.Number=Plur` | sentences: 1 written, 1 in stories, 114 askable (dibber) | sentences: 0 written, 0 in stories, 28 askable |
| `lexeme:mah|before.nextWord;before.startsIn=[אר]*` | one-word: 1 written, 1 in stories, 0 askable (mah) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:mah|before.nextWord;before.startsIn=[הע]ָ` | one-word: 1 written, 1 in stories, 0 askable (mah) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:mah|before.nextWord;before.startsIn=ח*` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:mah|else` | one-word: 1 written, 1 in stories, 0 askable (mah) | one-word: 1 written, 1 in stories, 0 askable (mah) |
| `lexeme:min|before.startsIn={NG}*` | ok: 7 written, 6 in stories, 0 askable (bayit, kad, mitsrayim) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:min|before.with=lexeme:energic` | one-word: 1 written, 1 in stories, 0 askable (min) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:mp.verb|after.endsIn=.{HIR}י.` | ok: 2 written, 3 in stories, 21 askable (hemit, hevi) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:mp.verb|after.endsIn=וֹ.` | one-word: 0 written, 0 in stories, 1 askable | one-word: 1 written, 0 in stories, 1 askable (bo) |
| `lexeme:mp.verb|after.endsIn=וּ.` | ok: 2 written, 0 in stories, 5 askable (qum, shuv) | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:mp.verb|before.with=lexeme:par` | one-word: 1 written, 1 in stories, 0 askable (heerikh) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:par|after.with=lexeme:fs.verb` | no-word: 0 written, 0 in stories, 0 askable | – |
| `lexeme:par|after.with=lexeme:mp.verb` | one-word: 1 written, 1 in stories, 0 askable (heerikh) | – |
| `lexeme:perf-1cs|after.feats.Tense=Fut` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:pl|after.class=gentilic` | sentences: 1 written, 0 in stories, 2 askable (pelishti) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:pl|after.class=plural-im` | ok: 8 written, 8 in stories, 9 askable (dam, davar, ets) | sentences: 1 written, 1 in stories, 6 askable (ets) |
| `lexeme:pl|after.class=plural-ot` | ok: 5 written, 5 in stories, 5 askable (goral, maarakhah, menuchah) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cp|after.class=construct-i;after.feats.Number=Sing` | one-word: 1 written, 0 in stories, 0 askable (av) | one-word: 1 written, 0 in stories, 0 askable (av) |
| `lexeme:sfx-1cp|after.class=light-prep` | one-word: 1 written, 1 in stories, 0 askable (le) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cp|after.class=plural-only` | one-word: 1 written, 1 in stories, 0 askable (elohim) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cp|after.class=plural-series` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cp|after.endsIn={CLOSE}` | one-word: 1 written, 1 in stories, 0 askable (yad) | one-word: 1 written, 0 in stories, 0 askable (qol) |
| `lexeme:sfx-1cp|after.endsIn={CLOSE}{SDOT}` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cp|after.endsIn={L}{QAM}+?ה;after.pos=NOUN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cp|after.feats.Number=Dual,Plur;after.pos=NOUN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cp|else` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cs|after.class=plural-only` | one-word: 1 written, 1 in stories, 0 askable (elohim) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cs|after.class=plural-series` | one-word: 1 written, 1 in stories, 0 askable (el) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cs|after.endsIn=.{HIR}+י;after.pos=VERB` | one-word: 1 written, 1 in stories, 0 askable (gama) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cs|after.endsIn=.{HIR}י` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cs|after.endsIn=.{PAT};after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cs|after.endsIn=.{QIB}` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cs|after.endsIn=.{SHV}` | one-word: 1 written, 1 in stories, 0 askable (hinneh) | story-only: 0 written, 1 in stories, 0 askable |
| `lexeme:sfx-1cs|after.endsIn=.{TSE}` | one-word: 1 written, 1 in stories, 0 askable (hinneh) | one-word: 1 written, 0 in stories, 0 askable (hinneh) |
| `lexeme:sfx-1cs|after.endsIn={CLOSE};after.feats.VerbForm=Fin;after.pos=VERB` | ok: 6 written, 4 in stories, 0 askable (azav, heshiv, hinchah) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cs|after.endsIn={CLOSE};after.pos=VERB;after.with=lexeme:perf-3ms` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cs|after.endsIn={CLOSE}{SDOT}` | one-word: 1 written, 1 in stories, 0 askable (nefesh) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cs|after.endsIn={L}{QAM}+?ה;after.pos=NOUN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cs|after.endsIn=א;after.feats.VerbForm=Fin;after.pos=VERB` | one-word: 1 written, 0 in stories, 0 askable (rafa) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cs|after.endsIn=א;after.pos=VERB;after.with=lexeme:perf-3ms` | one-word: 1 written, 1 in stories, 0 askable (nasha) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cs|after.endsIn=וּ;after.pos=VERB` | one-word: 1 written, 1 in stories, 0 askable (nicham) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cs|after.feats.Number=Dual,Plur;after.pos=NOUN` | ok: 3 written, 2 in stories, 0 askable (ah, ayin.eye, panim) | one-word: 1 written, 0 in stories, 0 askable (ayin.eye) |
| `lexeme:sfx-1cs|after.with=lexeme:energic` | one-word: 1 written, 1 in stories, 0 askable (hinneh) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-1cs|else` | one-word: 1 written, 0 in stories, 0 askable (bat) | one-word: 1 written, 0 in stories, 0 askable (bat) |
| `lexeme:sfx-2fs|after.class=construct-i;after.feats.Number=Sing` | ok: 2 written, 0 in stories, 0 askable (ah, av) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2fs|after.class=light-prep` | ok: 2 written, 1 in stories, 0 askable (im.with, le) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2fs|after.class=plural-only` | one-word: 1 written, 1 in stories, 0 askable (elohim) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2fs|after.class=plural-series` | one-word: 1 written, 1 in stories, 0 askable (ahar) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2fs|after.endsIn={CLOSE}` | ok: 6 written, 5 in stories, 0 askable (am, ben, beyn) | one-word: 1 written, 0 in stories, 0 askable (qol) |
| `lexeme:sfx-2fs|after.endsIn={CLOSE};after.pos=VERB` | one-word: 1 written, 1 in stories, 0 askable (azav) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2fs|after.endsIn={CLOSE}{SDOT}` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2fs|after.endsIn={L}{QAM}+?ה;after.pos=NOUN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2fs|after.endsIn=א;after.pos=VERB` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2fs|after.feats.Number=Dual,Plur;after.pos=NOUN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2fs|else` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2mp|after.class=light-prep` | ok: 2 written, 0 in stories, 0 askable (im.with, le) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2mp|after.class=plural-only` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2mp|after.class=plural-series` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2mp|after.endsIn={CLOSE}` | no-word: 0 written, 0 in stories, 0 askable | one-word: 1 written, 0 in stories, 0 askable (qol) |
| `lexeme:sfx-2mp|after.endsIn={CLOSE}{SDOT}` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2mp|after.endsIn={L}{QAM}+?ה;after.pos=NOUN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2mp|after.feats.Number=Dual,Plur;after.pos=NOUN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2mp|after.with=lexeme:et` | one-word: 1 written, 1 in stories, 0 askable (et) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2mp|else` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2ms|after.class=construct-i;after.feats.Number=Sing` | ok: 2 written, 2 in stories, 0 askable (ah, av) | one-word: 1 written, 1 in stories, 0 askable (av) |
| `lexeme:sfx-2ms|after.class=plural-only` | one-word: 1 written, 1 in stories, 0 askable (elohim) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2ms|after.class=plural-series` | one-word: 1 written, 1 in stories, 0 askable (el) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2ms|after.class=suffix-plene` | one-word: 1 written, 1 in stories, 0 askable (ay) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2ms|after.endsIn=.{HPA}` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2ms|after.endsIn=.{QAM}` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2ms|after.endsIn=.{SHV}` | ok: 5 written, 5 in stories, 0 askable (asah, halakh, le) | one-word: 1 written, 1 in stories, 0 askable (le) |
| `lexeme:sfx-2ms|after.endsIn={CLOSE}{SDOT}` | one-word: 1 written, 1 in stories, 0 askable (nefesh) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2ms|after.endsIn={L}{QAM}+?ה;after.pos=NOUN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2ms|after.feats.Number=Dual,Plur;after.pos=NOUN` | ok: 6 written, 6 in stories, 0 askable (ah, ben, gamal) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2ms|after.with=lexeme:energic` | ok: 2 written, 2 in stories, 0 askable (hanan, hirah) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-2ms|else` | ok: 2 written, 2 in stories, 0 askable (hotsi, kemo) | one-word: 1 written, 0 in stories, 0 askable (kemo) |
| `lexeme:sfx-3fs|after.class=light-prep` | one-word: 1 written, 2 in stories, 0 askable (le) | one-word: 1 written, 0 in stories, 0 askable (le) |
| `lexeme:sfx-3fs|after.class=plural-only` | story-only: 0 written, 1 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3fs|after.class=plural-series` | story-only: 0 written, 1 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3fs|after.endsIn={CLOSE}` | ok: 5 written, 5 in stories, 0 askable (am, ben, kad) | one-word: 1 written, 0 in stories, 0 askable (qol) |
| `lexeme:sfx-3fs|after.endsIn={CLOSE}{SDOT}` | no-word: 0 written, 0 in stories, 0 askable | one-word: 1 written, 0 in stories, 0 askable (ish) |
| `lexeme:sfx-3fs|after.endsIn={L}{QAM}+?ה;after.pos=NOUN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3fs|after.endsIn={L}{SEG}י` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3fs|after.feats.Number=Dual,Plur;after.pos=NOUN` | one-word: 1 written, 1 in stories, 0 askable (rahamim) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3fs|else` | one-word: 1 written, 1 in stories, 0 askable (liqrat) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3mp|after.class=light-prep` | one-word: 1 written, 1 in stories, 0 askable (im.with) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3mp|after.class=light-prep;after.with=lexeme:be` | one-word: 1 written, 1 in stories, 0 askable (be) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3mp|after.class=light-prep;after.with=lexeme:et` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3mp|after.class=plural-only` | one-word: 1 written, 1 in stories, 0 askable (shnayim) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3mp|after.class=plural-series` | one-word: 1 written, 1 in stories, 0 askable (el) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3mp|after.endsIn={CLOSE}` | one-word: 1 written, 1 in stories, 0 askable (hayah) | one-word: 1 written, 0 in stories, 0 askable (qol) |
| `lexeme:sfx-3mp|after.endsIn={CLOSE}{SDOT}` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3mp|after.endsIn={L}{QAM}+?ה;after.pos=NOUN` | one-word: 1 written, 1 in stories, 0 askable (raah.evil) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3mp|after.endsIn={L}{TSE}י` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3mp|after.feats.Number=Dual,Plur;after.pos=NOUN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3mp|else` | one-word: 1 written, 1 in stories, 0 askable (shinnen) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3ms|after.class=construct-i;after.feats.Number=Sing` | one-word: 1 written, 2 in stories, 0 askable (ah) | ok: 2 written, 0 in stories, 0 askable (ah, av) |
| `lexeme:sfx-3ms|after.class=plural-only` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3ms|after.class=plural-series` | ok: 2 written, 2 in stories, 0 askable (al, el) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3ms|after.endsIn=.{QIB}` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3ms|after.endsIn=.{SEG}` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3ms|after.endsIn=.{TSE}` | one-word: 1 written, 1 in stories, 0 askable (rea) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3ms|after.endsIn={CLOSE};after.feats.VerbForm=Fin;after.pos=VERB` | ok: 3 written, 5 in stories, 0 askable (harag, heelah, hishqah) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3ms|after.endsIn={CLOSE};after.pos=VERB;after.with=lexeme:perf-3ms` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3ms|after.endsIn={L}{FULL}י` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3ms|after.endsIn=א;after.feats.VerbForm=Fin;after.pos=VERB` | one-word: 1 written, 1 in stories, 0 askable (matsa) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3ms|after.endsIn=א;after.pos=VERB;after.with=lexeme:perf-3ms` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3ms|after.endsIn=וּ;after.pos=VERB` | one-word: 1 written, 1 in stories, 0 askable (hemit) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3ms|after.feats.Number=Dual,Plur;after.pos=NOUN` | ok: 3 written, 2 in stories, 0 askable (ayin.eye, gamal, panim) | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:sfx-3ms|after.with=lexeme:energic` | ok: 2 written, 2 in stories, 0 askable (eyn, min) | no-word: 0 written, 0 in stories, 0 askable |

### hbo rules short of two words (45)

| atom | main | closed-first |
|---|---|---|
| `rule:hbo-article|he` | one-word: 1 written, 2 in stories, 0 askable (har) | – |
| `rule:hbo-article|stressed` | one-word: 1 written, 0 in stories, 0 askable (har) | one-word: 1 written, 1 in stories, 0 askable (har) |
| `rule:hbo-assimilation` | one-word: 1 written, 1 in stories, 1 askable (natan) | one-word: 0 written, 0 in stories, 1 askable |
| `rule:hbo-conjunction|he` | one-word: 1 written, 1 in stories, 0 askable (hayah) | – |
| `rule:hbo-conjunction|yod` | sentences: 1 written, 1 in stories, 1 askable (hanan) | – |
| `rule:hbo-construct|closed` | ok: 2 written, 2 in stories, 16 askable (davar, malakh) | sentences: 0 written, 0 in stories, 7 askable |
| `rule:hbo-construct|dual` | sentences: 1 written, 1 in stories, 2 askable (mayim) | sentences: 0 written, 0 in stories, 2 askable |
| `rule:hbo-construct|feminine` | ok: 2 written, 2 in stories, 12 askable (adamah, labbah) | sentences: 0 written, 0 in stories, 3 askable |
| `rule:hbo-construct|hataf` | ok: 2 written, 2 in stories, 3 askable (adamah, maarakhah) | sentences: 0 written, 0 in stories, 2 askable |
| `rule:hbo-construct|plural` | ok: 4 written, 4 in stories, 12 askable (dam, elohim, magal) | sentences: 0 written, 0 in stories, 7 askable |
| `rule:hbo-construct|pretonic` | ok: 8 written, 8 in stories, 29 askable (adamah, dam, davar) | sentences: 0 written, 0 in stories, 15 askable |
| `rule:hbo-construct|shewa` | sentences: 0 written, 0 in stories, 4 askable | sentences: 0 written, 0 in stories, 3 askable |
| `rule:hbo-diphthong` | ok: 2 written, 1 in stories, 3 askable (ayin.eye, bayit) | sentences: 1 written, 0 in stories, 3 askable (ayin.eye) |
| `rule:hbo-directional` | ok: 3 written, 2 in stories, 0 askable (har, shekhem, tarshish) | one-word: 1 written, 0 in stories, 0 askable (har) |
| `rule:hbo-energic|nun` | one-word: 1 written, 1 in stories, 0 askable (hinneh) | – |
| `rule:hbo-feminine-suffix` | one-word: 1 written, 1 in stories, 0 askable (raah.evil) | – |
| `rule:hbo-geminate|compensatory` | sentences: 1 written, 1 in stories, 1 askable (raah.evil) | one-word: 0 written, 0 in stories, 1 askable |
| `rule:hbo-geminate|hireq` | one-word: 1 written, 1 in stories, 0 askable (em) | one-word: 1 written, 0 in stories, 0 askable (em) |
| `rule:hbo-geminate|noun` | ok: 4 written, 4 in stories, 1 askable (am, em, gamal) | sentences: 1 written, 1 in stories, 1 askable (em) |
| `rule:hbo-geminate|patah` | one-word: 1 written, 1 in stories, 1 askable (gamal) | one-word: 0 written, 1 in stories, 1 askable |
| `rule:hbo-geminate|suffix` | one-word: 1 written, 1 in stories, 0 askable (im.with) | one-word: 1 written, 1 in stories, 0 askable (im.with) |
| `rule:hbo-guttural|helping-vowel` | sentences: 1 written, 0 in stories, 9 askable (yada) | sentences: 0 written, 0 in stories, 3 askable |
| `rule:hbo-hataf` | one-word: 1 written, 1 in stories, 0 askable (rea) | – |
| `rule:hbo-heavy-suffix|guttural` | one-word: 1 written, 1 in stories, 0 askable (shalach) | – |
| `rule:hbo-interrogative` | one-word: 1 written, 0 in stories, 0 askable (atta) | ok: 2 written, 0 in stories, 0 askable (at, atta) |
| `rule:hbo-maqaf|holem` | ok: 2 written, 2 in stories, 0 askable (akhal, kol) | one-word: 1 written, 0 in stories, 0 askable (kol) |
| `rule:hbo-nesiga` | story-only: 0 written, 1 in stories, 0 askable | – |
| `rule:hbo-pause|akh` | story-only: 0 written, 1 in stories, 0 askable | – |
| `rule:hbo-pause|alef-verb` | one-word: 1 written, 1 in stories, 0 askable (akhal) | – |
| `rule:hbo-pause|ekha` | ok: 9 written, 9 in stories, 0 askable (bayit, beyn, em) | one-word: 1 written, 0 in stories, 0 askable (shem) |
| `rule:hbo-pause|ekha-verb` | one-word: 1 written, 1 in stories, 0 askable (shamar) | – |
| `rule:hbo-pause|hithpael` | one-word: 1 written, 1 in stories, 0 askable (hityatsev) | – |
| `rule:hbo-pause|retract` | one-word: 1 written, 2 in stories, 0 askable (atta) | one-word: 1 written, 1 in stories, 0 askable (atta) |
| `rule:hbo-plural-suffix|dual` | ok: 3 written, 2 in stories, 0 askable (ayin.eye, regel, shnayim) | one-word: 1 written, 0 in stories, 0 askable (ayin.eye) |
| `rule:hbo-prefix-alef|shewa` | ok: 2 written, 2 in stories, 23 askable (barakh, gadal) | sentences: 0 written, 0 in stories, 3 askable |
| `rule:hbo-qere` | one-word: 1 written, 1 in stories, 0 askable (yhwh) | – |
| `rule:hbo-quiescent-alef` | sentences: 1 written, 2 in stories, 3 askable (akhal) | sentences: 1 written, 0 in stories, 3 askable (akhal) |
| `rule:hbo-quiescent-alef|prefix` | ok: 2 written, 2 in stories, 0 askable (amar, elohim) | one-word: 1 written, 0 in stories, 0 askable (amar) |
| `rule:hbo-reduction|prefix` | ok: 2 written, 2 in stories, 13 askable (hanan, hemit) | sentences: 0 written, 0 in stories, 4 askable |
| `rule:hbo-relative` | one-word: 1 written, 1 in stories, 0 askable (mi) | one-word: 1 written, 0 in stories, 0 askable (bo) |
| `rule:hbo-segolate|feminine` | one-word: 1 written, 1 in stories, 1 askable (aher) | – |
| `rule:hbo-segolate|plural` | ok: 2 written, 2 in stories, 3 askable (eved, naal) | sentences: 0 written, 0 in stories, 2 askable |
| `rule:hbo-segolate|singular` | ok: 8 written, 8 in stories, 8 askable (erets, eved, mishenet) | sentences: 1 written, 0 in stories, 4 askable (regel) |
| `rule:hbo-short-tsere|closed` | one-word: 1 written, 1 in stories, 0 askable (ben) | – |
| `rule:hbo-wayyiqtol|alef` | ok: 3 written, 3 in stories, 115 askable (akhal, hava, yare) | sentences: 1 written, 0 in stories, 29 askable (shamar) |

### hbo spells short of two words (6)

| atom | main | closed-first |
|---|---|---|
| `spell:hbo-Hebr/tiberian#vocalized|find=[ךםןףץ];before=[ְ-ׂ]*[א-ת]:ץ` | ok: 2 written, 2 in stories, 0 askable (erets, ets) | one-word: 1 written, 0 in stories, 0 askable (ets) |
| `spell:hbo-Hebr/tiberian#vocalized|find=[כמנפצ];after=[א-ת][ְ-ׂ]*;before=[ְ-ׂ]*$:מ` | ok: 2 written, 2 in stories, 0 askable (qum, sim) | one-word: 1 written, 0 in stories, 0 askable (qum) |
| `spell:hbo-Hebr/tiberian#vocalized|find=[כמנפצ];after=[א-ת][ְ-ׂ]*;before=[ְ-ׂ]*$:נ` | ok: 4 written, 3 in stories, 0 askable (anah, banah, lun) | one-word: 1 written, 1 in stories, 0 askable (natan) |
| `spell:hbo-Hebr/tiberian#vocalized|find=[כמנפצ];after=[א-ת][ְ-ׂ]*;before=[ְ-ׂ]*$:צ` | ok: 2 written, 2 in stories, 0 askable (parats, ruts) | one-word: 1 written, 0 in stories, 0 askable (ruts) |
| `spell:hbo-Hebr/tiberian#vocalized|find={CL};after=ְ;before=ּ?$` | – | one-word: 1 written, 0 in stories, 0 askable (shamar) |
| `spell:hbo-Hebr/tiberian|find=ֻ;after=[א-ת][ּׁׂ]*` | ok: 2 written, 2 in stories, 1 askable (akhal, hanan) | one-word: 0 written, 0 in stories, 1 askable |

### hbo readings short of two words (19)

| atom | main | closed-first |
|---|---|---|
| `reading:tiberian|=í` | ok: 2 written, 2 in stories, 0 askable (banah, hevi) | one-word: 1 written, 0 in stories, 0 askable (shatah) |
| `reading:tiberian|=ĕ` | ok: 2 written, 2 in stories, 0 askable (akhal, elohim) | one-word: 1 written, 1 in stories, 0 askable (elohim) |
| `reading:tiberian|ג=ḡ` | ok: 9 written, 10 in stories, 0 askable (gadal, gama, gamal) | one-word: 1 written, 0 in stories, 0 askable (regel) |
| `reading:tiberian|ד=d` | ok: 9 written, 8 in stories, 0 askable (badal, dam, davar) | one-word: 1 written, 0 in stories, 0 askable (yahdav) |
| `reading:tiberian|ו=ww` | one-word: 1 written, 1 in stories, 0 askable (tsivvah) | – |
| `reading:tiberian|ו=ṓ~free` | – | one-word: 1 written, 0 in stories, 0 askable (bo) |
| `reading:tiberian|ו=ố~free` | one-word: 1 written, 0 in stories, 0 askable (kemo) | one-word: 1 written, 0 in stories, 0 askable (kemo) |
| `reading:tiberian|ט=ṭ` | ok: 6 written, 6 in stories, 0 askable (hetil, hibbit, meat) | one-word: 1 written, 1 in stories, 0 askable (tov) |
| `reading:tiberian|ט=ṭṭ` | one-word: 1 written, 0 in stories, 0 askable (nata) | one-word: 1 written, 0 in stories, 0 askable (tov) |
| `reading:tiberian|י=ḗ~free` | one-word: 1 written, 1 in stories, 0 askable (rahamim) | – |
| `reading:tiberian|יהוה=ʾăḏōnāy` | one-word: 1 written, 1 in stories, 0 askable (yhwh) | one-word: 1 written, 1 in stories, 0 askable (yhwh) |
| `reading:tiberian|יהוה=ʾḏōnāy` | one-word: 1 written, 1 in stories, 0 askable (yhwh) | – |
| `reading:tiberian|ך=k` | one-word: 1 written, 0 in stories, 0 askable (bakhah) | – |
| `reading:tiberian|כ=kk` | ok: 4 written, 4 in stories, 0 askable (akhal, ay, kad) | one-word: 1 written, 0 in stories, 0 askable (kol) |
| `reading:tiberian|ל=ll` | ok: 6 written, 6 in stories, 0 askable (elleh, gamal, hithallekh) | one-word: 1 written, 1 in stories, 0 askable (elleh) |
| `reading:tiberian|ס=s` | ok: 8 written, 8 in stories, 0 askable (hasar, histir, hosif) | one-word: 1 written, 1 in stories, 0 askable (yosef) |
| `reading:tiberian|פ=p̄` | ok: 13 written, 12 in stories, 0 askable (eifoh, hefets, heref) | one-word: 1 written, 1 in stories, 0 askable (eifoh) |
| `reading:tiberian|צ=ṣṣ` | ok: 2 written, 2 in stories, 0 askable (hityatsev, tson) | one-word: 1 written, 1 in stories, 0 askable (tson) |
| `reading:tiberian|ק=qq` | ok: 4 written, 4 in stories, 0 askable (biqqesh, nikbar, qahal) | one-word: 1 written, 0 in stories, 0 askable (qol) |

## fa

- Allomorphs chosen by: sound 36, elsewhere 22, grammar 3
- A base's own allomorphs (one possible host, itself): budan
- Spell statements naming no atom (one rule per text): fa-Arab/standard, fa-Arab/standard#vocalized
- Repeated alternation on 14 lexemes (ezafe, indef, obj-1pl, obj-1sg, obj-2pl, obj-2sg, obj-3pl, obj-3sg, poss-1pl, poss-1sg, poss-2pl, poss-2sg, poss-3pl, poss-3sg): `after.endsIn=.[او] · after.endsIn=ه۟ · else`
- Repeated alternation on 5 lexemes (1pl, 1sg, 2pl, 2sg, 3pl): `after.endsIn=ه۟ · else`

### fa allomorphs short of two words (25)

| atom | main | closed-first |
|---|---|---|
| `lexeme:1pl|after.endsIn=ه۟` | no-word: 0 written, 0 in stories, 0 askable | sentences: 1 written, 0 in stories, 20 askable (neveshtan) |
| `lexeme:1sg|after.endsIn=ه۟` | no-word: 0 written, 0 in stories, 0 askable | ok: 2 written, 0 in stories, 20 askable (goftan, neveshtan) |
| `lexeme:2pl|after.endsIn=ه۟` | no-word: 0 written, 0 in stories, 0 askable | ok: 2 written, 0 in stories, 20 askable (pursidan, raftan) |
| `lexeme:2sg|after.endsIn=ه۟` | no-word: 0 written, 0 in stories, 0 askable | sentences: 1 written, 0 in stories, 20 askable (danestan) |
| `lexeme:3pl|after.endsIn=ه۟` | no-word: 0 written, 0 in stories, 0 askable | sentences: 1 written, 0 in stories, 20 askable (goftan) |
| `lexeme:budan|before.feats.Number=Plur;before.feats.Person=3` | one-word: 1 written, 1 in stories, 1 askable (budan) | one-word: 1 written, 1 in stories, 1 askable (budan) |
| `lexeme:budan|before.feats.Person=1` | one-word: 1 written, 1 in stories, 1 askable (budan) | one-word: 1 written, 1 in stories, 1 askable (budan) |
| `lexeme:budan|before.feats.Person=2` | one-word: 1 written, 1 in stories, 1 askable (budan) | one-word: 1 written, 0 in stories, 1 askable (budan) |
| `lexeme:budan|else` | one-word: 1 written, 1 in stories, 0 askable (budan) | one-word: 1 written, 1 in stories, 0 askable (budan) |
| `lexeme:indef|after.endsIn=.[او]` | sentences: 0 written, 0 in stories, 5 askable | sentences: 0 written, 0 in stories, 6 askable |
| `lexeme:indef|after.endsIn=ه۟` | sentences: 0 written, 0 in stories, 15 askable | ok: 2 written, 0 in stories, 17 askable (khaste, name) |
| `lexeme:pl-an|after.endsIn=.ا` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:pl-an|else` | one-word: 1 written, 0 in stories, 0 askable (doost) | ok: 2 written, 0 in stories, 0 askable (mard, zan) |
| `lexeme:poss-1pl|after.endsIn=.[او]` | – | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:poss-1pl|after.endsIn=ه۟` | – | one-word: 1 written, 0 in stories, 0 askable (name) |
| `lexeme:poss-1pl|else` | – | one-word: 1 written, 0 in stories, 0 askable (kelid) |
| `lexeme:poss-1sg|after.endsIn=.[او]` | no-word: 0 written, 0 in stories, 0 askable | ok: 4 written, 0 in stories, 0 askable (doost, kafsh, name) |
| `lexeme:poss-1sg|after.endsIn=ه۟` | no-word: 0 written, 0 in stories, 0 askable | ok: 3 written, 1 in stories, 0 askable (khane, khanevade, name) |
| `lexeme:poss-2pl|after.endsIn=ه۟` | – | one-word: 1 written, 0 in stories, 0 askable (name) |
| `lexeme:poss-2sg|after.endsIn=.[او]` | no-word: 0 written, 0 in stories, 0 askable | one-word: 1 written, 0 in stories, 0 askable (seda) |
| `lexeme:poss-2sg|after.endsIn=ه۟` | no-word: 0 written, 0 in stories, 0 askable | one-word: 1 written, 0 in stories, 0 askable (name) |
| `lexeme:poss-3pl|after.endsIn=.[او]` | – | one-word: 1 written, 0 in stories, 0 askable (seda) |
| `lexeme:poss-3pl|after.endsIn=ه۟` | – | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:poss-3pl|else` | – | one-word: 1 written, 0 in stories, 0 askable (kelid) |
| `lexeme:poss-3sg|after.endsIn=ه۟` | – | one-word: 1 written, 0 in stories, 0 askable (name) |

### fa rules short of two words (9)

| atom | main | closed-first |
|---|---|---|
| `rule:fa-glide|y` | one-word: 1 written, 0 in stories, 1 askable (amadan) | ok: 2 written, 1 in stories, 2 askable (amadan, goftan) |
| `rule:fa-prefix-y|be` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 1 in stories, 1 askable |
| `rule:fa-prefix-y|na` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `rule:fa-present-andan|stem` | one-word: 1 written, 1 in stories, 1 askable (khandan) | one-word: 1 written, 0 in stories, 1 askable (khandan) |
| `rule:fa-present-class|ah` | one-word: 1 written, 1 in stories, 1 askable (khastan) | one-word: 1 written, 1 in stories, 1 askable (khastan) |
| `rule:fa-present-class|asht` | sentences: 1 written, 1 in stories, 3 askable (dashtan) | sentences: 1 written, 1 in stories, 2 askable (dashtan) |
| `rule:fa-present-class|dan` | one-word: 1 written, 1 in stories, 1 askable (khordan) | one-word: 1 written, 0 in stories, 1 askable (khordan) |
| `rule:fa-present-class|is` | – | one-word: 1 written, 0 in stories, 1 askable (neveshtan) |
| `rule:fa-present-estan|stem` | one-word: 1 written, 0 in stories, 1 askable (tavanestan) | ok: 2 written, 1 in stories, 2 askable (danestan, tavanestan) |

### fa spells short of two words (5)

| atom | main | closed-first |
|---|---|---|
| `spell:fa-Latn/transcription|find=^و$` | one-word: 1 written, 1 in stories, 1 askable (va) | one-word: 1 written, 1 in stories, 1 askable (va) |
| `spell:fa-Latn/transcription|find=ا{V};after=[+=\u200c]` | sentences: 0 written, 0 in stories, 16 askable | ok: 5 written, 1 in stories, 20 askable (goftan, khane, khanevade) |
| `spell:fa-Latn/transcription|find=ای;after=[+=\u200c]` | sentences: 0 written, 0 in stories, 31 askable | ok: 6 written, 0 in stories, 37 askable (danestan, khaste, name) |
| `spell:fa-Latn/transcription|find=و;after={K};before=[اآ]` | one-word: 1 written, 0 in stories, 1 askable (shalvar) | one-word: 1 written, 0 in stories, 1 askable (shalvar) |
| `spell:fa-Latn/transcription|find=ی;at=start` | one-word: 1 written, 1 in stories, 1 askable (ya) | ok: 3 written, 2 in stories, 3 askable (ya, yad, yazdah) |

## bar

- Allomorphs chosen by: class 15, grammar 6, elsewhere 3
- Spell statements naming no atom (one rule per text): bar-Latn/moser

### bar allomorphs short of two words (11)

| atom | main |
|---|---|
| `lexeme:3sg|after.class=modal` | sentences: 0 written, 0 in stories, 5 askable |
| `lexeme:ms|after.class=plural-det` | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:ms|after.feats.Case=Acc,Dat;after.pos=ADJ` | sentences: 1 written, 0 in stories, 28 askable (groaß) |
| `lexeme:ns|after.class=ein;after.feats.Case=Dat` | sentences: 1 written, 1 in stories, 6 askable (a) |
| `lexeme:pl|after.class=ein;after.feats.PronType=Neg,Prs` | sentences: 1 written, 0 in stories, 5 askable (koan) |
| `lexeme:pl|after.class=pl-er` | sentences: 1 written, 0 in stories, 2 askable (kind) |
| `lexeme:pl|after.class=pl-n` | sentences: 1 written, 1 in stories, 2 askable (keschtn) |
| `lexeme:pl|after.class=plural-det` | one-word: 1 written, 1 in stories, 1 askable (olle) |
| `lexeme:pl|after.class=plural-only` | one-word: 1 written, 0 in stories, 1 askable (leit) |
| `lexeme:ptcp|after.class=modal` | sentences: 0 written, 0 in stories, 5 askable |
| `lexeme:sg|after.class=plural-only` | no-word: 0 written, 0 in stories, 0 askable |

### bar rules short of two words (16)

| atom | main |
|---|---|
| `rule:bar-ablaut|o` | one-word: 1 written, 0 in stories, 1 askable (helfn) |
| `rule:bar-ablaut|u` | sentences: 1 written, 0 in stories, 3 askable (trinkn) |
| `rule:bar-assimilation` | sentences: 1 written, 1 in stories, 4 askable (hobm) |
| `rule:bar-epenthesis|nasal` | one-word: 1 written, 0 in stories, 1 askable (regnen) |
| `rule:bar-ge|ver` | one-word: 0 written, 0 in stories, 1 askable |
| `rule:bar-ian|ea` | one-word: 1 written, 1 in stories, 1 askable (gian) |
| `rule:bar-ian|ua` | one-word: 0 written, 0 in stories, 1 askable |
| `rule:bar-plural-e` | one-word: 0 written, 0 in stories, 1 askable |
| `rule:bar-scht` | one-word: 1 written, 1 in stories, 1 askable (kostn) |
| `rule:bar-sibilant|sch` | one-word: 0 written, 0 in stories, 1 askable |
| `rule:bar-sibilant|ss` | one-word: 0 written, 0 in stories, 1 askable |
| `rule:bar-sibilant|sz` | sentences: 1 written, 0 in stories, 2 askable (hoaßn) |
| `rule:bar-third-fusion|b` | one-word: 1 written, 1 in stories, 1 askable (gebm) |
| `rule:bar-third-fusion|m` | one-word: 1 written, 0 in stories, 1 askable (kemmen) |
| `rule:bar-umlaut|au` | one-word: 0 written, 0 in stories, 1 askable |
| `rule:bar-umlaut|ua` | one-word: 0 written, 0 in stories, 1 askable |

## mnc

- Allomorphs chosen by: class 15, elsewhere 6, sound 2
- Spell statements naming no atom (one rule per text): mnc-Latn/mollendorff, mnc-Mong/standard

### mnc allomorphs short of two words (16)

| atom | main | closed-first |
|---|---|---|
| `lexeme:imp|after.class=imp-su` | sentences: 1 written, 1 in stories, 3 askable (gaimbi) | sentences: 1 written, 1 in stories, 3 askable (gaimbi) |
| `lexeme:imp|after.class=imp-su;after.endsIn=o` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:ipt|after.class=o` | sentences: 1 written, 0 in stories, 2 askable (songgombi) | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:ipt|after.endsIn={I}` | ok: 2 written, 0 in stories, 16 askable (bimbi, dosimbi) | sentences: 1 written, 0 in stories, 16 askable (bimbi) |
| `lexeme:ipt|else` | sentences: 0 written, 0 in stories, 14 askable | ok: 2 written, 0 in stories, 14 askable (hūlambi, tuwambi) |
| `lexeme:neg.prf|after.class=ke` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:neg.prf|else` | ok: 2 written, 1 in stories, 27 askable (hūlambi, marimbi) | sentences: 1 written, 0 in stories, 27 askable (hūlambi) |
| `lexeme:o|after.endsIn=kū` | one-word: 1 written, 0 in stories, 0 askable (genembi) | one-word: 1 written, 0 in stories, 0 askable (jimbi) |
| `lexeme:pl|after.class=pl-se` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:pl|after.class=pl-ta` | one-word: 1 written, 0 in stories, 1 askable (ahūn) | one-word: 1 written, 0 in stories, 1 askable (ahūn) |
| `lexeme:pl|after.class=pl-te` | one-word: 1 written, 0 in stories, 1 askable (deo) | one-word: 1 written, 0 in stories, 1 askable (deo) |
| `lexeme:pl|else` | sentences: 1 written, 0 in stories, 68 askable (amban) | sentences: 1 written, 0 in stories, 68 askable (amban) |
| `lexeme:prf|after.class=ka` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:prf|after.class=ke` | one-word: 1 written, 0 in stories, 1 askable (jembi) | one-word: 1 written, 0 in stories, 1 askable (jembi) |
| `lexeme:prf|after.class=ko` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:prf|after.class=o` | sentences: 1 written, 1 in stories, 2 askable (ombi) | sentences: 1 written, 1 in stories, 2 askable (ombi) |

## mr

- Allomorphs chosen by: grammar 39, lemma ending 24, class 18, elsewhere 14, sound 4
- Spell statements naming no atom (one rule per text): mr-Latn/transcription

### mr allomorphs short of two words (49)

| atom | main | closed-first |
|---|---|---|
| `lexeme:1sg|after.endsIn={V};after.feats.Tense=Fut` | sentences: 1 written, 0 in stories, 9 askable (ja) | ok: 2 written, 0 in stories, 9 askable (ja, ye) |
| `lexeme:2pl|after.feats.Tense=Fut` | sentences: 1 written, 0 in stories, 35 askable (ye) | sentences: 1 written, 0 in stories, 35 askable (ye) |
| `lexeme:2pl|after.feats.Tense=Past` | sentences: 1 written, 0 in stories, 36 askable (ye) | sentences: 1 written, 0 in stories, 36 askable (ye) |
| `lexeme:3pl|after.feats.Gender=Fem;after.feats.Tense=Past` | sentences: 1 written, 0 in stories, 36 askable (ja) | sentences: 1 written, 0 in stories, 36 askable (ja) |
| `lexeme:3sg|after.feats.Gender=Neut` | sentences: 1 written, 0 in stories, 36 askable (avad) | sentences: 1 written, 0 in stories, 36 askable (avad) |
| `lexeme:dir.pl|after.class=i-plural;after.pos=NOUN` | sentences: 1 written, 0 in stories, 2 askable (bahin) | ok: 2 written, 0 in stories, 2 askable (bahin, maitrin) |
| `lexeme:dir.pl|after.class=mass;after.pos=NOUN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.pl|after.feats.Gender=Fem;after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.pl|after.feats.Gender=Fem;after.pos=DET` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.pl|after.feats.Gender=Masc;after.pos=ADJ` | sentences: 1 written, 0 in stories, 19 askable (hava) | sentences: 1 written, 0 in stories, 19 askable (hava) |
| `lexeme:dir.pl|after.feats.Gender=Neut;after.pos=ADJ` | sentences: 1 written, 1 in stories, 19 askable (hava) | sentences: 1 written, 1 in stories, 19 askable (hava) |
| `lexeme:dir.pl|after.feats.Gender=Neut;after.pos=DET` | sentences: 0 written, 0 in stories, 6 askable | sentences: 1 written, 0 in stories, 10 askable (maza) |
| `lexeme:dir.pl|after.own.Gender=Fem;after.pos=NOUN` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 3 askable |
| `lexeme:dir.pl|after.own.Gender=Fem;after.pos=NOUN;base.endsIn=ā` | sentences: 0 written, 0 in stories, 4 askable | sentences: 1 written, 0 in stories, 4 askable (shikshika) |
| `lexeme:dir.pl|after.own.Gender=Masc;after.pos=NOUN;base.endsIn={C}ī` | one-word: 1 written, 0 in stories, 1 askable (vidyarthi) | one-word: 1 written, 0 in stories, 1 askable (vidyarthi) |
| `lexeme:dir.pl|after.own.Gender=Neut;after.pos=NOUN;base.endsIn={C}ī` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.pl|after.own.Gender=Neut;after.pos=NOUN;base.endsIn=ā` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:dir.sg|after.feats.Gender=Fem;after.pos=ADJ` | sentences: 1 written, 0 in stories, 19 askable (motha) | sentences: 1 written, 0 in stories, 19 askable (motha) |
| `lexeme:dir.sg|after.feats.Gender=Fem;after.pos=DET` | sentences: 1 written, 1 in stories, 6 askable (maza) | ok: 3 written, 1 in stories, 10 askable (kasa, maza, tumca) |
| `lexeme:dir.sg|after.pos=PROPN;base.endsIn={C}e` | one-word: 1 written, 0 in stories, 1 askable (pune) | one-word: 1 written, 0 in stories, 1 askable (pune) |
| `lexeme:fut|after.class=present-only` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:obl.pl|after.class=i-plural;after.pos=NOUN` | sentences: 0 written, 0 in stories, 2 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:obl.pl|after.class=invariable` | sentences: 1 written, 0 in stories, 6 askable (baba) | sentences: 1 written, 0 in stories, 6 askable (baba) |
| `lexeme:obl.pl|after.class=invariable;base.endsIn={C}` | sentences: 0 written, 0 in stories, 2 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:obl.pl|after.class=mass;after.pos=NOUN` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:obl.pl|after.own.Gender=Fem;after.pos=NOUN;base.endsIn=ā` | sentences: 0 written, 0 in stories, 4 askable | sentences: 0 written, 0 in stories, 4 askable |
| `lexeme:obl.pl|after.own.Gender=Masc;after.pos=NOUN;base.endsIn=ā` | sentences: 1 written, 1 in stories, 5 askable (rupaya) | sentences: 1 written, 1 in stories, 5 askable (rupaya) |
| `lexeme:obl.pl|after.own.Gender=Neut;after.pos=NOUN;base.endsIn=ā` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:obl.pl|after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:obl.pl|after.pos=DET` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:obl.pl|after.pos=NOUN;base.endsIn=e` | sentences: 0 written, 0 in stories, 2 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:obl.pl|after.pos=NOUN;base.endsIn={C}ī` | sentences: 1 written, 0 in stories, 8 askable (khurci) | ok: 2 written, 0 in stories, 8 askable (khurci, vidyarthi) |
| `lexeme:obl.pl|else` | sentences: 1 written, 0 in stories, 32 askable (mitra) | ok: 2 written, 0 in stories, 32 askable (mitra, shikshak) |
| `lexeme:obl.sg|after.class=i-plural;after.pos=NOUN` | sentences: 0 written, 0 in stories, 2 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:obl.sg|after.class=place;after.pos=PROPN` | one-word: 1 written, 0 in stories, 1 askable (bharat) | one-word: 1 written, 0 in stories, 1 askable (bharat) |
| `lexeme:obl.sg|after.own.Gender=Fem;after.pos=NOUN` | sentences: 1 written, 0 in stories, 5 askable (bag) | sentences: 1 written, 0 in stories, 5 askable (bag) |
| `lexeme:obl.sg|after.own.Gender=Fem;after.pos=NOUN;base.endsIn=ā` | sentences: 1 written, 1 in stories, 4 askable (shala) | sentences: 1 written, 1 in stories, 4 askable (shala) |
| `lexeme:obl.sg|after.own.Gender=Masc;after.pos=NOUN;base.endsIn={C}ī` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:obl.sg|after.own.Gender=Masc;after.pos=NOUN;base.endsIn=ā` | sentences: 0 written, 0 in stories, 5 askable | sentences: 0 written, 0 in stories, 5 askable |
| `lexeme:obl.sg|after.own.Gender=Neut;after.pos=NOUN;base.endsIn={C}ī` | one-word: 0 written, 0 in stories, 1 askable | one-word: 0 written, 0 in stories, 1 askable |
| `lexeme:obl.sg|after.own.Gender=Neut;after.pos=NOUN;base.endsIn=ā` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:obl.sg|after.pos=ADJ` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |
| `lexeme:obl.sg|after.pos=NOUN;base.endsIn=e` | sentences: 0 written, 0 in stories, 2 askable | sentences: 0 written, 0 in stories, 2 askable |
| `lexeme:obl.sg|after.pos=PROPN;base.endsIn={C}e` | one-word: 1 written, 1 in stories, 1 askable (pune) | one-word: 1 written, 1 in stories, 1 askable (pune) |
| `lexeme:pst|after.class=copula` | one-word: 1 written, 1 in stories, 1 askable (as) | one-word: 1 written, 1 in stories, 1 askable (as) |
| `lexeme:pst|after.class=past-i` | sentences: 1 written, 1 in stories, 2 askable (pah) | sentences: 1 written, 1 in stories, 2 askable (pah) |
| `lexeme:pst|after.class=past-it` | one-word: 1 written, 0 in stories, 1 askable (sang) | one-word: 1 written, 0 in stories, 1 askable (sang) |
| `lexeme:pst|after.class=past-t` | one-word: 1 written, 1 in stories, 1 askable (ghe) | one-word: 1 written, 1 in stories, 1 askable (ghe) |
| `lexeme:pst|after.class=present-only` | no-word: 0 written, 0 in stories, 0 askable | no-word: 0 written, 0 in stories, 0 askable |

### mr rules short of two words (8)

| atom | main | closed-first |
|---|---|---|
| `rule:mr-eyelash|r` | – | one-word: 0 written, 0 in stories, 1 askable |
| `rule:mr-helping-i|i` | one-word: 1 written, 0 in stories, 1 askable (lih) | one-word: 1 written, 0 in stories, 1 askable (lih) |
| `rule:mr-palatal|i` | – | one-word: 1 written, 0 in stories, 1 askable (kasa) |
| `rule:mr-palatal|s` | one-word: 0 written, 0 in stories, 1 askable | sentences: 0 written, 0 in stories, 2 askable |
| `rule:mr-shortening|i` | sentences: 1 written, 0 in stories, 2 askable (bahin) | ok: 2 written, 0 in stories, 2 askable (bahin, maitrin) |
| `rule:mr-vowels|vuc` | one-word: 1 written, 0 in stories, 1 askable (paus) | one-word: 1 written, 0 in stories, 1 askable (paus) |
| `rule:mr-vowels|w` | sentences: 0 written, 0 in stories, 2 askable | sentences: 1 written, 0 in stories, 2 askable (bhau) |
| `rule:mr-vowels|y` | one-word: 1 written, 1 in stories, 1 askable (rupaya) | one-word: 1 written, 1 in stories, 1 askable (rupaya) |

### mr spells short of two words (5)

| atom | main | closed-first |
|---|---|---|
| `spell:mr-Deva/standard|find=(ai|au|[aāiīuūeoṛêô]);after=[aāiīuūeoṛêôअ-औॲ]:e` | sentences: 0 written, 0 in stories, 2 askable | sentences: 0 written, 0 in stories, 2 askable |
| `spell:mr-Deva/standard|find=(ai|au|[aāiīuūeoṛêô]);after=[aāiīuūeoṛêôअ-औॲ]:ā` | sentences: 0 written, 0 in stories, 3 askable | sentences: 0 written, 0 in stories, 3 askable |
| `spell:mr-Deva/standard|find=(ai|au|[aāiīuūeoṛêô]);at=start:ai` | one-word: 1 written, 0 in stories, 1 askable (aik) | one-word: 1 written, 0 in stories, 1 askable (aik) |
| `spell:mr-Deva/standard|find=(ai|au|[aāiīuūeoṛêô]);at=start:ô` | one-word: 1 written, 0 in stories, 1 askable (ophis) | one-word: 1 written, 0 in stories, 1 askable (ophis) |
| `spell:mr-Deva/standard|find=(ai|au|[āiīuūeoṛêô]);after=[क-ह]:ô` | one-word: 1 written, 0 in stories, 1 askable (kophi) | one-word: 1 written, 0 in stories, 1 askable (kophi) |

## yue

- no paradigm cells: askable allomorphs and rules are not counted
- Spell statements naming no atom (one rule per text): yue-Hant-HK/standard, yue-Latn/jyutping
- jyutping: 14 ruby bases read more than one way (each reading the lexeme's own, §5)
- characters: 21 ruby bases read more than one way (each reading the lexeme's own, §5)

## lzh

- no paradigm cells: askable allomorphs and rules are not counted
- Spell statements naming no atom (one rule per text): lzh-Hant/standard
- pinyin: 9 ruby bases read more than one way (each reading the lexeme's own, §5)
- jyutping: 10 ruby bases read more than one way (each reading the lexeme's own, §5)
- baxter: 10 ruby bases read more than one way (each reading the lexeme's own, §5)

## tok

- no paradigm cells: askable allomorphs and rules are not counted
- Spell statements naming no atom (one rule per text): tok-Latn/standard

