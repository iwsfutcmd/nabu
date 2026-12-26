# 0179. Chaghatay: the aorist's negative is the negative and the aorist; the collective -äw; andaq, näččä and munčä; the narrative's -tur

- Status: Accepted (the owner, 2026-12-22,
  [#552](https://github.com/iwsfutcmd/nabu/issues/552#issuecomment-7967359776): "Accept … 0179 …")
- Date: 2026-12-18
- Amends: [0128](0128-chaghatay.md) (its 2026-11-24 note: "The aorist's negative -mas stays one lexeme, `aor-neg`")
- Builds on [0158](0158-morphology-is-merging-lexemes.md) (every value a word has is brought by one lexeme) and
  [0159](0159-learning-merged-lexemes.md) (what is learned is lexemes).
- The owner, 2026-12-18, of `lexeme:aor-neg`: "Can this be broken down further?", and "Sure" to doing it; the same
  question of `paytakht`, `ikkawlan`, `agarcha`, `let`, `andaq`, `nachcha`, `narr` (its -tur: "present-future") and `munca` ("Yep" to [bu, ca]), with "just throw these all in the same PR"; of munčä's and qančä's ä, 2026-12-19:
  "let's just do what Schluessel does here".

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

## The collective -äw (ikkäwlän, biräw)

ikkäwlän "the two of them together" is ikki "two", the collective -äw (ikkäw "the two together") and bilän "with",
written as one word as -län; biräw "someone" is bir "one" and the same -äw.

- `lexeme:coll` is a derivational head (`takes: [NUM], makes: NUM`), not closed (language.yaml `closed.except`,
  beside the ordinal -inči). REVIEW: Schluessel Gl. 200.
- `lexeme:ikkaw` is `[ikki, coll]`; `lexeme:ikkawlan` is `[ikkaw, bila]`, a compound written as one word that stores
  its form and part of speech (ADR 0170: no head says how its words join). A flat `[ikki, coll, bila]` cannot stand:
  a composite's parts beside its head are the head's base, and -äw takes no postposition.
- `lexeme:biraw` is `[bir, coll]` and keeps its own part of speech and form: "someone" is not "one together".
- No token changes. ikkäw is written in no sentence of the course; it is taught through ikkäwlän. So
  `track.closed-untaught` now passes over a lexeme that stands inside a composite the track introduces (a general
  rule, in every course: it is taught through that composite, as a function head is through its derivatives).

## The similative -daq (andaq)

andaq "so, like that" is ul "that" in its oblique stem an- (ADR 0167: anda, anča) and -daq "like" (Old Turkic
-tag/-täg). `lexeme:daq` is a derivational head (`takes: [PRON], makes: ADV`), not closed; `lexeme:andaq` is
`[ul, daq]`, its part of speech now the head's, its form stored (the composite's parts give ul+DAq: the oblique stem
is chosen in a token, not in a composite). REVIEW.

## näččä

näččä "how many?; some, several" is ne "what?" and the equative -čä ("as many as what?"), its č doubled. Both are
taught. `lexeme:nachcha` is `[ne, ca]` and stays a lexeme of its own (as biräw does: "some, several" is not its parts'
meaning), storing its part of speech and its form. REVIEW.

munčä "this much" is bu "this" (its stem mun-) and the same -čä, as Schluessel derives it (S 14.12, p. 143: -čä
with šu and bu gives šunčä "in that manner; to that extent" and munčä "in this manner; to this extent"). Its tokens are
bu + ca and `lexeme:munca` is gone. The equative is -čä whatever the stem's vowels, as he writes it (Musulmānčä, and
qatišičä, alǧaničä in 16.5): `ca`'s one allomorph is `čä`, no longer the harmonising `čA`, and the gate sentences'
readings ʿālimča, pādišāhča, atasiča and Turkīča, which the rules had written, are ʿālimčä, pādišāhčä, atasičä and
Turkīčä (the Arabic, a final ه, is the same). qančä stays a lexeme of its own: qan- is not one. REVIEW.

A composite that stores a form its parts do not give (näččä) is never unpacked into its parts where a token lists one
of them beside it (issue #263): core merged the paradigm's equative of näččä as ne + -čä, losing its form, as it
rightly unpacks an apc teen, which stores none (`realiseToken`; packages/katantra/vectors/realise.json
realise/chg/composite/stored-form).

Not broken down: `paytakht` (pāy "foot" + taḫt "throne", a Persian compound borrowed whole, neither part a word of the
course, its meaning not theirs), `let` (-ali "let us": an optative -a- and a 1pl -li would each have this one use,
and -ayin's -ay- does not match; Schluessel teaches it whole) and `agarcha` (Persian agar "if" + če: agar is chg's, če is not; -čä is not the
equative, which takes no conjunction and would not mean "although").

## The narrative past's -tur

`narr` was -iptur whole, its -tur written into the allomorphs (Ŭp̤+tur, Ĭp̤+tur …) and a person after it. Schluessel
(S 11.5, p. 93) gives the narrative past as -ip and -tur; the -tur is the present-future's third person -dur
(`p3.dur`), not the copula -dur ("is"), on the owner's choice. `narr` is now -ip (-up, -üp; -p after a vowel), and
`p3.dur` merges onto a verb with Aspect=Perf and Evident=Nfh too, written -tur after -ip (and, free, -dur and ·tur as
the course writes yatipdur and salip·tur). The zero third person `p3` no longer stands on the narrative (`lacks:
[Aspect]` on its Nfh branch), so the third person there is always heard. Other persons follow -ip directly (tapipsän,
baripmän); kiriptursän and boluptursän, which keep -tur before -sän, stay free allomorphs of `narr` (Ĭp̤+tur,
Ŭp̤+tur). 31 tokens now list `narr` + `p3.dur` (saliptur is سال + یب + تور, as the rules split it). REVIEW.

## Consequences

- No new card asks for -mas as a unit: it is credited as -ma- and the aorist's -s, each where the prompt decides it.
- `nabu parity` for chg: the -mas split changes nothing; after the -tur split each gate pool must hold two more sentences
  (main 410, closed-first 448; the pools hold 436 and 455), and the composer swaps a narrative's subject to
  baripmän, baripsän, baripmiz (before, bariptur+män). The compile's diagnostics differ only by renamed and new branch
  parts (`p3.dur|after.with=lexeme:narr`).
- REVIEW: the allomorph cites Schluessel 10.7.1 (p. 80).
