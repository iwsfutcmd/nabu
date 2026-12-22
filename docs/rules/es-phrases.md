# es phrases: agreement across words (generated)
Written by packages/core/scripts/es-phrases.ts from lexicons/es and profiles/es-Latn.standard.yaml: never by hand.
Merging across words: each phrase is its words joined by their relations (a token's `head` and `rel`). One merge: a word
merges onto its head's phrase as a lexeme merges onto its word, by its part of speech's `on` in language.yaml's
`phrase`. Every ruling here is REVIEW (drafted 2026-12-18, #48, for a native reviewer).

- A subject (`nsubj`) has its person and number marked on its verb (`marks`): the verb takes them, in place of the
  person ending it was given. A noun or a name heads a third person's phrase (`realises: {Person: '3'}`); usted and
  ustedes are third person by their own values. A subject stands before or after its verb (¿Qué tú quieres?), so its
  side is not stated. In a copular sentence the subject depends on the copula (ser, estar), whose ending says its
  person, where UD would hang it on the predicate: a departure, as fa's and bar's.
- A pronoun subject may be left out (`drop`): the ending says who is meant. Never one with words of its own (yo mismo),
  and never a clitic (me, nos, se: `expl:pv`, `obj`) or a pronoun after comparative como (`obl`), which the source
  states on their tokens.
- A determiner (`det`, before its noun) and an adjective (`amod`, either side) take the noun's gender and number
  (`agrees`). A predicative adjective (la casa es blanca) takes the subject's: not stated here.

To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: `#/es/es-Latn/standard/phrases/w=yo>2:nsubj *hablar,pres,1sg` (words apart by spaces, each
its lexemes apart by commas, the base marked *, then `>head:rel`).

## hablo, hablas, habla: a regular verb (hablar, to speak)

| subject | | the phrase | the verb |
|---|---|---|---|
| yo | I | <bdi lang="es-Latn-CU">yo hablo</bdi> | **hablar** + pres + 1sg |
| tú | you (one, familiar) | <bdi lang="es-Latn-CU">tú hablas</bdi> | **hablar** + pres + 2sg (in place of 1sg) |
| usted | you (one, polite) | <bdi lang="es-Latn-CU">usted habla</bdi> | **hablar** + pres + 3sg (in place of 1sg) |
| él | he | <bdi lang="es-Latn-CU">él habla</bdi> | **hablar** + pres + 3sg (in place of 1sg) |
| ella | she | <bdi lang="es-Latn-CU">ella habla</bdi> | **hablar** + pres + 3sg (in place of 1sg) |
| nosotros | we | <bdi lang="es-Latn-CU">nosotros hablamos</bdi> | **hablar** + pres + 1pl (in place of 1sg) |
| ustedes | you (several) | <bdi lang="es-Latn-CU">ustedes hablan</bdi> | **hablar** + pres + 3pl (in place of 1sg) |
| ellos | they | <bdi lang="es-Latn-CU">ellos hablan</bdi> | **hablar** + pres + 3pl (in place of 1sg) |
| el niño | the boy | <bdi lang="es-Latn-CU">el niño habla</bdi> | **hablar** + pres + 3sg (in place of 1sg) |
| los niños | the children | <bdi lang="es-Latn-CU">los niños hablan</bdi> | **hablar** + pres + 3pl (in place of 1sg) |
| Marisol | Marisol | <bdi lang="es-Latn-CU">Marisol habla</bdi> | **hablar** + pres + 3sg (in place of 1sg) |

## soy, eres, es: ser (to be)

| subject | | the phrase | the verb |
|---|---|---|---|
| yo | I | <bdi lang="es-Latn-CU">yo soy</bdi> | **ser** + pres + 1sg |
| tú | you (one, familiar) | <bdi lang="es-Latn-CU">tú eres</bdi> | **ser** + pres + 2sg (in place of 1sg) |
| usted | you (one, polite) | <bdi lang="es-Latn-CU">usted es</bdi> | **ser** + pres + 3sg (in place of 1sg) |
| él | he | <bdi lang="es-Latn-CU">él es</bdi> | **ser** + pres + 3sg (in place of 1sg) |
| ella | she | <bdi lang="es-Latn-CU">ella es</bdi> | **ser** + pres + 3sg (in place of 1sg) |
| nosotros | we | <bdi lang="es-Latn-CU">nosotros somos</bdi> | **ser** + pres + 1pl (in place of 1sg) |
| ustedes | you (several) | <bdi lang="es-Latn-CU">ustedes son</bdi> | **ser** + pres + 3pl (in place of 1sg) |
| ellos | they | <bdi lang="es-Latn-CU">ellos son</bdi> | **ser** + pres + 3pl (in place of 1sg) |
| el niño | the boy | <bdi lang="es-Latn-CU">el niño es</bdi> | **ser** + pres + 3sg (in place of 1sg) |
| los niños | the children | <bdi lang="es-Latn-CU">los niños son</bdi> | **ser** + pres + 3pl (in place of 1sg) |
| Marisol | Marisol | <bdi lang="es-Latn-CU">Marisol es</bdi> | **ser** + pres + 3sg (in place of 1sg) |

## tengo, tienes, tiene: tener (to have)

| subject | | the phrase | the verb |
|---|---|---|---|
| yo | I | <bdi lang="es-Latn-CU">yo tengo</bdi> | **tener** + pres + 1sg |
| tú | you (one, familiar) | <bdi lang="es-Latn-CU">tú tienes</bdi> | **tener** + pres + 2sg (in place of 1sg) |
| usted | you (one, polite) | <bdi lang="es-Latn-CU">usted tiene</bdi> | **tener** + pres + 3sg (in place of 1sg) |
| él | he | <bdi lang="es-Latn-CU">él tiene</bdi> | **tener** + pres + 3sg (in place of 1sg) |
| ella | she | <bdi lang="es-Latn-CU">ella tiene</bdi> | **tener** + pres + 3sg (in place of 1sg) |
| nosotros | we | <bdi lang="es-Latn-CU">nosotros tenemos</bdi> | **tener** + pres + 1pl (in place of 1sg) |
| ustedes | you (several) | <bdi lang="es-Latn-CU">ustedes tienen</bdi> | **tener** + pres + 3pl (in place of 1sg) |
| ellos | they | <bdi lang="es-Latn-CU">ellos tienen</bdi> | **tener** + pres + 3pl (in place of 1sg) |
| el niño | the boy | <bdi lang="es-Latn-CU">el niño tiene</bdi> | **tener** + pres + 3sg (in place of 1sg) |
| los niños | the children | <bdi lang="es-Latn-CU">los niños tienen</bdi> | **tener** + pres + 3pl (in place of 1sg) |
| Marisol | Marisol | <bdi lang="es-Latn-CU">Marisol tiene</bdi> | **tener** + pres + 3sg (in place of 1sg) |

## hablé, hablaste, habló: hablar's preterite

| subject | | the phrase | the verb |
|---|---|---|---|
| yo | I | <bdi lang="es-Latn-CU">yo hablé</bdi> | **hablar** + pret + 1sg |
| tú | you (one, familiar) | <bdi lang="es-Latn-CU">tú hablaste</bdi> | **hablar** + pret + 2sg (in place of 1sg) |
| usted | you (one, polite) | <bdi lang="es-Latn-CU">usted habló</bdi> | **hablar** + pret + 3sg (in place of 1sg) |
| él | he | <bdi lang="es-Latn-CU">él habló</bdi> | **hablar** + pret + 3sg (in place of 1sg) |
| ella | she | <bdi lang="es-Latn-CU">ella habló</bdi> | **hablar** + pret + 3sg (in place of 1sg) |
| nosotros | we | <bdi lang="es-Latn-CU">nosotros hablamos</bdi> | **hablar** + pret + 1pl (in place of 1sg) |
| ustedes | you (several) | <bdi lang="es-Latn-CU">ustedes hablaron</bdi> | **hablar** + pret + 3pl (in place of 1sg) |
| ellos | they | <bdi lang="es-Latn-CU">ellos hablaron</bdi> | **hablar** + pret + 3pl (in place of 1sg) |
| el niño | the boy | <bdi lang="es-Latn-CU">el niño habló</bdi> | **hablar** + pret + 3sg (in place of 1sg) |
| los niños | the children | <bdi lang="es-Latn-CU">los niños hablaron</bdi> | **hablar** + pret + 3pl (in place of 1sg) |
| Marisol | Marisol | <bdi lang="es-Latn-CU">Marisol habló</bdi> | **hablar** + pret + 3sg (in place of 1sg) |

## The noun phrase: the determiner and the adjective take the noun's values

Each is given bare: the merge finds its gender and number.

| noun | the phrase | the determiner | the adjective |
|---|---|---|---|
| libro, book (masculine), el | <bdi lang="es-Latn-CU">el libro nuevo</bdi> | **el** + masc + sg | **nuevo** + masc + sg |
| libro, book (masculine), un | <bdi lang="es-Latn-CU">un libro nuevo</bdi> | **un** + masc + sg | **nuevo** + masc + sg |
| libro, book (masculine), este | <bdi lang="es-Latn-CU">este libro nuevo</bdi> | **este** + masc + sg | **nuevo** + masc + sg |
| libro, book (masculine), mi | <bdi lang="es-Latn-CU">mi libro nuevo</bdi> | **mi** + masc + sg | **nuevo** + masc + sg |
| casa, house (feminine), el | <bdi lang="es-Latn-CU">la casa nueva</bdi> | **el** + fem + sg | **nuevo** + fem + sg |
| casa, house (feminine), un | <bdi lang="es-Latn-CU">una casa nueva</bdi> | **un** + fem + sg | **nuevo** + fem + sg |
| casa, house (feminine), este | <bdi lang="es-Latn-CU">esta casa nueva</bdi> | **este** + fem + sg | **nuevo** + fem + sg |
| casa, house (feminine), mi | <bdi lang="es-Latn-CU">mi casa nueva</bdi> | **mi** + fem + sg | **nuevo** + fem + sg |
| libros, books, el | <bdi lang="es-Latn-CU">los libros nuevos</bdi> | **el** + masc + pl | **nuevo** + masc + pl |
| libros, books, un | <bdi lang="es-Latn-CU">unos libros nuevos</bdi> | **un** + masc + pl | **nuevo** + masc + pl |
| libros, books, este | <bdi lang="es-Latn-CU">estos libros nuevos</bdi> | **este** + masc + pl | **nuevo** + masc + pl |
| libros, books, mi | <bdi lang="es-Latn-CU">mis libros nuevos</bdi> | **mi** + masc + pl | **nuevo** + masc + pl |
| casas, houses, el | <bdi lang="es-Latn-CU">las casas nuevas</bdi> | **el** + fem + pl | **nuevo** + fem + pl |
| casas, houses, un | <bdi lang="es-Latn-CU">unas casas nuevas</bdi> | **un** + fem + pl | **nuevo** + fem + pl |
| casas, houses, este | <bdi lang="es-Latn-CU">estas casas nuevas</bdi> | **este** + fem + pl | **nuevo** + fem + pl |
| casas, houses, mi | <bdi lang="es-Latn-CU">mis casas nuevas</bdi> | **mi** + fem + pl | **nuevo** + fem + pl |

## Said of the subject

A noun or an adjective said of the subject after ser or estar is stated on its token (`xcomp` of the copula) and takes
the number the copula marks (`agrees: [Number]`), unless it is a group noun (semantic class `group`, `notSemantic` on the agreeing host;
the owner on #453): REVIEW.

| | |
|---|---|
| an adjective in its subject's number | <bdi lang="es-Latn-CU">nosotros somos cubanos</bdi> |
| a noun in its subject's number | <bdi lang="es-Latn-CU">nosotros somos hermanos</bdi> |
| a group noun keeps its own number | <bdi lang="es-Latn-CU">nosotros somos familia</bdi> |
| refused: a singular adjective said of a plural subject | ✗ twice Number (sg, ser) |

## Prepositions

A preposition (`case`) stands before its noun, name, pronoun or numeral and any determiner of it. It gives and takes
nothing: a noun shows no case (#560). A line with one is a phrase as any other: its subject may be left out or swapped,
and another noun may stand in the preposition's place for it. The source states every one. REVIEW.

| | the phrase |
|---|---|
| before a noun and its article | <bdi lang="es-Latn-CU">en la casa</bdi> |
| before a name | <bdi lang="es-Latn-CU">de Cuba</bdi> |
| before a pronoun | <bdi lang="es-Latn-CU">con él</bdi> |
| al, a word of its own, holds the article | <bdi lang="es-Latn-CU">al parque</bdi> |
| refused: al before a feminine noun (`fits`) | ✗ twice Gender (al, casa) |
| refused: after its noun | ✗ attach en (at before) |

## What the rules refuse

| | |
|---|---|
| ✗ twice Gender (fem, libro) | A feminine article before a masculine noun: the article takes its noun's gender. |
| ✗ twice Number (sg, libro) | A singular article before a plural noun. |
| ✗ twice Gender (masc, casa) | A masculine adjective after a feminine noun. |
| ✗ twice Person (1, 2) | Two subjects marking two persons on one verb: the person is marked twice. |

## Heads found by the merge

A course's tokens may state no head: core `findHeads` finds them by the same merge. A word attaches onto another by a
relation of its part of speech's `on` only where the two, merged, are what the sentence writes and the head marks a value
the word decides: its person and number, never one its part of speech brings of itself (a noun's third person). So a
pronoun subject is found; a determiner or an adjective is not (agreement proves no head), and a sentence that needs one
states it. Each row is a course sentence's tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
| s.cf01.8: a pronoun before its verb | <bdi lang="es-Latn-CU">él es cubano</bdi> | 1 → 2 nsubj |  |
| s.u18.13: a pronoun with a preposition is no subject (#560) | <bdi lang="es-Latn-CU">va con él</bdi> | none |  |
| s.u19.29: a subject of two verbs, one of which does not say its person: neither (#560) | <bdi lang="es-Latn-CU">yo iría trabajo</bdi> | none | 1: 2 nsubj or 3 nsubj |
| s.cf05.10: a pronoun after its verb, in a Cuban question | <bdi lang="es-Latn-CU">qué tú sabes</bdi> | 2 → 3 nsubj |  |

## Left out

What the prompt does not decide, the learner may choose (ADR 0085): the phrase says what a sentence may leave out (core
`phraseVariants`, language.yaml `drop`), and the one merge makes each variant. Spanish is a null-subject language: a
pronoun subject may be left out wherever its verb's ending says the person (hablo, hablamos), and the course's Cuban
forms keep it more than most (¿Qué tú quieres?). A noun subject stays. A pronoun with words of its own (yo mismo) stays,
in every language (core). The course keeps writing the pronoun where it writes it; `nabu variants ../courses/es --write`
adds the variants to the accept sets.

| phrase | the variants |
|---|---|
| <bdi lang="es-Latn-CU">yo hablo</bdi>: yo before its verb: left out | <bdi lang="es-Latn-CU">hablo</bdi> |
| <bdi lang="es-Latn-CU">qué quieres tú</bdi>: tú after its verb: left out | <bdi lang="es-Latn-CU">qué quieres</bdi> |
| <bdi lang="es-Latn-CU">ella es</bdi>: ella: left out | <bdi lang="es-Latn-CU">es</bdi> |
| <bdi lang="es-Latn-CU">el niño habla</bdi>: a noun subject: stays | none |
| <bdi lang="es-Latn-CU">yo vivo en la casa</bdi>: a line with a preposition: yo left out (#560) | <bdi lang="es-Latn-CU">vivo en la casa</bdi> |
| <bdi lang="es-Latn-CU">yo iría</bdi>: yo beside a verb that does not say its person: stays (#560) | none |
| <bdi lang="es-Latn-CU">y ella vive</bdi>: y ella, set against an earlier subject: stays (#560) | none |
| <bdi lang="es-Latn-CU">yo mismo hice</bdi>: yo with mismo of its own: stays | none |

## Swapped

Sentences composed by the rules (ADR 0171, core `swapsAt`): a subject put in another's place, its verb made again by
the one merge. Only a pronoun differing in what the verb marks (person, number) stands in; never a clitic (me, te, nos,
se: a lexeme that merges onto a verb, `on`), though nos stores the values nosotros does. What agrees with what changed
is made again (#318): a noun or an adjective said of the subject (`xcomp` of ser or estar, stated on its token) takes
its new number, and its article or possessive with it, but a group noun (class `group`: familia, gente, pueblo, club)
keeps its own (the owner on #453, 2026-12-20). Its gender stays as written: es's pronouns store none (#465).
A value a token chose is kept only where the new lexeme `chooses` it too (#478): *nosotros* with Number=Plur gives *yo soy*.

| phrase | swapped |
|---|---|
| <bdi lang="es-Latn-CU">yo volví</bdi>: yo before its verb | <bdi lang="es-Latn-CU">ellos volvieron</bdi><br><bdi lang="es-Latn-CU">nosotros volvimos</bdi><br><bdi lang="es-Latn-CU">tú volviste</bdi><br><bdi lang="es-Latn-CU">usted volvió</bdi><br><bdi lang="es-Latn-CU">ustedes volvieron</bdi><br><bdi lang="es-Latn-CU">él volvió</bdi> |
| <bdi lang="es-Latn-CU">nosotros hablamos</bdi>: nosotros: never nos | <bdi lang="es-Latn-CU">ellos hablan</bdi><br><bdi lang="es-Latn-CU">tú hablas</bdi><br><bdi lang="es-Latn-CU">usted habla</bdi><br><bdi lang="es-Latn-CU">ustedes hablan</bdi><br><bdi lang="es-Latn-CU">yo hablo</bdi><br><bdi lang="es-Latn-CU">él habla</bdi> |
| <bdi lang="es-Latn-CU">yo vivo en la casa</bdi>: a line with a preposition (#560) | <bdi lang="es-Latn-CU">ellos viven en la casa</bdi><br><bdi lang="es-Latn-CU">nosotros vivimos en la casa</bdi><br><bdi lang="es-Latn-CU">tú vives en la casa</bdi><br><bdi lang="es-Latn-CU">usted vive en la casa</bdi><br><bdi lang="es-Latn-CU">ustedes viven en la casa</bdi><br><bdi lang="es-Latn-CU">él vive en la casa</bdi> |
| <bdi lang="es-Latn-CU">yo iría</bdi>: the conditional: a verb that says one person, not which (#560) | <bdi lang="es-Latn-CU">ellos irían</bdi><br><bdi lang="es-Latn-CU">nosotros iríamos</bdi><br><bdi lang="es-Latn-CU">tú irías</bdi><br><bdi lang="es-Latn-CU">usted iría</bdi><br><bdi lang="es-Latn-CU">ustedes irían</bdi><br><bdi lang="es-Latn-CU">él iría</bdi> |
| <bdi lang="es-Latn-CU">yo soy cubano</bdi>: an adjective said of the subject takes its number | <bdi lang="es-Latn-CU">ellos son cubanos</bdi><br><bdi lang="es-Latn-CU">nosotros somos cubanos</bdi><br><bdi lang="es-Latn-CU">tú eres cubano</bdi><br><bdi lang="es-Latn-CU">usted es cubano</bdi><br><bdi lang="es-Latn-CU">ustedes son cubanos</bdi><br><bdi lang="es-Latn-CU">él es cubano</bdi> |
| <bdi lang="es-Latn-CU">yo soy mi hermano</bdi>: a noun said of the subject, and its possessive | <bdi lang="es-Latn-CU">ellos son mis hermanos</bdi><br><bdi lang="es-Latn-CU">nosotros somos mis hermanos</bdi><br><bdi lang="es-Latn-CU">tú eres mi hermano</bdi><br><bdi lang="es-Latn-CU">usted es mi hermano</bdi><br><bdi lang="es-Latn-CU">ustedes son mis hermanos</bdi><br><bdi lang="es-Latn-CU">él es mi hermano</bdi> |
| <bdi lang="es-Latn-CU">yo soy el último</bdi>: el último: the article on an adjective | <bdi lang="es-Latn-CU">ellos son los últimos</bdi><br><bdi lang="es-Latn-CU">nosotros somos los últimos</bdi><br><bdi lang="es-Latn-CU">tú eres el último</bdi><br><bdi lang="es-Latn-CU">usted es el último</bdi><br><bdi lang="es-Latn-CU">ustedes son los últimos</bdi><br><bdi lang="es-Latn-CU">él es el último</bdi> |
| <bdi lang="es-Latn-CU">yo soy mi familia</bdi>: a group noun keeps its own number | <bdi lang="es-Latn-CU">ellos son mi familia</bdi><br><bdi lang="es-Latn-CU">nosotros somos mi familia</bdi><br><bdi lang="es-Latn-CU">tú eres mi familia</bdi><br><bdi lang="es-Latn-CU">usted es mi familia</bdi><br><bdi lang="es-Latn-CU">ustedes son mi familia</bdi><br><bdi lang="es-Latn-CU">él es mi familia</bdi> |
| <bdi lang="es-Latn-CU">nosotros somos hermanos</bdi>: a value the token chose of what its lexeme has is not the new one's (#478) | <bdi lang="es-Latn-CU">ellos son hermanos</bdi><br><bdi lang="es-Latn-CU">tú eres hermano</bdi><br><bdi lang="es-Latn-CU">usted es hermano</bdi><br><bdi lang="es-Latn-CU">ustedes son hermanos</bdi><br><bdi lang="es-Latn-CU">yo soy hermano</bdi><br><bdi lang="es-Latn-CU">él es hermano</bdi> |
| <bdi lang="es-Latn-CU">nosotros comíamos</bdi>: the imperfect: yo, él and usted take sg.verb (comía) | <bdi lang="es-Latn-CU">ellos comían</bdi><br><bdi lang="es-Latn-CU">tú comías</bdi><br><bdi lang="es-Latn-CU">usted comía</bdi><br><bdi lang="es-Latn-CU">ustedes comían</bdi><br><bdi lang="es-Latn-CU">yo comía</bdi><br><bdi lang="es-Latn-CU">él comía</bdi> |
