# es phrases: agreement across words (generated)
Written by packages/core/scripts/es-phrases.ts from packages/katantra/languages/es and profiles/es-Latn.standard.yaml: never by hand.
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
states it. A word two verbs would take is the subject of its own clause's (language.yaml `clause`: what pero or a
subordinator ends), and the search tells the other (`across`, #472): a subject two verbs share is never swapped. An
object marks nothing on its verb, so it is stated where it would pass for a subject (*tenía un patio grande*). Each row is
a course sentence's tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
| s.cf01.8: a pronoun before its verb | <bdi lang="es-Latn-CU">él es cubano</bdi> | 1 → 2 nsubj |  |
| s.u18.13: a pronoun with a preposition is no subject (#560) | <bdi lang="es-Latn-CU">va con él</bdi> | none |  |
| s.u19.29: a subject of two verbs, one of which does not say its person: neither (#560) | <bdi lang="es-Latn-CU">yo iría trabajo</bdi> | none | 1: 2 nsubj or 3 nsubj |
| s.cf05.10: a pronoun after its verb, in a Cuban question | <bdi lang="es-Latn-CU">qué tú sabes</bdi> | 2 → 3 nsubj |  |
| s.u10.49: a subject two verbs could take: its own clause's (#472) | <bdi lang="es-Latn-CU">yo quiero ir pero no puedo</bdi> | 1 → 2 nsubj |  |
| s.cf08.33: que begins a clause with a subject of its own (#472) | <bdi lang="es-Latn-CU">él sabe que ella está aquí</bdi> | 1 → 2 nsubj, 4 → 5 nsubj |  |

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
| <bdi lang="es-Latn-CU">él sabe que ella está aquí</bdi>: ella stays: él would be taken for the one who is here (#472); él may go | <bdi lang="es-Latn-CU">sabe que ella está aquí</bdi> |
| <bdi lang="es-Latn-CU">yo quiero ir pero yo puedo</bdi>: the same person twice: either yo may go (#472) | <bdi lang="es-Latn-CU">yo quiero ir pero puedo</bdi><br><bdi lang="es-Latn-CU">quiero ir pero yo puedo</bdi><br><bdi lang="es-Latn-CU">quiero ir pero puedo</bdi> |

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

## Another noun in a noun's place

A composed sentence may put another noun in a noun's place (core `putsAt`, ADR 0171 amendment). Most singular nouns need a
determiner, so what stands in the place of a noun without one is held to its class (`bare`, #588; the owner, 2026-12-23;
REVIEW). A noun that refers by itself, as a person's name does (class `name`: abuela, abuelo, mami, papi), takes another
such noun or a person's name, and a name takes either; a substance (`mass`) takes another substance; a language or a
day another. A bare noun of no class (de niño, tener hambre, hermano as an address) takes none, nor does a place's name,
nor a noun or name right beside a name, which may be one with it (abuela Cachita, tía Marisol, don Pepe). A noun with a
determiner (but mucho, which says only how much), or after al or del, takes any noun of its gender. A name is singular with no lexeme, so one put in for
abuela loses its singular, and abuela put in for a name gains it.

| phrase | offered | the puts |
|---|---|---|
| <bdi lang="es-Latn-CU">abuela tendrá regalos</bdi>, word 1: bare, as a name: another such noun or a person's name, never mata or Havana | `mata`, `mami`, `marisol`, `hermano`, `habana` | <bdi lang="es-Latn-CU">mami tendrá regalos</bdi><br><bdi lang="es-Latn-CU">Marisol tendrá regalos</bdi> |
| <bdi lang="es-Latn-CU">visita a abuela</bdi>, word 3: after a preposition, the same | `cerveza`, `marisol` | <bdi lang="es-Latn-CU">visita a Marisol</bdi> |
| <bdi lang="es-Latn-CU">mi abuela cocina</bdi>, word 2: with a determiner: any noun, no name | `mata`, `marisol` | <bdi lang="es-Latn-CU">mi mata cocina</bdi> |
| <bdi lang="es-Latn-CU">la abuela cocina</bdi>, word 2: a determiner that states no head counts | `mata`, `marisol` | <bdi lang="es-Latn-CU">la mata cocina</bdi> |
| <bdi lang="es-Latn-CU">de la casa del abuelo</bdi>, word 5: del holds the article | `carro`, `libro`, `daniel` | <bdi lang="es-Latn-CU">de la casa del libro</bdi> |
| <bdi lang="es-Latn-CU">Daniel habla inglés</bdi>, word 1: a name: another, or a noun standing as one | `yasiel`, `abuelo`, `libro`, `miami` | <bdi lang="es-Latn-CU">Yasiel habla inglés</bdi><br><bdi lang="es-Latn-CU">abuelo habla inglés</bdi> |
| <bdi lang="es-Latn-CU">vive en Miami</bdi>, word 3: a place's name is of no class: not swapped | `daniel`, `hialeah`, `abuelo` | none |
| <bdi lang="es-Latn-CU">abuelo Pepe tuvo suerte</bdi>, word 1: beside a name: not swapped | `papi`, `daniel` | none |
| <bdi lang="es-Latn-CU">tía Marisol viene</bdi>, word 2: a name after a title: not swapped | `lili`, `abuela` | none |
| <bdi lang="es-Latn-CU">tú tomas café con leche</bdi>, word 3: a substance: another substance | `sillón`, `arroz`, `papi` | <bdi lang="es-Latn-CU">tú tomas arroz con leche</bdi> |
| <bdi lang="es-Latn-CU">mucho café</bdi>, word 2: mucho says how much, not which: still a substance | `sillón`, `arroz` | <bdi lang="es-Latn-CU">mucho arroz</bdi> |
| <bdi lang="es-Latn-CU">compró regalos</bdi>, word 2: a bare plural: any noun | `libro` | <bdi lang="es-Latn-CU">compró libros</bdi> |
| <bdi lang="es-Latn-CU">tiene hambre</bdi>, word 2: of no class: not swapped | `agua`, `casa` | none |
| <bdi lang="es-Latn-CU">hablo español</bdi>, word 2: a language: another | `libro`, `inglés` | <bdi lang="es-Latn-CU">hablo inglés</bdi> |
