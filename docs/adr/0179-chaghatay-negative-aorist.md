# 0179. Chaghatay: the aorist's negative is the negative and the aorist

- Status: Proposed
- Date: 2026-12-18
- Amends: [0128](0128-chaghatay.md) (its 2026-11-24 note: "The aorist's negative -mas stays one lexeme, `aor-neg`")
- Builds on [0158](0158-morphology-is-merging-lexemes.md) (every value a word has is brought by one lexeme) and
  [0159](0159-learning-merged-lexemes.md) (what is learned is lexemes).
- The owner, 2026-12-18, of `lexeme:aor-neg`: "Can this be broken down further?", and "Sure" to doing it.

## Context

chg wrote -mas/-mäs (bilmäs "does not know", bolmas "there is not", bilmäsmän "I do not know") as one lexeme,
`aor-neg`, bringing Polarity=Neg, Aspect=Hab, Tense=Pres and VerbForm=Fin together. The aorist (`aor`, -ur/-ar) was
barred from the negative (`on.lacks: [Polarity]`) because "no aorist -r is in it". So the negative was brought by two
lexemes, `neg` (-ma-, as in barmadi) and `aor-neg`, and a learner who knew both -ma- and the aorist met -mas as
something new.

The 2026-11-24 note split the present-future's negative (-may) the same way: -ma- and the present's -y.

## Decision

-mas is `neg` (-ma-/-mä-) and the aorist with its form after the negative, -s: bil-mä-s. This is how Turkic grammars
analyse the negative aorist (-mA-z, whose -z is the aorist's form after the negative); Chaghatay writes and says it -s,
and keeps it before a person ending (bilmäsmän, ičmäsmiz).

- `lexeme:aor` takes an allomorph `{form: s, after: {with: [lexeme:neg]}}` first, and loses `lacks: [Polarity]`.
  No new mechanism: chg's -sizlär and apc's -iki are allomorphs chosen by another lexeme of the word.
- `lexeme:aor-neg` is removed. Its 24 tokens write `{neg, ما}` and `{aor, س}`. The alias table sends the old KC id
  `form:aor-neg` to `lexeme:aor`. A log already in the lexical model keeps cards for `aor-neg`, which no card asks
  again (as with `pres-neg`).
- Main track: unit 3's lesson "better" introduces `neg` where it introduced `aor-neg` (bolmas, its sentences); unit
  5's lesson "not" reinforces it. Closed-first: unit 10 introduces only `aor` (cf04 teaches `neg`).
- The new branch, `lexeme:aor|after.with=lexeme:neg`, is a part of its own (a memory under the aorist, ADR 0159) and
  takes over `aor-neg`'s gates: the gate analysis lists it over the same sentences.
- emäs "is not" stays a lexeme of its own (the old verb e- is not taught as a stem); making it a composite of e-,
  -mä- and -s is left open.

## Consequences

- No new card asks for -mas as a unit: it is credited as -ma- and the aorist's -s, each where the prompt decides it.
- `nabu parity` for chg is unchanged; the compile's diagnostics differ only by the renamed part.
- REVIEW: the allomorph cites Schluessel 10.7.1 (p. 80).
