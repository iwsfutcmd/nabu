# 0188. A dependent its head must have (`required`)

- Status: Accepted (the owner, 2026-12-22,
  [#552](https://github.com/iwsfutcmd/nabu/issues/552#issuecomment-7967359776): "Accept … 0188 …")
- Date: 2026-12-21
- Amends: [0187](0187-predicate-agrees-with-controller.md) (a role reads its conditions off its head's `controller`)
- Issue: #475 (sk *ja som bola*, never *ja bola*)

## Context

A Slovak past is the -l form; a first or second person adds the auxiliary som, si, sme, ste, a third person has none
(*ja som bola*, *ona bola*; Mistrík 1988 p. 133, Naughton 2012 p. 90). The auxiliary is a token of its own, stated `aux`
of the -l form. Nothing said that it goes with the subject's person, so a subject swap (ADR 0171) would have made *Ja
tam bola* from *Ona tam bola* and *Ona som tam bola* from *Ja som tam bola*. Those were kept out only because the merge
refuses a value the old pronoun's token had chosen, an accident that also makes wrong sentences in es (#478).

## Decision

A phrase role's `on` (or one of its `or` alternatives) that names a `rel` and a `controller` may be **`required: true`**:
a head its conditions hold of, read with the head's dependent by `controller`, must have a word of that part of speech
by that relation. Core `realisePhrase` refuses the phrase otherwise (error `required`, the head and the relation). A
head with no dependent by `controller`, its subject left out, is asked nothing.

It is the `required` of a verb's `frame` (ADR 0186), asked by what the head and its subject are and not by the head's
lexeme. The merge refuses the phrase and does not add the word: where an enclitic would stand is word order, which the
merge does not decide.

sk's auxiliary (REVIEW): `controller: nsubj`, `has: {Tense: Past, Person: '1,2'}`, `agrees: [Person, Number]`,
`required: true`. The tense is the verb's, since a pronoun leaves it open (ADR 0187), the person the subject's. A second
alternative takes the auxiliary where no subject is written (`lacks: [Person]`).

## Consequences

- *Ja som bola* swaps to *ty si bola*, *my sme boli*, *vy ste boli*, the auxiliary remade by its agreement, and never
  to a third person; *ona bola* swaps only to a third person.
- A swap that would need the auxiliary added or taken away is not made.
- Compiling a course checks its tokens, not its phrases, so a line that leaves the auxiliary out is not reported; the
  composer passes over a line core refuses. No line of sk lacks it (3,247 forms put through `realisePhrase`).
- One story line was refused, rightly: *Ahoj, Lucka! Kde si bola cez víkend?* had Lucka found as the subject. Its
  token now says `vocative`, a role sk's nouns and names take in the nominative, marking nothing (REVIEW).
- The conditional (*čítal by som*) is the same: som there is `aux` of the -l form too.
- Vectors: packages/katantra/vectors/realise-sk-phrases.json, `auxiliary/*` and `phrase-swaps/sk/*`.
