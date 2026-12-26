# bar phrases: agreement and government across words (generated)
Written by packages/core/scripts/bar-phrases.ts from packages/katantra/languages/bar and profiles/bar-Latn.moser.yaml: never by hand.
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
- The article brings its definiteness onto its noun's phrase (`brings`), and an adjective agrees in it as in the rest:
  the article sets the adjective's strong or weak ending (Weiß 1998, p. 84: roude Haisa, de roudn Haisa). A noun's
  phrase with no article, or with koan or a possessive, is indefinite (`default`). The adjective's definiteness is a
  zero it merges (`def`, `ind`), as UD's Scandinavian adjectives carry Definite.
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

Given bare, as the article. After der, di and 's an adjective takes the weak endings: -e in the nominative singular
and the feminine and neuter accusative, -n elsewhere (Moser 2015: di hålbe Årbit, in eigenen Såck, di gånzn Lehrer). After
a, koan or a possessive it takes the strong ones in the nominative and accusative singular (a guater Wein, a guate Suppe, a
schians Madl: the course's own; Moser: a guater Daggl, an guatn Riacher), -n in the dative; with no article, the strong
plural -e (Weiß 1998, p. 84: roude Haisa). The course writes none after der, in the dative or in the plural yet. Every
form not cited is Claude's (REVIEW).

| before it | noun | case | the phrase | the adjective |
|---|---|---|---|---|
| der | Tatte, dad (masculine) | nom | <bdi lang="bar-Latn-IT">der schiane Tatte</bdi> | **schian** + def + ms + nom |
| der | Tatte, dad (masculine) | acc | <bdi lang="bar-Latn-IT">in schian Tatte</bdi> | **schian** + def + ms + acc |
| der | Tatte, dad (masculine) | dat | <bdi lang="bar-Latn-IT">in schian Tatte</bdi> | **schian** + def + ms + dat |
| der | Mamme, mum (feminine) | nom | <bdi lang="bar-Latn-IT">di schiane Mamme</bdi> | **schian** + def + fs + nom |
| der | Mamme, mum (feminine) | acc | <bdi lang="bar-Latn-IT">di schiane Mamme</bdi> | **schian** + def + fs + acc |
| der | Mamme, mum (feminine) | dat | <bdi lang="bar-Latn-IT">der schian Mamme</bdi> | **schian** + def + fs + dat |
| der | Kind, child (neuter) | nom | <bdi lang="bar-Latn-IT">'s schiane Kind</bdi> | **schian** + def + ns + nom |
| der | Kind, child (neuter) | acc | <bdi lang="bar-Latn-IT">'s schiane Kind</bdi> | **schian** + def + ns + acc |
| der | Kind, child (neuter) | dat | <bdi lang="bar-Latn-IT">in schian Kind</bdi> | **schian** + def + ns + dat |
| der | Kinder, children | nom | <bdi lang="bar-Latn-IT">di schian Kinder</bdi> | **schian** + def + pl + nom |
| der | Kinder, children | acc | <bdi lang="bar-Latn-IT">di schian Kinder</bdi> | **schian** + def + pl + acc |
| der | Kinder, children | dat | <bdi lang="bar-Latn-IT">di schian Kinder</bdi> | **schian** + def + pl + dat |
| a | Tatte, dad (masculine) | nom | <bdi lang="bar-Latn-IT">a schianer Tatte</bdi> | **schian** + ind + ms + nom |
| a | Tatte, dad (masculine) | acc | <bdi lang="bar-Latn-IT">an schian Tatte</bdi> | **schian** + ind + ms + acc |
| a | Tatte, dad (masculine) | dat | <bdi lang="bar-Latn-IT">an schian Tatte</bdi> | **schian** + ind + ms + dat |
| a | Mamme, mum (feminine) | nom | <bdi lang="bar-Latn-IT">a schiane Mamme</bdi> | **schian** + ind + fs + nom |
| a | Mamme, mum (feminine) | acc | <bdi lang="bar-Latn-IT">a schiane Mamme</bdi> | **schian** + ind + fs + acc |
| a | Mamme, mum (feminine) | dat | <bdi lang="bar-Latn-IT">ar schian Mamme</bdi> | **schian** + ind + fs + dat |
| a | Kind, child (neuter) | nom | <bdi lang="bar-Latn-IT">a schians Kind</bdi> | **schian** + ind + ns + nom |
| a | Kind, child (neuter) | acc | <bdi lang="bar-Latn-IT">a schians Kind</bdi> | **schian** + ind + ns + acc |
| a | Kind, child (neuter) | dat | <bdi lang="bar-Latn-IT">an schian Kind</bdi> | **schian** + ind + ns + dat |
| koan | Tatte, dad (masculine) | nom | <bdi lang="bar-Latn-IT">koan schianer Tatte</bdi> | **schian** + ind + ms + nom |
| koan | Tatte, dad (masculine) | acc | <bdi lang="bar-Latn-IT">koan schian Tatte</bdi> | **schian** + ind + ms + acc |
| koan | Tatte, dad (masculine) | dat | <bdi lang="bar-Latn-IT">koan schian Tatte</bdi> | **schian** + ind + ms + dat |
| koan | Mamme, mum (feminine) | nom | <bdi lang="bar-Latn-IT">koane schiane Mamme</bdi> | **schian** + ind + fs + nom |
| koan | Mamme, mum (feminine) | acc | <bdi lang="bar-Latn-IT">koane schiane Mamme</bdi> | **schian** + ind + fs + acc |
| koan | Mamme, mum (feminine) | dat | <bdi lang="bar-Latn-IT">koaner schian Mamme</bdi> | **schian** + ind + fs + dat |
| koan | Kind, child (neuter) | nom | <bdi lang="bar-Latn-IT">koan schians Kind</bdi> | **schian** + ind + ns + nom |
| koan | Kind, child (neuter) | acc | <bdi lang="bar-Latn-IT">koan schians Kind</bdi> | **schian** + ind + ns + acc |
| koan | Kind, child (neuter) | dat | <bdi lang="bar-Latn-IT">koan schian Kind</bdi> | **schian** + ind + ns + dat |
| koan | Kinder, children | nom | <bdi lang="bar-Latn-IT">koane schiane Kinder</bdi> | **schian** + ind + pl + nom |
| koan | Kinder, children | acc | <bdi lang="bar-Latn-IT">koane schiane Kinder</bdi> | **schian** + ind + pl + acc |
| koan | Kinder, children | dat | <bdi lang="bar-Latn-IT">koane schiane Kinder</bdi> | **schian** + ind + pl + dat |
| mei | Tatte, dad (masculine) | nom | <bdi lang="bar-Latn-IT">mei schianer Tatte</bdi> | **schian** + ind + ms + nom |
| mei | Tatte, dad (masculine) | acc | <bdi lang="bar-Latn-IT">mein schian Tatte</bdi> | **schian** + ind + ms + acc |
| mei | Tatte, dad (masculine) | dat | <bdi lang="bar-Latn-IT">mein schian Tatte</bdi> | **schian** + ind + ms + dat |
| mei | Mamme, mum (feminine) | nom | <bdi lang="bar-Latn-IT">mei schiane Mamme</bdi> | **schian** + ind + fs + nom |
| mei | Mamme, mum (feminine) | acc | <bdi lang="bar-Latn-IT">mei schiane Mamme</bdi> | **schian** + ind + fs + acc |
| mei | Mamme, mum (feminine) | dat | <bdi lang="bar-Latn-IT">meiner schian Mamme</bdi> | **schian** + ind + fs + dat |
| mei | Kind, child (neuter) | nom | <bdi lang="bar-Latn-IT">mei schians Kind</bdi> | **schian** + ind + ns + nom |
| mei | Kind, child (neuter) | acc | <bdi lang="bar-Latn-IT">mei schians Kind</bdi> | **schian** + ind + ns + acc |
| mei | Kind, child (neuter) | dat | <bdi lang="bar-Latn-IT">mein schian Kind</bdi> | **schian** + ind + ns + dat |
| mei | Kinder, children | nom | <bdi lang="bar-Latn-IT">meine schiane Kinder</bdi> | **schian** + ind + pl + nom |
| mei | Kinder, children | acc | <bdi lang="bar-Latn-IT">meine schiane Kinder</bdi> | **schian** + ind + pl + acc |
| mei | Kinder, children | dat | <bdi lang="bar-Latn-IT">meine schiane Kinder</bdi> | **schian** + ind + pl + dat |
| nothing | Tatte, dad (masculine) | nom | <bdi lang="bar-Latn-IT">schianer Tatte</bdi> | **schian** + ind + ms + nom |
| nothing | Tatte, dad (masculine) | acc | <bdi lang="bar-Latn-IT">schian Tatte</bdi> | **schian** + ind + ms + acc |
| nothing | Tatte, dad (masculine) | dat | <bdi lang="bar-Latn-IT">schian Tatte</bdi> | **schian** + ind + ms + dat |
| nothing | Mamme, mum (feminine) | nom | <bdi lang="bar-Latn-IT">schiane Mamme</bdi> | **schian** + ind + fs + nom |
| nothing | Mamme, mum (feminine) | acc | <bdi lang="bar-Latn-IT">schiane Mamme</bdi> | **schian** + ind + fs + acc |
| nothing | Mamme, mum (feminine) | dat | <bdi lang="bar-Latn-IT">schian Mamme</bdi> | **schian** + ind + fs + dat |
| nothing | Kind, child (neuter) | nom | <bdi lang="bar-Latn-IT">schians Kind</bdi> | **schian** + ind + ns + nom |
| nothing | Kind, child (neuter) | acc | <bdi lang="bar-Latn-IT">schians Kind</bdi> | **schian** + ind + ns + acc |
| nothing | Kind, child (neuter) | dat | <bdi lang="bar-Latn-IT">schian Kind</bdi> | **schian** + ind + ns + dat |
| nothing | Kinder, children | nom | <bdi lang="bar-Latn-IT">schiane Kinder</bdi> | **schian** + ind + pl + nom |
| nothing | Kinder, children | acc | <bdi lang="bar-Latn-IT">schiane Kinder</bdi> | **schian** + ind + pl + acc |
| nothing | Kinder, children | dat | <bdi lang="bar-Latn-IT">schiane Kinder</bdi> | **schian** + ind + pl + dat |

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
| ✗ form pl | a before a plural noun: a has no plural. |

## Heads found by the merge

A course's tokens may state no head: core `findHeads` finds them by the same merge. A word attaches onto another by a
relation of its part of speech's `on` only where the two, merged, are what the sentence writes and the head marks a value
the word decides: its person and number, never one its part of speech brings of itself (a noun's third person). So a
subject is found; an article, an adjective or a preposition is not (agreement proves no head: der stands before any
masculine noun), and a sentence that needs one states it. A subject two verbs would take (Mir essn Brot und trinkn
Milch) is stated on its token in the source (`n`, `head`, `rel`), to the first verb. A noun's `sg` brings its number,
which no host marks onto a noun: it is the noun's own, and a noun subject is found (#249). Of two nominatives beside one
verb, the one the verb marks more of is its subject (Sie isch Giulia: the pronoun's person beside the name's number). Of two
alike on either side of sein or hoaßn, the one that refers more plainly is described, the subject, and the other said of it
(`xcomp`; language.yaml `predication`, ADR 0190): a name (Hannes isch mei Bruader, Mei Bruader isch der Hannes: Hannes
in both), else a noun with the definite article, else the first; beside hoaßn only a name is said. Two on one side
(der Herr Gruber isch do) stay unsettled. Each row is a course sentence's tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
| s.u02.2: the verb's ending marks its subject | <bdi lang="bar-Latn-IT">i bin va Bozn</bdi> | 1 → 2 nsubj |  |
| s.u02.4: a subject after its verb, in a question | <bdi lang="bar-Latn-IT">bisch du va Brixn</bdi> | 2 → 1 nsubj |  |
| s.u04.4: a subject before two verbs: unsettled | <bdi lang="bar-Latn-IT">mir essn Brot und trinkn Milch</bdi> | none | 1: 2 nsubj or 5 nsubj |
| s.u01.34: a pronoun and a name beside sein: the pronoun's person proves it | <bdi lang="bar-Latn-IT">sie isch Giulia</bdi> | 1 → 2 nsubj |  |
| s.u03.4: a name and a noun beside sein: the name is described | <bdi lang="bar-Latn-IT">Hannes isch mei Bruader</bdi> | 1 → 2 nsubj, 4 → 2 xcomp |  |
| name-after-sein: the name after the verb (Mei Bruader isch der Hannes): still the one described | <bdi lang="bar-Latn-IT">mei Bruader isch der Hannes</bdi> | 2 → 3 xcomp, 5 → 3 nsubj |  |
| s.cv07.3: who is called, and the name, which is the predicate of hoaßn wherever it stands | <bdi lang="bar-Latn-IT">mei Freindin hoaßt Giulia</bdi> | 2 → 3 nsubj, 4 → 3 xcomp |  |
| s.cv01.13: a title and a name on one side of sein: unsettled | <bdi lang="bar-Latn-IT">der Herr Gruber isch do</bdi> | none | 2: 4 nsubj; 3: 4 nsubj |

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
