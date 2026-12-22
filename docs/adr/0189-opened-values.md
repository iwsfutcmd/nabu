# 0189. A value a dependent opens on its head (`opens`)

- Status: Proposed
- Date: 2026-12-21
- Amends: [0171](0171-composed-sentences.md) (accept sets by rule, core `phraseVariants`)
- Issue: #505 (and the learner's report #511)

## Context

After a cardinal a Chaghatay noun "is usually in the singular"; its plural stresses that they are many (Eckmann 1966
§94), and a subject with a numeral takes a singular or a plural predicate. *There are not nine horses* says nothing of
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
- Whether a duration's plural (*qirq künlär*) should be accepted is the reviewer's to say; it is one `lacks` away.
- Vectors: conformance/realise-chg-phrases.json, `phrase-variants/chg/numeral*`.
