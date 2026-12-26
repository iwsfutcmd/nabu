# apc phrases: agreement across words (generated)
Written by packages/core/scripts/apc-phrases.ts from packages/katantra/languages/apc and profiles/apc-Arab.standard.yaml: never by hand.
Merging across words: each phrase is its words joined by their relations (a token's `head` and `rel`). One merge: a word
merges onto its head's phrase as a lexeme merges onto its word, by its part of speech's `on` in language.yaml's
`phrase`. A subject (`nsubj`) has its person, gender and number marked on its verb (`marks`): the verb takes them, by
`mergeFor`, in place of the person lexemes it was given (Kline 2022, p. 26, 60, 95-104). A participle or an adjective that is
its predicate takes its gender and number alone: it says no person. A subject may stand before or after its verb. A noun or a
name heads a third person's phrase (`realises: {Person: '3'}`). Every form is REVIEW.

An adjective (`amod`) follows its noun and shares its gender and number (`agrees`). An owner (`nmod:poss`) follows the
noun it owns, which takes no article (the construct: bet Rami); a pronoun owner is a suffix (poss-1sg …), which brings
`Person[psor]`, `Number[psor]` and `Gender[psor]` onto its noun, never the noun's own person (ADR 0166). The object
suffixes bring `Person[obj]` and the rest likewise.

Definiteness (#261, Kline 2022, pp. 11-12; REVIEW): the article (el, hal) is a lexeme that brings `Definite=Def`; a noun
or an adjective without it is indefinite (its role's `default`). An attributive adjective shares its noun's definiteness
(`agrees`): el bet el kbir, bet kbir. So an adjective without the article after a definite noun is no attribute but its
predicate (el bet kbir, the house is big), and `findHeads` finds the noun its subject.

Deflected agreement (#474; REVIEW): a plural that names no person takes the plural or the feminine singular alike, on its
verb, its predicate and its adjective (el siyyarat ghalyin, el siyyarat ghalye). Al-Masri (2015), pp. 105 and 140, has a
non-human plural's verb feminine singular; Kline (2022), pp. 11-12, has the plural as the usual adjective for things as for
people, and the feminine singular as possible. So the course may write either (`unmarked`'s `as`), and the accept sets
take both. A noun names a person where its entry says `semantic: [person]` (ADR 0186): its plural takes the plural alone.
Not stated: the feminine plural in -at (Kline p. 12, for a few nouns; Al-Masri p. 24), which the course does not teach.

To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: `#/apc/apc-Arab/standard/phrases/w=ana>2:nsubj *ra7,perf-3ms` (words apart by spaces, each
its lexemes apart by commas, the base marked *, then `>head:rel`).

## ra7, he went: the past's person endings

| subject | | the phrase | the head |
|---|---|---|---|
| ana | I | <bdi lang="apc-Arab" dir="rtl">أنا رحت</bdi> | **ra7** + perf-1sg (in place of perf-3ms) |
| enta | you (a man) | <bdi lang="apc-Arab" dir="rtl">إنت رحت</bdi> | **ra7** + perf-2ms (in place of perf-3ms) |
| enti | you (a woman) | <bdi lang="apc-Arab" dir="rtl">إنتي رحتي</bdi> | **ra7** + perf-2fs (in place of perf-3ms) |
| huwwe | he | <bdi lang="apc-Arab" dir="rtl">هو راح</bdi> | **ra7** + perf-3ms |
| hiyye | she | <bdi lang="apc-Arab" dir="rtl">هي راحت</bdi> | **ra7** + perf-3fs (in place of perf-3ms) |
| nehna | we | <bdi lang="apc-Arab" dir="rtl">نحنا رحنا</bdi> | **ra7** + perf-1pl (in place of perf-3ms) |
| ento | you (several) | <bdi lang="apc-Arab" dir="rtl">إنتو رحتوا</bdi> | **ra7** + perf-2pl (in place of perf-3ms) |
| henne | they | <bdi lang="apc-Arab" dir="rtl">هن راحوا</bdi> | **ra7** + perf-3pl (in place of perf-3ms) |
| ebn | the son | <bdi lang="apc-Arab" dir="rtl">إبن راح</bdi> | **ra7** + perf-3ms |
| bent | the daughter | <bdi lang="apc-Arab" dir="rtl">بنت راحت</bdi> | **ra7** + perf-3fs (in place of perf-3ms) |
| wlad | the children | <bdi lang="apc-Arab" dir="rtl">ولاد راحوا</bdi> | **ra7** + perf-3pl (in place of perf-3ms) |
| siyyara | the cars | <bdi lang="apc-Arab" dir="rtl">سيارات راحوا</bdi> | **ra7** + perf-3pl (in place of perf-3ms) |
| rami | Rami | <bdi lang="apc-Arab" dir="rtl">رامي راح</bdi> | **ra7** + perf-3ms |

## byru7, he goes: the present's prefixes and endings

| subject | | the phrase | the head |
|---|---|---|---|
| ana | I | <bdi lang="apc-Arab" dir="rtl">أنا بروح</bdi> | ind + impf-1sg + **ra7** (in place of impf-3, ms.verb) |
| enta | you (a man) | <bdi lang="apc-Arab" dir="rtl">إنت بتروح</bdi> | ind + impf-2 + **ra7** + ms.verb (in place of impf-3) |
| enti | you (a woman) | <bdi lang="apc-Arab" dir="rtl">إنتي بتروحي</bdi> | ind + impf-2 + **ra7** + fs.verb (in place of impf-3, ms.verb) |
| huwwe | he | <bdi lang="apc-Arab" dir="rtl">هو بيروح</bdi> | ind + impf-3 + **ra7** + ms.verb |
| hiyye | she | <bdi lang="apc-Arab" dir="rtl">هي بتروح</bdi> | ind + impf-3fs + **ra7** (in place of impf-3, ms.verb) |
| nehna | we | <bdi lang="apc-Arab" dir="rtl">نحنا منروح</bdi> | ind + impf-1pl + **ra7** (in place of impf-3, ms.verb) |
| ento | you (several) | <bdi lang="apc-Arab" dir="rtl">إنتو بتروحوا</bdi> | ind + impf-2 + **ra7** + pl.verb (in place of impf-3, ms.verb) |
| henne | they | <bdi lang="apc-Arab" dir="rtl">هن بيروحوا</bdi> | ind + impf-3 + **ra7** + pl.verb (in place of ms.verb) |
| ebn | the son | <bdi lang="apc-Arab" dir="rtl">إبن بيروح</bdi> | ind + impf-3 + **ra7** + ms.verb |
| bent | the daughter | <bdi lang="apc-Arab" dir="rtl">بنت بتروح</bdi> | ind + impf-3fs + **ra7** (in place of impf-3, ms.verb) |
| wlad | the children | <bdi lang="apc-Arab" dir="rtl">ولاد بيروحوا</bdi> | ind + impf-3 + **ra7** + pl.verb (in place of ms.verb) |
| siyyara | the cars | <bdi lang="apc-Arab" dir="rtl">سيارات بيروحوا</bdi> | ind + impf-3 + **ra7** + pl.verb (in place of ms.verb) |
| rami | Rami | <bdi lang="apc-Arab" dir="rtl">رامي بيروح</bdi> | ind + impf-3 + **ra7** + ms.verb |

## raye7, going: a participle's gender and number

| subject | | the phrase | the head |
|---|---|---|---|
| ana | I | <bdi lang="apc-Arab" dir="rtl">أنا رايحة</bdi> | **ra7** + ptcp + fs (in place of ms) |
| enta | you (a man) | <bdi lang="apc-Arab" dir="rtl">إنت رايح</bdi> | **ra7** + ptcp + ms |
| enti | you (a woman) | <bdi lang="apc-Arab" dir="rtl">إنتي رايحة</bdi> | **ra7** + ptcp + fs (in place of ms) |
| huwwe | he | <bdi lang="apc-Arab" dir="rtl">هو رايح</bdi> | **ra7** + ptcp + ms |
| hiyye | she | <bdi lang="apc-Arab" dir="rtl">هي رايحة</bdi> | **ra7** + ptcp + fs (in place of ms) |
| nehna | we | <bdi lang="apc-Arab" dir="rtl">نحنا رايحين</bdi> | **ra7** + ptcp + pl (in place of ms) |
| ento | you (several) | <bdi lang="apc-Arab" dir="rtl">إنتو رايحين</bdi> | **ra7** + ptcp + pl (in place of ms) |
| henne | they | <bdi lang="apc-Arab" dir="rtl">هن رايحين</bdi> | **ra7** + ptcp + pl (in place of ms) |
| ebn | the son | <bdi lang="apc-Arab" dir="rtl">إبن رايح</bdi> | **ra7** + ptcp + ms |
| bent | the daughter | <bdi lang="apc-Arab" dir="rtl">بنت رايحة</bdi> | **ra7** + ptcp + fs (in place of ms) |
| wlad | the children | <bdi lang="apc-Arab" dir="rtl">ولاد رايحين</bdi> | **ra7** + ptcp + pl (in place of ms) |
| siyyara | the cars | <bdi lang="apc-Arab" dir="rtl">سيارات رايحين</bdi> | **ra7** + ptcp + pl (in place of ms) |
| rami | Rami | <bdi lang="apc-Arab" dir="rtl">رامي رايح</bdi> | **ra7** + ptcp + ms |

## mni7, well: a predicate's gender and number

| subject | | the phrase | the head |
|---|---|---|---|
| ana | I | <bdi lang="apc-Arab" dir="rtl">أنا منيحة</bdi> | **mni7** + fs (in place of ms) |
| enta | you (a man) | <bdi lang="apc-Arab" dir="rtl">إنت منيح</bdi> | **mni7** + ms |
| enti | you (a woman) | <bdi lang="apc-Arab" dir="rtl">إنتي منيحة</bdi> | **mni7** + fs (in place of ms) |
| huwwe | he | <bdi lang="apc-Arab" dir="rtl">هو منيح</bdi> | **mni7** + ms |
| hiyye | she | <bdi lang="apc-Arab" dir="rtl">هي منيحة</bdi> | **mni7** + fs (in place of ms) |
| nehna | we | <bdi lang="apc-Arab" dir="rtl">نحنا منيحين</bdi> | **mni7** + pl (in place of ms) |
| ento | you (several) | <bdi lang="apc-Arab" dir="rtl">إنتو منيحين</bdi> | **mni7** + pl (in place of ms) |
| henne | they | <bdi lang="apc-Arab" dir="rtl">هن منيحين</bdi> | **mni7** + pl (in place of ms) |
| ebn | the son | <bdi lang="apc-Arab" dir="rtl">إبن منيح</bdi> | **mni7** + ms |
| bent | the daughter | <bdi lang="apc-Arab" dir="rtl">بنت منيحة</bdi> | **mni7** + fs (in place of ms) |
| wlad | the children | <bdi lang="apc-Arab" dir="rtl">ولاد منيحين</bdi> | **mni7** + pl (in place of ms) |
| siyyara | the cars | <bdi lang="apc-Arab" dir="rtl">سيارات منيحين</bdi> | **mni7** + pl (in place of ms) |
| rami | Rami | <bdi lang="apc-Arab" dir="rtl">رامي منيح</bdi> | **mni7** + ms |

## Adjectives and owners

| | the phrase | the adjective or owner |
|---|---|---|
| a house, big | <bdi lang="apc-Arab" dir="rtl">بيت كبير</bdi> | **kbir** + ms |
| a car, big: the feminine | <bdi lang="apc-Arab" dir="rtl">سيارة كبيرة</bdi> | **kbir** + fs |
| a daughter, little: the feminine | <bdi lang="apc-Arab" dir="rtl">بنت زغيرة</bdi> | **zghir** + fs |
| children, well: the plural | <bdi lang="apc-Arab" dir="rtl">ولاد منيحين</bdi> | **mni7** + pl |
| Rami's house: the construct | <bdi lang="apc-Arab" dir="rtl">بيت رامي</bdi> | rami |
| the big house: the article on both | <bdi lang="apc-Arab" dir="rtl">البيت الكبير</bdi> | el + **kbir** + ms |
| cars, good: the plural | <bdi lang="apc-Arab" dir="rtl">سيارات منيحين</bdi> | **mni7** + pl |
| cars, good: the feminine singular, as a plural that names no person may take | <bdi lang="apc-Arab" dir="rtl">سيارات منيحة</bdi> | **mni7** + fs |
| the good cars, in the feminine singular | <bdi lang="apc-Arab" dir="rtl">السيارات المنيحة</bdi> | el + **mni7** + fs |

## Prepositions and determiners

A preposition (`case`) stands before its noun, which may be definite or not and does not change (Kline 2022, p. 50); so
does a determiner (`det`). The article brings `Definite=Def` onto its noun from a word of its own (Arabizi el bet) as it
does inside one word (البيت), and so does a preposition written with it (3al bet), whose token states `det` (#560).
REVIEW.

| | the phrase |
|---|---|
| a preposition before an indefinite noun | <bdi lang="apc-Arab" dir="rtl">ب بيت</bdi> |
| before a definite noun | <bdi lang="apc-Arab" dir="rtl">مع البنت</bdi> |
| before a name | <bdi lang="apc-Arab" dir="rtl">من بيروت</bdi> |
| the article a word apart, on the noun and its adjective | <bdi lang="apc-Arab" dir="rtl">ال بيت ال كبير</bdi> |
| a preposition written with the article | <bdi lang="apc-Arab" dir="rtl">عال بيت ال كبير</bdi> |
| a determiner that brings no definiteness | <bdi lang="apc-Arab" dir="rtl">كل يوم</bdi> |
| refused: a preposition after its noun | ✗ attach b (at before) |
| refused: an attribute with the article, a word apart, after a noun without it | ✗ twice Definite (2, bet) |

## What the rules refuse

| | |
|---|---|
| ✗ twice Gender (ms, siyyara) | An adjective that does not agree: a car is feminine, kbir masculine. |
| ✗ attach kbir (at after) | An adjective before its noun: it follows it (`at: after`). |
| ✗ twice Person (1, 2) | Two subjects marking two persons on one verb: the person is marked twice. |
| ✗ twice Number (fs, wlad) | A feminine singular beside a plural that names people: children are people. |
| ✗ twice Number (ms, siyyara) | A masculine singular beside a plural: neither the plural nor the feminine singular. |
| ✗ twice Definite (el, bet) | An attribute with the article after a noun without it: a house is indefinite. |

## Heads found by the merge

A course's tokens may state no head: core `findHeads` finds them by the same merge. A word attaches onto another by a
relation of its part of speech's `on` only where the two, merged, are what the sentence writes and the head marks a value
the word decides. Where two heads would take a word (two predicates joined by w or aw, a subject in two clauses, a name
called beside a pronoun: Rami, enta jou3an?, a time or place noun beside the subject: el ta2s 7elo el yom), the course
states it on its token (`n`, `head`, `rel`; the time or place noun `obl`, an ordinal's noun `nmod`). Each row is a
course sentence's tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
| s.past.1: a verb with no subject: nothing to find | <bdi lang="apc-Arab" dir="rtl">رحت</bdi> | none |  |
| ana-ra7t: the verb's ending marks its subject | <bdi lang="apc-Arab" dir="rtl">أنا رحت</bdi> | 1 → 2 nsubj |  |
| hiyye-lebneniyye: a predicate's gender and number mark its subject | <bdi lang="apc-Arab" dir="rtl">هي لبنانية</bdi> | 1 → 2 nsubj |  |
| bet-kbir: a noun and an adjective that could head each other: neither is found | <bdi lang="apc-Arab" dir="rtl">بيت كبير</bdi> | none |  |
| ebn-ra7: a noun beside a verb that may leave its subject out: not proven | <bdi lang="apc-Arab" dir="rtl">إبن راح</bdi> | none |  |
| el-bet-kbir: a bare adjective after a definite noun: its predicate, the noun its subject | <bdi lang="apc-Arab" dir="rtl">البيت كبير</bdi> | 1 → 2 nsubj |  |
| el-siyyarat-mni7a: a feminine singular predicate beside a plural that names no person: the plural its subject | <bdi lang="apc-Arab" dir="rtl">السيارات منيحة</bdi> | 1 → 2 nsubj |  |
| el-wlad-mni7a: the same beside a plural that names people: not its subject | <bdi lang="apc-Arab" dir="rtl">الولاد منيحة</bdi> | none |  |
| el-bet-el-kbir: the article on both: an attribute, or a definite predicate (the house is the big one): neither is found | <bdi lang="apc-Arab" dir="rtl">البيت الكبير</bdi> | none |  |

## Left out

What the prompt does not decide, the learner may choose (ADR 0085): the phrase says what a sentence may leave out (core
`phraseVariants`, language.yaml `drop`), and the one merge makes each variant. A subject pronoun may be left out before a
verb that says its person; never beside a participle or an adjective, which say none (ana ray7a, ana fer7ane); a noun
subject never is. A plural that names no person has its verb, predicate or adjective in the plural or the feminine singular
(#474). A composed sentence (`open`, ADR 0171), which no persons tag decides, takes either gender after ana. `nabu variants ../courses/apc --write` adds them to the accept sets. Every row is REVIEW.

| phrase | the variants |
|---|---|
| <bdi lang="apc-Arab" dir="rtl">أنا رحت</bdi>: the past's ending says I | <bdi lang="apc-Arab" dir="rtl">رحت</bdi> |
| <bdi lang="apc-Arab" dir="rtl">هي بتروح</bdi>: the present's prefix says she | <bdi lang="apc-Arab" dir="rtl">بتروح</bdi> |
| <bdi lang="apc-Arab" dir="rtl">أنا رايحة</bdi>: a participle says no person: the pronoun stays | none |
| <bdi lang="apc-Arab" dir="rtl">هي لبنانية</bdi>: a predicate says no person: the pronoun stays | none |
| <bdi lang="apc-Arab" dir="rtl">بنت راحت</bdi>: a noun subject stays | none |
| <bdi lang="apc-Arab" dir="rtl">سيارات راحوا</bdi>: a plural that names no person: its verb plural or feminine singular | <bdi lang="apc-Arab" dir="rtl">سيارات راحت</bdi> |
| <bdi lang="apc-Arab" dir="rtl">سيارات راحت</bdi>: the same, written in the feminine singular | <bdi lang="apc-Arab" dir="rtl">سيارات راحوا</bdi> |
| <bdi lang="apc-Arab" dir="rtl">سيارات بيروحوا</bdi>: the present | <bdi lang="apc-Arab" dir="rtl">سيارات بتروح</bdi> |
| <bdi lang="apc-Arab" dir="rtl">سيارات رايحين</bdi>: a participle | <bdi lang="apc-Arab" dir="rtl">سيارات رايحة</bdi> |
| <bdi lang="apc-Arab" dir="rtl">السيارات منيحين</bdi>: a predicate | <bdi lang="apc-Arab" dir="rtl">السيارات منيحة</bdi> |
| <bdi lang="apc-Arab" dir="rtl">سيارات منيحين</bdi>: an adjective | <bdi lang="apc-Arab" dir="rtl">سيارات منيحة</bdi> |
| <bdi lang="apc-Arab" dir="rtl">السيارات المنيحة</bdi>: an adjective with the article, written in the feminine singular | <bdi lang="apc-Arab" dir="rtl">السيارات المنيحين</bdi> |
| <bdi lang="apc-Arab" dir="rtl">السيارات المنيحين راحوا</bdi>: an adjective and a verb, each either way | <bdi lang="apc-Arab" dir="rtl">السيارات المنيحة راحوا</bdi><br><bdi lang="apc-Arab" dir="rtl">السيارات المنيحين راحت</bdi><br><bdi lang="apc-Arab" dir="rtl">السيارات المنيحة راحت</bdi> |
| <bdi lang="apc-Arab" dir="rtl">ولاد راحوا</bdi>: a plural that names people: the plural alone | none |
| <bdi lang="apc-Arab" dir="rtl">ولاد منيحين</bdi>: its adjective too | none |
| <bdi lang="apc-Arab" dir="rtl">سيارة راحت</bdi>: one thing: its own gender | none |
| <bdi lang="apc-Arab" dir="rtl">أنا فرحانة</bdi>: composed (open): ana says no gender, so the predicate takes either | <bdi lang="apc-Arab" dir="rtl">أنا فرحان</bdi> |
| <bdi lang="apc-Arab" dir="rtl">أنا رحت</bdi>: composed (open): the past's I says no gender, so nothing more | <bdi lang="apc-Arab" dir="rtl">رحت</bdi> |
| <bdi lang="apc-Arab" dir="rtl">هي لبنانية</bdi>: composed (open): hiyye says her gender, so nothing more | none |
