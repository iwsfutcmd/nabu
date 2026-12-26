# 0183. The composer's binding guard is the first person's, by person alone

- Status: Proposed. Not accepted yet (the owner, 2026-12-22, #552: "this needs more analysis. Anaphora/reflexives/deixis
  is really complicated, and the rules are tough. Let's do a deep-dive on how we actually want to handle this"): [#601](https://github.com/iwsfutcmd/nabu/issues/601).
  Built, and left as built meanwhile
- Date: 2026-12-20
- Amends: [0171](0171-composed-sentences.md) (the fix of issue #104: "`swapsAt` puts in no first or second person
  (UD Person 1, 2) of the person and number of a personal pronoun no head marks in the phrase"; and its amendment of
  2026-12-17, issue #118, which keeps that test inside the swapped word's clause)
- Issue: #307 (mr *मी तुला उद्या सांगेन* → *तुम्ही तुला उद्या सांगाल*; chg *män sän učun kälämän* → *siz sän učun
  kälürsiz*)
- The owner, 2026-12-20, on #307: "the binding guard is gated on the 1st person only, and keyed on person alone."
  "1st person: refuse a subject swap onto the 1st person whenever the clause has an unmarked 1st-person pronoun, in
  either number. The speaker is one person, so 'we' always includes 'me': *we will tell me* and *I will tell us* are
  refused." "2nd person: no guard. A 2nd-person subject may take a 2nd-person object in any number, because they can be
  different addressees: 'You (pointing at someone) hit you (pointing at someone else).'" Same-number second person,
  which #104 refused (*sän sän üčün*), is allowed too.

## Context

ADR 0171's fix of #104 refused a subject swap onto a first or second person whose person *and number* a personal
pronoun stood in, unmarked by any head, in the clause: the subject would be that pronoun's antecedent, and the language
wants a reflexive there (*sän özüŋ učun*), which the merge does not make. Keyed on number as well, it let *we* in beside
*me* (*we will tell me*), though the speaker is always among *we*; and it refused *you … you*, though two addressees
can be meant.

## Decision

Core `swapsAt` (packages/core/src/lexicon/phrase.ts) puts in no **first person**, in either number, where a first-person
personal pronoun (UD PronType=Prs, Person=1) no head marks stands in the swapped word's binding domain (its clause, by
the language's `binding` and `clause` statements; unstated, the phrase), unless the base was a first person already
(the coreference is then the author's, as ADR 0171 had it). The test reads Person alone, never Number.

A **second person** is never refused for binding: a composed line with a second-person subject and object takes the
reading with different addressees. Where the language wants a reflexive for the same addressee (chg *özüŋ učun*), the
authored sentence still has it. A third person was never refused (*ular ular bilä kätädurlar*). The rest of ADR 0171
stands: a phrase with a reflexive is not swapped; a clitic is no free word's stand-in.

## Consequences

- chg's vectors (packages/katantra/vectors/realise-chg-phrases.json, Katantra's tools/notes/chg-phrases.ts; packages/katantra/languages/chg/notes/phrases.md)
  gain the second-person swaps (*sän sän učun käläsän*, *sän alma saŋa bärdiŋ*) and lose the first-person singular
  beside a first-person plural (*män bizgä kälämän*) and the plural beside a singular (*biz alma maŋa bärduq*).
- Composing courses' shipped counts move (chg, mr and any whose sentences have a first- or second-person object): their
  parity records are rewritten (`nabu parity --write`).
- General, for every language; nothing is keyed by course.
