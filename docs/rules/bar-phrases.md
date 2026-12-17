# bar phrases: agreement and government across words (generated)
Written by packages/core/scripts/bar-phrases.ts from lexicons/bar and profiles/bar-Latn.moser.yaml: never by hand.
Merging across words: each phrase is its words joined by their relations (a token's `head` and `rel`). One merge: a word
merges onto its head's phrase as a lexeme merges onto its word, by its part of speech's `on` in language.yaml's
`phrase`. Every ruling here is REVIEW (drafted 2026-12-17, for a native reviewer).

- A subject (`nsubj`) is nominative (`as`) and has its person and number marked on its verb (`marks`): the verb takes
  them, by `mergeFor`, in place of the person ending it was given. A noun or a name heads a third person's phrase
  (`realises: {Person: '3'}`). It stands before or after its verb (V2, questions), so its side is not stated.
- In a copular sentence the subject depends on the copula (sein), whose ending says its person, where UD would hang
  it on the predicate: a departure, as fa's.
- An article (`det`) and an adjective before its noun (`amod`) take the noun's gender, number and case (`agrees`);
  in the plural, number and case alone (di Kinder: the plural shows no gender). The noun marks no case: the article
  does (Weiß 1998, pp. 44–48, for Bavarian as a whole). A predicative adjective (der Wein isch guat) takes none.
- A preposition (`case`) governs its noun's case: its own `Case` (UD's convention for a preposition), which its noun's
  phrase must have (`agrees`). in and af store both (Acc,Dat: where something is, where it goes); a word fits any of a
  value its base stores.
- Fused forms (afn, mitn, geat's) are one token: the article's n is a lexeme of the preposition's word, so it agrees
  with nothing across words.

To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: `#/bar/bar-Latn/moser/phrases/w=*i,nom>2:nsubj *sein,pres,1sg` (words apart by spaces, each
its lexemes apart by commas, the base marked *, then `>head:rel`).

## bin, bisch, isch: sein (to be)

| subject | | the phrase | the verb |
|---|---|---|---|
| i | I | <bdi lang="bar-Latn-IT">i bin</bdi> | **sein** + pres + 1sg |
| du | you (one, familiar) | <bdi lang="bar-Latn-IT">du bisch</bdi> | **sein** + pres + 2sg (in place of 1sg) |
| er | he | <bdi lang="bar-Latn-IT">er isch</bdi> | **sein** + pres + 3sg (in place of 1sg) |
| sie | she | <bdi lang="bar-Latn-IT">sie isch</bdi> | **sein** + pres + 3sg (in place of 1sg) |
| mir | we | <bdi lang="bar-Latn-IT">mir sein</bdi> | **sein** + pres + 1pl (in place of 1sg) |
| es | you (several) | <bdi lang="bar-Latn-IT">es seids</bdi> | **sein** + pres + 2pl (in place of 1sg) |
| sie | they | <bdi lang="bar-Latn-IT">sie sein</bdi> | **sein** + pres + 3pl (in place of 1sg) |
| Sie | you (polite) | <bdi lang="bar-Latn-IT">Sie sein</bdi> | **sein** + pres + 3pl (in place of 1sg) |
| Tatte | dad | <bdi lang="bar-Latn-IT">Tatte isch</bdi> | **sein** + pres + 3sg (in place of 1sg) |
| Kinder | the children | <bdi lang="bar-Latn-IT">Kinder sein</bdi> | **sein** + pres + 3pl (in place of 1sg) |

## hon, hosch, hot: hobm (to have)

| subject | | the phrase | the verb |
|---|---|---|---|
| i | I | <bdi lang="bar-Latn-IT">i hon</bdi> | **hobm** + pres + 1sg |
| du | you (one, familiar) | <bdi lang="bar-Latn-IT">du hosch</bdi> | **hobm** + pres + 2sg (in place of 1sg) |
| er | he | <bdi lang="bar-Latn-IT">er hot</bdi> | **hobm** + pres + 3sg (in place of 1sg) |
| sie | she | <bdi lang="bar-Latn-IT">sie hot</bdi> | **hobm** + pres + 3sg (in place of 1sg) |
| mir | we | <bdi lang="bar-Latn-IT">mir hobm</bdi> | **hobm** + pres + 1pl (in place of 1sg) |
| es | you (several) | <bdi lang="bar-Latn-IT">es hobts</bdi> | **hobm** + pres + 2pl (in place of 1sg) |
| sie | they | <bdi lang="bar-Latn-IT">sie hobm</bdi> | **hobm** + pres + 3pl (in place of 1sg) |
| Sie | you (polite) | <bdi lang="bar-Latn-IT">Sie hobm</bdi> | **hobm** + pres + 3pl (in place of 1sg) |
| Tatte | dad | <bdi lang="bar-Latn-IT">Tatte hot</bdi> | **hobm** + pres + 3sg (in place of 1sg) |
| Kinder | the children | <bdi lang="bar-Latn-IT">Kinder hobm</bdi> | **hobm** + pres + 3pl (in place of 1sg) |

## red, redsch, redt: a regular verb

| subject | | the phrase | the verb |
|---|---|---|---|
| i | I | <bdi lang="bar-Latn-IT">i red</bdi> | **redn** + pres + 1sg |
| du | you (one, familiar) | <bdi lang="bar-Latn-IT">du redsch</bdi> | **redn** + pres + 2sg (in place of 1sg) |
| er | he | <bdi lang="bar-Latn-IT">er redt</bdi> | **redn** + pres + 3sg (in place of 1sg) |
| sie | she | <bdi lang="bar-Latn-IT">sie redt</bdi> | **redn** + pres + 3sg (in place of 1sg) |
| mir | we | <bdi lang="bar-Latn-IT">mir redn</bdi> | **redn** + pres + 1pl (in place of 1sg) |
| es | you (several) | <bdi lang="bar-Latn-IT">es redts</bdi> | **redn** + pres + 2pl (in place of 1sg) |
| sie | they | <bdi lang="bar-Latn-IT">sie redn</bdi> | **redn** + pres + 3pl (in place of 1sg) |
| Sie | you (polite) | <bdi lang="bar-Latn-IT">Sie redn</bdi> | **redn** + pres + 3pl (in place of 1sg) |
| Tatte | dad | <bdi lang="bar-Latn-IT">Tatte redt</bdi> | **redn** + pres + 3sg (in place of 1sg) |
| Kinder | the children | <bdi lang="bar-Latn-IT">Kinder redn</bdi> | **redn** + pres + 3pl (in place of 1sg) |

## wor, worsch: sein's past

| subject | | the phrase | the verb |
|---|---|---|---|
| i | I | <bdi lang="bar-Latn-IT">i wor</bdi> | **sein** + past + 1sg |
| du | you (one, familiar) | <bdi lang="bar-Latn-IT">du worsch</bdi> | **sein** + past + 2sg (in place of 1sg) |
| er | he | <bdi lang="bar-Latn-IT">er wor</bdi> | **sein** + past + 3sg (in place of 1sg) |
| sie | she | <bdi lang="bar-Latn-IT">sie wor</bdi> | **sein** + past + 3sg (in place of 1sg) |
| mir | we | <bdi lang="bar-Latn-IT">mir worn</bdi> | **sein** + past + 1pl (in place of 1sg) |
| es | you (several) | <bdi lang="bar-Latn-IT">es worts</bdi> | **sein** + past + 2pl (in place of 1sg) |
| sie | they | <bdi lang="bar-Latn-IT">sie worn</bdi> | **sein** + past + 3pl (in place of 1sg) |
| Sie | you (polite) | <bdi lang="bar-Latn-IT">Sie worn</bdi> | **sein** + past + 3pl (in place of 1sg) |
| Tatte | dad | <bdi lang="bar-Latn-IT">Tatte wor</bdi> | **sein** + past + 3sg (in place of 1sg) |
| Kinder | the children | <bdi lang="bar-Latn-IT">Kinder worn</bdi> | **sein** + past + 3pl (in place of 1sg) |

## The noun phrase: the article takes the noun's values

Each article is given bare: the merge finds its gender, number and case.

| noun | case | the phrase | the article |
|---|---|---|---|
| Tatte, dad (masculine) | nom | <bdi lang="bar-Latn-IT">der Tatte</bdi> | **der** + ms + nom |
| Tatte, dad (masculine) | acc | <bdi lang="bar-Latn-IT">in Tatte</bdi> | **der** + ms + acc |
| Tatte, dad (masculine) | dat | <bdi lang="bar-Latn-IT">in Tatte</bdi> | **der** + ms + dat |
| Mamme, mum (feminine) | nom | <bdi lang="bar-Latn-IT">di Mamme</bdi> | **der** + fs + nom |
| Mamme, mum (feminine) | acc | <bdi lang="bar-Latn-IT">di Mamme</bdi> | **der** + fs + acc |
| Mamme, mum (feminine) | dat | <bdi lang="bar-Latn-IT">der Mamme</bdi> | **der** + fs + dat |
| Kind, child (neuter) | nom | <bdi lang="bar-Latn-IT">'s Kind</bdi> | **der** + ns + nom |
| Kind, child (neuter) | acc | <bdi lang="bar-Latn-IT">'s Kind</bdi> | **der** + ns + acc |
| Kind, child (neuter) | dat | <bdi lang="bar-Latn-IT">in Kind</bdi> | **der** + ns + dat |
| Tattn, dads | nom | <bdi lang="bar-Latn-IT">di Tattn</bdi> | **der** + pl + nom |
| Tattn, dads | acc | <bdi lang="bar-Latn-IT">di Tattn</bdi> | **der** + pl + acc |
| Tattn, dads | dat | <bdi lang="bar-Latn-IT">di Tattn</bdi> | **der** + pl + dat |
| Keschtn, chestnuts (feminine) | nom | <bdi lang="bar-Latn-IT">di Keschtn</bdi> | **der** + pl + nom |
| Keschtn, chestnuts (feminine) | acc | <bdi lang="bar-Latn-IT">di Keschtn</bdi> | **der** + pl + acc |
| Keschtn, chestnuts (feminine) | dat | <bdi lang="bar-Latn-IT">di Keschtn</bdi> | **der** + pl + dat |
| Kinder, children | nom | <bdi lang="bar-Latn-IT">di Kinder</bdi> | **der** + pl + nom |
| Kinder, children | acc | <bdi lang="bar-Latn-IT">di Kinder</bdi> | **der** + pl + acc |
| Kinder, children | dat | <bdi lang="bar-Latn-IT">di Kinder</bdi> | **der** + pl + dat |
| Tatte, dad (masculine), a | nom | <bdi lang="bar-Latn-IT">a Tatte</bdi> | **a** + ms + nom |
| Tatte, dad (masculine), a | acc | <bdi lang="bar-Latn-IT">an Tatte</bdi> | **a** + ms + acc |
| Tatte, dad (masculine), a | dat | <bdi lang="bar-Latn-IT">an Tatte</bdi> | **a** + ms + dat |
| Mamme, mum (feminine), a | nom | <bdi lang="bar-Latn-IT">a Mamme</bdi> | **a** + fs + nom |
| Mamme, mum (feminine), a | acc | <bdi lang="bar-Latn-IT">a Mamme</bdi> | **a** + fs + acc |
| Mamme, mum (feminine), a | dat | <bdi lang="bar-Latn-IT">ar Mamme</bdi> | **a** + fs + dat |
| Kind, child (neuter), a | nom | <bdi lang="bar-Latn-IT">a Kind</bdi> | **a** + ns + nom |
| Kind, child (neuter), a | acc | <bdi lang="bar-Latn-IT">a Kind</bdi> | **a** + ns + acc |
| Kind, child (neuter), a | dat | <bdi lang="bar-Latn-IT">an Kind</bdi> | **a** + ns + dat |

## The adjective before its noun

Given bare, as the article. The lexicon gives an adjective its ending after a, koan and mei, in the nominative and the
accusative singular (a guater Wein, a guate Suppe, a schians Madl: the course's own forms, REVIEW). It gives none yet after
der, in the dative or in the plural: the course writes no adjective there, and a sentence that did would stop on the
missing form (`form`, below), never be guessed.

| noun | case | the phrase | the adjective |
|---|---|---|---|
| Tatte, dad (masculine) | nom | <bdi lang="bar-Latn-IT">a schianer Tatte</bdi> | **schian** + ms + nom |
| Tatte, dad (masculine) | acc | <bdi lang="bar-Latn-IT">an schian Tatte</bdi> | **schian** + ms + acc |
| Mamme, mum (feminine) | nom | <bdi lang="bar-Latn-IT">a schiane Mamme</bdi> | **schian** + fs + nom |
| Mamme, mum (feminine) | acc | <bdi lang="bar-Latn-IT">a schiane Mamme</bdi> | **schian** + fs + acc |
| Kind, child (neuter) | nom | <bdi lang="bar-Latn-IT">a schians Kind</bdi> | **schian** + ns + nom |
| Kind, child (neuter) | acc | <bdi lang="bar-Latn-IT">a schians Kind</bdi> | **schian** + ns + acc |

## Prepositions govern the case

| preposition | governs | the phrase |
|---|---|---|
| mit | dative | <bdi lang="bar-Latn-IT">mit der Mamme</bdi> |
| va | dative | <bdi lang="bar-Latn-IT">va in Tatte</bdi> |
| bei | dative | <bdi lang="bar-Latn-IT">bei der Oma</bdi> |
| fir | accusative | <bdi lang="bar-Latn-IT">fir in Tatte</bdi> |
| um | accusative | <bdi lang="bar-Latn-IT">um 's Kind</bdi> |
| in | dative (where) | <bdi lang="bar-Latn-IT">in der Stodt</bdi> |
| in | accusative (where to) | <bdi lang="bar-Latn-IT">in di Stodt</bdi> |
| af | dative (where) | <bdi lang="bar-Latn-IT">af der Olm</bdi> |
| af | accusative (where to) | <bdi lang="bar-Latn-IT">af di Olm</bdi> |

## What the rules refuse

| | |
|---|---|
| ✗ twice Case (mit, tatte) | mit with an accusative: mit governs the dative. |
| ✗ twice Case (fir, tatte) | fir with a dative: fir governs the accusative. |
| ✗ twice Gender (fs, tatte) | A feminine article before a masculine noun: the article takes its noun's gender. |
| ✗ twice Number (ms, tatte) | A singular article before a plural noun. |
| ✗ twice Case (acc, sein) | A subject in the accusative: a subject is nominative. |
| ✗ twice Person (1, 2) | Two subjects marking two persons on one verb: the person is marked twice. |
| ✗ form fs | An adjective in the dative: the lexicon gives it no ending yet (REVIEW), so it stops. |

## Heads found by the merge

A course's tokens may state no head: core `findHeads` finds them by the same merge. A word attaches onto another by a
relation of its part of speech's `on` only where the two, merged, are what the sentence writes and the head marks a value
the word decides: its person and number, never one its part of speech brings of itself (a noun's third person). So a
subject is found; an article, an adjective or a preposition is not (agreement proves no head: der stands before any
masculine noun), and a sentence that needs one states it. A subject two verbs would take (Mir essn Brot und trinkn
Milch) is stated on its token in the source (`n`, `head`, `rel`), to the first verb. Each row is a course sentence's
tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
| s.u02.2: the verb's ending marks its subject | <bdi lang="bar-Latn-IT">i bin va Bozn</bdi> | 1 → 2 nsubj |  |
| s.u02.4: a subject after its verb, in a question | <bdi lang="bar-Latn-IT">bisch du va Brixn</bdi> | 2 → 1 nsubj |  |
| s.u04.4: a subject before two verbs: unsettled | <bdi lang="bar-Latn-IT">mir essn Brot und trinkn Milch</bdi> | none | 1: 2 nsubj or 5 nsubj |

## Left out

What the prompt does not decide, the learner may choose (ADR 0085): the phrase says what a sentence may leave out (core
`phraseVariants`, language.yaml `drop`), and the one merge makes each variant. Weiß (1998, pp. 116–133) states for
Bavarian as a whole that the second person's pronoun may be left out where the verb's ending says it (2sg -sd, 2pl -ds;
here -sch, -ts): optional, mostly heard for emphasis. In the first and third person the pronoun stands (Weiß: the clitic and
the full pronoun exclude each other in 3sg; 1pl -ma varies by region, so it is not taken). Tyrolean is not documented on
the point (Moser shows -sch only on verbs): the ruling follows Weiß, REVIEW. So `drop: {where: {Person: '2'}, at: after}`:
du and es only, and only after their verb (Wos trinksch? Bisch va Brixn?). A du before its verb (Du bisch miad) stays: left
out there it would be topic drop, which Weiß (pp. 58–60) keeps apart from pro-drop. The course keeps writing the pronoun;
`nabu variants ../courses/bar --write` adds the variants to the accept sets.

| phrase | the variants |
|---|---|
| <bdi lang="bar-Latn-IT">bisch du va Brixn</bdi>: du after its verb: left out | <bdi lang="bar-Latn-IT">bisch va Brixn</bdi> |
| <bdi lang="bar-Latn-IT">redts es</bdi>: es (you, several) after its verb: left out | <bdi lang="bar-Latn-IT">redts</bdi> |
| <bdi lang="bar-Latn-IT">du bisch miad</bdi>: du before its verb: stays (topic drop is not pro-drop) | none |
| <bdi lang="bar-Latn-IT">bin i miad</bdi>: i after its verb: stays | none |
| <bdi lang="bar-Latn-IT">isch er miad</bdi>: er after its verb: stays | none |
