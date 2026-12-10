# The gate: what the reserve pools must hold (ADR 0173, step 1)

2026-12-10. `cd pipeline && uv run nabu gates ../courses/<id> [--verbose]` (pipeline/src/nabu/gates.py), over the
atoms report (`nabu atoms`). Report only: nothing changed in a course.

## How it counts

A gate tests one target, every other part of its sentence learned, and a pass shows the sentence, so each pass uses
one sentence up for that learner. A track's pool holds at least one sentence per target, per direction (production
and understanding: chg and uz ask both), per pass (`GATE.passes`, 1).

- **Rule atoms**: an allomorph of a bound lexeme, a rule's branch, a spelling rule's or a reading's atom, wherever the
  track can teach it. Its gate needs a **new host**: a word the track's paradigms take the atom on that no lesson or
  story writes with it.
- **Lexeme atoms** (ADR 0173 §5): each lexeme the track introduces (zeros and bound lexemes with allomorphs left out)
  and a base's own allomorphs. No new host needed, only a sentence never seen.

## The numbers

| course | track | lesson sentences now | rule atoms | lexemes | own allomorphs | pool, at least |
|---|---|---:|---:|---:|---:|---:|
| chg | main | 705 | 153 (71 readings) | 462 | 6 | 1,242 |
| chg | closed-first | 447 | 132 (53 readings) | 244 | 6 | 764 |
| uz | main | 343 | 33 | 234 | 0 | 534 |
| uz | closed-first | 370 | 41 | 259 | 0 | 600 |

The pools are 1.6 to 1.8 times the lessons, and three quarters of the targets are lexemes: chg's main track gates 190
nouns, 60 adjectives, 59 verbs, 42 names, 35 single-form affixes; uz's main 88 nouns, 27 verbs, 24 adjectives, 16
names.

By kind (sentences, both directions):

| course | track | morphology (allomorphs, rule branches) | spelling | readings | lexemes (and their own allomorphs) |
|---|---|---:|---:|---:|---:|
| chg | main | 74 (26 + 11 atoms) | 90 | 142 | 936 (462 + 6) |
| chg | closed-first | 74 (26 + 11) | 84 | 106 | 500 (244 + 6) |
| uz | main | 58 (26 + 3) | 8 | 0 | 468 (234) |
| uz | closed-first | 74 (34 + 3) | 8 | 0 | 518 (259) |

## What it finds

1. **Lexemes are the pool's bulk.** A sentence per lexeme and direction is 924 of chg's 1,242. Written by hand it is
   more than the course's lessons; it is where the composer would pay (ADR 0171: a composer that swaps a word for
   another of its class, with the English made with it, gives a gate sentence per lexeme from each lesson sentence).
2. **Spelling and reading atoms have no new host, by construction.** Every word a track introduces is written in its
   lessons, so a spelling atom inside a stem (chg's ā written ا, a short vowel left unwritten; uz-Cyrl е and э) is
   always one the learner has seen on that word: knowing it there is memory of the word, not a rule applied. A new
   site is only in an ending (a form never seen) or a word never seen. 24 spelling atoms on each chg track, 4 on each
   uz track, and chg's 71 and 53 reading atoms (unmeasured: the report reads readings off tokens only).
3. **Rule atoms short of a new host, which need words** (ADR 0172 §1a):
   - chg: the fleeting vowel, both branches (oǧul, köŋül, both written), the fleeting n's three branches on the
     closed-first track (ul, bu, män, sän all written), -ŋizlar's -lar after -siz (both written), -um after a rounded
     vowel and two consonants on the closed-first track (göšt, mulk written; one more on the main track: šükr).
   - uz: the dative's -ka and -qa and the vowel drop have one new host each (mushuk, qirgʻoq, shahar).
4. **Some are a word's own, not a rule's** (ADR 0173 §5): su's fleeting y (only su has ẏ); uz's accusative and
   genitive after men and sen (menni, mening: stated on the case affixes, on two hosts only, men and sen). Restated
   as the pronouns' own allomorphs, they are lexeme atoms and need no new host.

## The owner's answers (2026-12-10)

- Spelling and reading in the gate: not thought through yet. The first pools gate morphology and lexemes.
- Lexemes not gated where a gate makes no sense, kept to a minimum.
- Write the pools by hand first.

## The questions as asked

- **Spelling atoms in a stem** (finding 2): gate them only where the site is in an ending (a new form of a known word),
  and count a stem's spelling as its lexeme's (gated with the lexeme)? Or should a spelling gate use a word the learner
  has never seen written, learned some other way (heard: not in chg, which has no audio)?
- **Which lexemes are gated**: every one, names and interjections included, or the ones a sentence can test on their
  own (a name's gate is its spelling)?
- **The composer for lexeme gates** (finding 1): build it next, or write the pools by hand first for chg?
