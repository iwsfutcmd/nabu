# 0189. A value a dependent opens on its head (`opens`)

- Status: Accepted (the owner, 2026-12-22,
  [#552](https://github.com/iwsfutcmd/nabu/issues/552#issuecomment-7967359776): "Accept … 0189 …"; "Yep, we need to be
  able to handle this kind of free variation, if it's grammatical in a language.")
- Date: 2026-12-21
- Amends: [0171](0171-composed-sentences.md) (accept sets by rule, core `phraseVariants`)
- Amended: 2026-12-21 (#474, below)
- Issue: #505 (and the learner's report #511), #474

## Context

After a cardinal a Chaghatay noun "is usually in the singular"; its plural stresses that they are many (Eckmann 1966
§54, p. 106), and a subject with a numeral takes a singular or a plural predicate. *There are not nine horses* says nothing of
the stress, so ADR 0085 has the accept set take *toqquz at yoq* and *toqquz atlar yoq*. The variants by rule could only
take away: leave a word out (`drop`) or a value unmarked (`unmarked`).

## Decision

A phrase role's `on` (or one of its `or`) may state **`opens`**: values its host word may also have because of this
word. It opens none of which the word itself has a value (bir, one, is Number=Sing) or the host has one already.

Core `phraseVariants` makes the phrase again with each set of opened values, by the one merge: the lexemes that bring
them are found (`pl`), what agrees follows (*üč kišilär käldilär*), and what may be left out of that phrase is
(*üč kišilär käldi*). `realisePhrase` as the compiler and the composer ask it is unchanged: what the course writes
stays what it wrote.

A phrase role's `lacks` may now name a lexeme of its host (`lexeme:yash`), as a word's could.

chg (REVIEW): `NUM` by `nummod` opens Number=Plur on a noun, but not on a counting word (NounType), on yaš (years of age)
or on yaǧač (a league).

## Consequences

- 141 numeral tokens of chg state their noun; 119 variants joined 117 reverse sets by `nabu variants --write`.
- A new numeral line that states its noun must take the plural (`grading.variant-missing`).
- Whether a duration's plural (*qirq künlär*) should be accepted: it stays accepted. The owner (2026-12-22: "check the
  refs") left it to the references. Eckmann's rule (§54, p. 106) makes no exception for time, though his own examples of
  durations after a numeral are all singular; Schluessel 2018 has a plural of "year" in a reading, after "several", not
  after a numeral. Neither book was found to show the very form, so it is REVIEW; it is one `lacks` away.
- Vectors: packages/katantra/vectors/realise-chg-phrases.json, `phrase-variants/chg/numeral*`.

## Amendment (#474): other values in place of the plural (`unmarked`'s `as`)

A Levantine plural that names no person has its verb and adjective in the plural or in the feminine singular (Kline 2022,
pp. 11-12; Al-Masri 2015, pp. 105, 140; the owner on #261, 2026-12-20: accept both). `opens` cannot say it: the host has
a value already, the values go together, and the condition is on the noun, not on what it merges onto. `unmarked`, which
already says what a host need not take of a word and where, does: an entry may give, beside `leave`, the values taken
instead (`as`), and a semantic class the word must have or not (`semantic`, `notSemantic`, ADR 0186, as a host may).

- On a host with `marks`, the head takes them (el dafeter mrattabin, mrattabe). On one with `agrees`, the word itself does
  (siyyarat mni7in, siyyarat mni7a), and `where` and the class are read off the word it agrees with.
- `phraseVariants` makes each by the one merge, and each word chooses alone (an adjective in the plural beside a verb in
  the feminine singular is taken: REVIEW).
- A word written with all the values of `as` is right as it is, so `realisePhrase` keeps them, `findHeads` finds its
  subject, and its variants are the plural: the course may write either way.
- apc's nouns of people have the class `person`; a noun with none names no person (REVIEW). No new feature: arb and fa
  store `Animacy`, but in apc a value of its own would also keep a lexical swap from putting a thing in a person's place,
  which the owner allows (#161).
- Vectors: packages/katantra/vectors/realise-apc-phrases.json, `phrase-variants/apc/things*`, `people*`.
