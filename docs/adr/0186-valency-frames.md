# 0186. Valency frames: grammatical valency blocks a swap, semantic classes only mark it

- Status: Accepted (the owner, 2026-12-22,
  [#552](https://github.com/iwsfutcmd/nabu/issues/552#issuecomment-7967359776): "Accept … 0186 …")
- Date: 2026-12-20
- Amends: [0171](0171-composed-sentences.md) (its amendment of 2026-12-14, `lexicalSwaps`: another lexeme in a noun's
  place wherever core `putsAt` accepts it; and CLAUDE.md's "never list verbs until the rules state valency")
- Issue: #161 (飲隻雞啦 "drink a chicken!", 聽日可能會落日 "tomorrow it may rain suns")
- The owner's ruling of 2026-12-20 on #161: "verb valency classes [...] Nouns carry semantic classes (person, animal,
  food, drink, place, time, weather...). These are lexicon data, drafted as REVIEW, with the class inventory in language
  data, never in code. Verbs and predicates state which classes they take in each relation [...] Core decides
  (`putsAt`), never Python." Revised the same day: "be lenient. Absurd is fine, ungrammatical is not. [...] Grammatical
  valency blocks a swap. A swap must keep the clause grammatical: the arguments a verb requires, its case or adposition
  government, and agreement (already done by the merge). [...] Semantic classes only mark. [...] A composed sentence
  whose noun is outside the class its head expects is shipped and marked as known to be absurd. [...] The mark needs a
  field on the composed sentence (schemas/, regenerate) and a UI treatment with an MF2 message."

## Context

A lexical swap puts another noun of the same part of speech, values of its own and another meaning in a noun's place,
where the merge takes it. Nothing asked what the noun's head takes. The merge already keeps agreement and case (a word
keeps its case lexeme); what it could not see was what a verb or predicate takes in each relation, nor whether a
sentence makes sense. Tokens record `head` and `rel` only where agreement or government needs them, so a verb's object
(飲 → 雞) had no relation at all.

## Decision

**A lexeme's frame** (lexicon `frame`, REVIEW): what a head (a verb, a predicate, an adposition) takes, by UD relation.
Each slot may state:

- `pos`: the parts of speech that stand in it; `at`: before or after the head;
- `has` and `lacks`: values of its own the word in it must have, or must not (grammatical: es's personal *a*, a
  language's animacy, a plurale tantum);
- `required`: the clause is ungrammatical without it (*The man sent.);
- `expects`: the semantic classes that make sense in it (飲's object: drink; 落's: weather).

**A noun's semantic classes** (lexicon `semantic`, REVIEW), from the language's inventory (language.yaml
`semanticClasses`, each with a gloss; a class it does not declare, in an entry or a frame, is the lint
`lexicon.undeclared`). An entry states its classes; nothing derives them.

Core (packages/core/src/lexicon/phrase.ts), never Python:

- **A frame licenses a relation.** A word stands in a relation its head's frame states (in its `pos` and at its `at`),
  merging nothing, where its own part of speech's `on` states none: 雞 is 飲's `obj`. `realisePhrase` reads it.
- **`findHeads` finds arguments.** A word no merge evidence attaches (no head marks it, no head lists it) attaches to the
  one head whose frame has a slot it fits, as the merge's evidence does; two such words for one slot, or one word for two
  heads, are unsettled (stated on tokens where it matters).
- **`frameFindings(lang, words)`**: for each word with a frame, its required slots no word fills (grammatical), each
  dependent in a slot whose `has` or `lacks` it breaks (grammatical), and each dependent with semantic classes none of
  which its slot `expects` (absurd). A slot with no `expects`, or a word with no classes, says nothing of sense.
- **`putsAt` and `swapsAt`** refuse a swap that adds a grammatical finding the phrase did not have, and mark one that adds
  an absurd finding (`PhraseSwap.absurd`). Only what the swap adds counts: a finding of the authored sentence (a
  relation the course never stated, an author's own odd sentence) is the author's.

The composer (pipeline/src/nabu/compose.py) carries the mark into the composed sentence's `absurd` (bundle; core
`Transform.absurd`, `ComposeGloss.absurd`); the card says, once answered, that the sentence is deliberately silly
(`player.composed.absurd`). A release keeps absurd swaps as any other lexical swap; a reviewer of the read sample
(ADR 0184) rejects only an ungrammatical one.

Data: yue states its classes and frames first (the issue's examples; REVIEW), with vectors in
packages/katantra/vectors/realise-yue-phrases.json. The other courses with `lexicalSwaps` (chg, bar, fa, jv, lzh, mnc, tok, uz, es,
grc, hbo, mr, sk, apc) are drafted course by course (issue filed); until a course states them its swaps are as before.
mr's `Subcat: Tran` becomes a frame (an `obj` slot) when mr's are drafted, its `phrase` conditions reading the frame.

## Consequences

- Absurd swaps ship, marked; only ungrammatical ones are kept out, by the rules, never by a list in code.
- A frame is per lexeme, so a verb's frames are as many as its uses; one lexeme of two valencies (yue 落 fall of rain,
  go down) states the slots of both, and `expects` lists the classes of both.
- Adding a frame can attach arguments where nothing did, so a course's phrase variants and gates are recomputed with
  them (`nabu variants`, `nabu gates`).
