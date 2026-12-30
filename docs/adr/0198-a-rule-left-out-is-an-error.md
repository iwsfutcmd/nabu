# 0198. A rule left out is an error, never a typo

- Status: Proposed
- Date: 2026-12-30
- Amends: [0148](0148-projections-and-misses.md) (what a slip is, and a label more: `rule`)
- Builds on: [0172](0172-the-gate.md) §4 (a word's rivals, which the build cards ask)

## Context

A typo is a difference inside the typo budget: one letter wrong in a word of five or more. But a learner who does not know a
rule is often wrong by one letter too. אלהימ for אלהים was accepted as a typo, and so were 178 more of the 383 words of the
Hebrew course that end in a final letter; the other 204, shorter, were refused. Which it was depended on nothing but the
length of the word: so with Uzbek *mushukim* for *mushugim*.

The owner, 2026-12-30 ([#780](https://github.com/iwsfutcmd/nabu/issues/780)): "if a potential answer could have been the result
of the user not applying a rule they should have, it's an error, not a typo". And, asked:

- "Hebrew should be stored without final forms, and they should be generated via rules."
- "A final letter within a word might be a typo, under normal typo rules."
- "Yes, skipping a rule is an error, regardless of whether it's taught."

## Decision

1. **The rules say what leaving one out gives.** The engine writes a word with one of its rules left out: a rewrite of its form
   (`realise-token`, `rivals`, which it had) or a rule of its orthography that says where it applies (`spell`, `rivals`). A letter
   written one way everywhere is the alphabet, not a rule.
2. **The compiler ships them** with each word the course writes, by orthography (the lexicon's `skipped`: word, form, rule).
   Not one that is a spelling of the word itself or that the course writes of the same lexemes, nor one with a character the orthography
   does not have. Taught or not makes no difference.
3. **The grader reads them before the typo budget.** An answer's word that is one gets the label `rule` and makes the answer
   `WRONG_WORD`; the judge is not asked, since such a form is none of the language's. What the profile's policies accept
   (a missing accent, a free spelling) is still accepted, and a word that is a real word or form of the course is still that word.
   A script that writes no spaces gives a run of words as one unit; it is read as the course's words, each as it is or with a
   rule left out (Javanese script: 949 such answers were typos).
4. **Feedback says so**: "The right word, but one of its rules was left out: אדם, not אדמ." Credit misses the word's spelling, where it has
   one to learn (ADR 0148), if the rule is the orthography's; else its form.
5. **What no rule explains is a typo as before**: a final letter inside a word, a letter swapped or doubled.

## Not decided here

- **Another ending in place of the right one** (a rival that is a choice, not a rule left out) is not listed. A real form is already
  caught; a form that exists nowhere (*mushukga* is a rule, *casaes* a choice) keeps the typo budget.
- **Words the course does not write** (a composed sentence's, a paradigm's) have no list, so their slips are typos as before.
- **A run written without spaces with a rule left out in one word and a typo in another** keeps the typo budget.
- **Teaching and testing the final letters.** They are a rule of the spelling now, but in the letters a learner types it is no atom (ADR
  0172): an atom is a place where two rules of a statement compete, and this one competes only with being left out. That is its own change.

## Consequences

- The bundle format is 26.
- An answer accepted before may be refused now. A learner's log keeps the outcome it had.
