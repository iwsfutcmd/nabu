# grc phrases: agreement and government across words (generated)
Written by packages/core/scripts/grc-phrases.ts from lexicons/grc and profiles/grc-Grek.polytonic.yaml: never by hand.
Merging across words: each phrase is its words joined by their relations (a token's `head` and `rel`). One merge: a word
merges onto its head's phrase as a lexeme merges onto its word, by its part of speech's `on` in language.yaml's
`phrase`. Every ruling here is REVIEW (drafted 2026-12-18, #59, from the Cambridge Grammar of Classical Greek, CGCG).

- A subject (`nsubj`) is nominative (`as`) and has its person and number marked on its verb (`marks`): the verb takes
  them, by `mergeFor`, in place of the ending it was given (CGCG 27.1). A noun or a name heads a third person's phrase
  (`realises: {Person: '3'}`); the personal pronouns store their person, the others the third. Word order is free, so
  no side is stated.
- A neuter plural subject takes a singular verb (τὰ ζῷα τρέχει, CGCG 27.2): the merge marks the plural, and the accept
  set takes the singular too (`unmarked: leave Number` where Gender=Neut, Number=Plur, while the subject stands).
- A first or second person's pronoun may be left out, since the ending says it (`drop`, where Person is 1 or 2: CGCG
  29.1); a third person's (αὐτός, οὗτος) says more than the ending, and stays.
- In a copular sentence the subject depends on the copula (εἰμί), whose ending says its person, where UD would hang it
  on the predicate: a departure, as fa's and bar's. The course hangs a predicate adjective on its subject (`amod`).
- The article (`det`), a possessive (ἐμός) and an adjective (`amod`) take their noun's gender, number and case
  (`agrees`, CGCG 26.1, 28.1); so does a demonstrative beside a noun (οὗτος ὁ ἀνήρ).
- A preposition (`case`) governs its noun's case: its own `Case` (UD's convention), which its noun's phrase must have
  (`agrees`). ἐπί and παρά store two (Acc,Gen: by meaning, CGCG 31.8); a word fits any of them. A preposition is
  of class `preposition`, which keeps the nominal stems' rules off it.
- An owner beside a noun (`nmod:poss`) is genitive (ἡ Κύρου μήτηρ: CGCG 30.28).
- A neuter's one form as subject and object (dir.sg, Acc,Nom,Voc) fits a subject's nominative: a value a lexeme brings
  may be several, as one a base stores (core's `fitsGiven`).

To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: `#/grc/grc-Grek/polytonic/phrases/w=*ego,nom>2:nsubj *lego,pres,1sg` (words apart by spaces,
each its lexemes apart by commas, the base marked *, then `>head:rel`). Words are spelled alone, each with its own accent:
a grave before the next word is the course's, not the rules' (#226).

## εἰμί, εἶ, ἐστί: εἰμί (to be)

| subject | | the phrase | the verb |
|---|---|---|---|
| ἐγώ | I | <bdi lang="grc">ἐγώ εἰμί</bdi> | **eimi** + pres + 1sg |
| σύ | you (one) | <bdi lang="grc">σύ εἶ</bdi> | **eimi** + pres + 2sg (in place of 1sg) |
| αὐτός | he (himself) | <bdi lang="grc">αὐτός ἐστίν</bdi> | **eimi** + pres + 3sg (in place of 1sg) |
| οὗτος | this man, he | <bdi lang="grc">οὗτος ἐστίν</bdi> | **eimi** + pres + 3sg (in place of 1sg) |
| ἡμεῖς | we | <bdi lang="grc">ἡμεῖς ἐσμέν</bdi> | **eimi** + pres + 1pl (in place of 1sg) |
| ὑμεῖς | you (several) | <bdi lang="grc">ὑμεῖς ἐστέ</bdi> | **eimi** + pres + 2pl (in place of 1sg) |
| οὗτοι | these men, they | <bdi lang="grc">οὗτοι εἰσίν</bdi> | **eimi** + pres + 3pl (in place of 1sg) |
| πατήρ | father | <bdi lang="grc">πατήρ ἐστίν</bdi> | **eimi** + pres + 3sg (in place of 1sg) |
| παῖδες | children | <bdi lang="grc">παῖδες εἰσίν</bdi> | **eimi** + pres + 3pl (in place of 1sg) |
| παιδίον | baby (neuter) | <bdi lang="grc">παιδίον ἐστίν</bdi> | **eimi** + pres + 3sg (in place of 1sg) |

## λέγω, λέγεις, λέγει: a regular verb

| subject | | the phrase | the verb |
|---|---|---|---|
| ἐγώ | I | <bdi lang="grc">ἐγώ λέγω</bdi> | **lego** + pres + 1sg |
| σύ | you (one) | <bdi lang="grc">σύ λέγεις</bdi> | **lego** + pres + 2sg (in place of 1sg) |
| αὐτός | he (himself) | <bdi lang="grc">αὐτός λέγει</bdi> | **lego** + pres + 3sg (in place of 1sg) |
| οὗτος | this man, he | <bdi lang="grc">οὗτος λέγει</bdi> | **lego** + pres + 3sg (in place of 1sg) |
| ἡμεῖς | we | <bdi lang="grc">ἡμεῖς λέγομεν</bdi> | **lego** + pres + 1pl (in place of 1sg) |
| ὑμεῖς | you (several) | <bdi lang="grc">ὑμεῖς λέγετε</bdi> | **lego** + pres + 2pl (in place of 1sg) |
| οὗτοι | these men, they | <bdi lang="grc">οὗτοι λέγουσιν</bdi> | **lego** + pres + 3pl (in place of 1sg) |
| πατήρ | father | <bdi lang="grc">πατήρ λέγει</bdi> | **lego** + pres + 3sg (in place of 1sg) |
| παῖδες | children | <bdi lang="grc">παῖδες λέγουσιν</bdi> | **lego** + pres + 3pl (in place of 1sg) |
| παιδίον | baby (neuter) | <bdi lang="grc">παιδίον λέγει</bdi> | **lego** + pres + 3sg (in place of 1sg) |

## ὁρῶ, ὁρᾷς, ὁρᾷ: a contract verb

| subject | | the phrase | the verb |
|---|---|---|---|
| ἐγώ | I | <bdi lang="grc">ἐγώ ὁρῶ</bdi> | **horao** + pres + 1sg |
| σύ | you (one) | <bdi lang="grc">σύ ὁρᾷς</bdi> | **horao** + pres + 2sg (in place of 1sg) |
| αὐτός | he (himself) | <bdi lang="grc">αὐτός ὁρᾷ</bdi> | **horao** + pres + 3sg (in place of 1sg) |
| οὗτος | this man, he | <bdi lang="grc">οὗτος ὁρᾷ</bdi> | **horao** + pres + 3sg (in place of 1sg) |
| ἡμεῖς | we | <bdi lang="grc">ἡμεῖς ὁρῶμεν</bdi> | **horao** + pres + 1pl (in place of 1sg) |
| ὑμεῖς | you (several) | <bdi lang="grc">ὑμεῖς ὁρᾶτε</bdi> | **horao** + pres + 2pl (in place of 1sg) |
| οὗτοι | these men, they | <bdi lang="grc">οὗτοι ὁρῶσιν</bdi> | **horao** + pres + 3pl (in place of 1sg) |
| πατήρ | father | <bdi lang="grc">πατήρ ὁρᾷ</bdi> | **horao** + pres + 3sg (in place of 1sg) |
| παῖδες | children | <bdi lang="grc">παῖδες ὁρῶσιν</bdi> | **horao** + pres + 3pl (in place of 1sg) |
| παιδίον | baby (neuter) | <bdi lang="grc">παιδίον ὁρᾷ</bdi> | **horao** + pres + 3sg (in place of 1sg) |

## ἔλεγον, ἔλεγες, ἔλεγε: the imperfect

| subject | | the phrase | the verb |
|---|---|---|---|
| ἐγώ | I | <bdi lang="grc">ἐγώ ἔλεγον</bdi> | **lego** + impf + 1sg |
| σύ | you (one) | <bdi lang="grc">σύ ἔλεγες</bdi> | **lego** + impf + 2sg (in place of 1sg) |
| αὐτός | he (himself) | <bdi lang="grc">αὐτός ἔλεγεν</bdi> | **lego** + impf + 3sg (in place of 1sg) |
| οὗτος | this man, he | <bdi lang="grc">οὗτος ἔλεγεν</bdi> | **lego** + impf + 3sg (in place of 1sg) |
| ἡμεῖς | we | <bdi lang="grc">ἡμεῖς ἐλέγομεν</bdi> | **lego** + impf + 1pl (in place of 1sg) |
| ὑμεῖς | you (several) | <bdi lang="grc">ὑμεῖς ἐλέγετε</bdi> | **lego** + impf + 2pl (in place of 1sg) |
| οὗτοι | these men, they | <bdi lang="grc">οὗτοι ἔλεγον</bdi> | **lego** + impf + 3pl (in place of 1sg) |
| πατήρ | father | <bdi lang="grc">πατήρ ἔλεγεν</bdi> | **lego** + impf + 3sg (in place of 1sg) |
| παῖδες | children | <bdi lang="grc">παῖδες ἔλεγον</bdi> | **lego** + impf + 3pl (in place of 1sg) |
| παιδίον | baby (neuter) | <bdi lang="grc">παιδίον ἔλεγεν</bdi> | **lego** + impf + 3sg (in place of 1sg) |

## The noun phrase: the article takes the noun's values

Each article is given bare: the merge finds its gender, number and case.

| noun | case | the phrase | the article |
|---|---|---|---|
| πατήρ, father (masculine) | nom.sg | <bdi lang="grc">ὁ πατήρ</bdi> | **ho** + masc + nom.sg |
| πατήρ, father (masculine) | gen.sg | <bdi lang="grc">τοῦ πατρός</bdi> | **ho** + masc + gen.sg |
| πατήρ, father (masculine) | dat.sg | <bdi lang="grc">τῷ πατρί</bdi> | **ho** + masc + dat.sg |
| πατήρ, father (masculine) | acc.sg | <bdi lang="grc">τόν πατέρα</bdi> | **ho** + masc + acc.sg |
| πατήρ, father (masculine) | nom.pl | <bdi lang="grc">οἱ πατέρες</bdi> | **ho** + masc + nom.pl |
| μήτηρ, mother (feminine) | nom.sg | <bdi lang="grc">ἡ μήτηρ</bdi> | **ho** + fem + nom.sg |
| μήτηρ, mother (feminine) | gen.sg | <bdi lang="grc">τῆς μητρός</bdi> | **ho** + fem + gen.sg |
| μήτηρ, mother (feminine) | acc.sg | <bdi lang="grc">τήν μητέρα</bdi> | **ho** + fem + acc.sg |
| ὁδός, road (feminine in -ος) | nom.sg | <bdi lang="grc">ἡ ὁδός</bdi> | **ho** + fem + nom.sg |
| ὁδός, road (feminine in -ος) | acc.sg | <bdi lang="grc">τήν ὁδόν</bdi> | **ho** + fem + acc.sg |
| τέκνον, child (neuter) | dir.sg | <bdi lang="grc">τό τέκνον</bdi> | **ho** + neut + dir.sg |
| τέκνον, child (neuter) | gen.sg | <bdi lang="grc">τοῦ τέκνου</bdi> | **ho** + neut + gen.sg |
| τέκνον, child (neuter) | dat.sg | <bdi lang="grc">τῷ τέκνῳ</bdi> | **ho** + neut + dat.sg |
| τέκνον, child (neuter) | dir.pl | <bdi lang="grc">τά τέκνα</bdi> | **ho** + neut + dir.pl |
| θάλαττα, sea (feminine) | nom.sg | <bdi lang="grc">ἡ θάλαττα</bdi> | **ho** + fem + nom.sg |
| θάλαττα, sea (feminine) | gen.sg | <bdi lang="grc">τῆς θαλάττης</bdi> | **ho** + fem + gen.sg |
| θάλαττα, sea (feminine) | acc.sg | <bdi lang="grc">τήν θάλατταν</bdi> | **ho** + fem + acc.sg |

## The adjective and the possessive

Given bare, as the article.

| phrase | the words |
|---|---|
| the wise man | <bdi lang="grc">ὁ σοφός ἀνήρ</bdi> |
| the wise woman (object) | <bdi lang="grc">τήν σοφήν γυναῖκα</bdi> |
| my father | <bdi lang="grc">ὁ ἐμός πατήρ</bdi> |
| of my mother | <bdi lang="grc">τῆς ἐμῆς μητρός</bdi> |
| this man | <bdi lang="grc">οὗτος ὁ ἀνήρ</bdi> |

## Prepositions govern the case

| preposition | governs | the phrase |
|---|---|---|
| eis | accusative | <bdi lang="grc">εἰς τήν οἰκίαν</bdi> |
| pros | accusative | <bdi lang="grc">πρός τήν θάλατταν</bdi> |
| ek | genitive | <bdi lang="grc">ἐκ τῆς οἰκίας</bdi> |
| meta | genitive | <bdi lang="grc">μετά τῆς μητρός</bdi> |
| en | dative | <bdi lang="grc">ἐν τῇ οἰκίᾳ</bdi> |
| epi | accusative (onto) | <bdi lang="grc">ἐπί τήν ὁδόν</bdi> |
| epi | genitive (on) | <bdi lang="grc">ἐπί τῆς ὁδοῦ</bdi> |
| para | genitive (from) | <bdi lang="grc">παρά τοῦ πατρός</bdi> |
| para | accusative (to) | <bdi lang="grc">παρά τόν πατέρα</bdi> |

## The owner

| phrase | the words |
|---|---|
| Cyrus's mother | <bdi lang="grc">ἡ Κύρου μήτηρ</bdi> |
| the child's father | <bdi lang="grc">ὁ τοῦ παιδός πατήρ</bdi> |

## What the rules refuse

| | |
|---|---|
| ✗ twice Case (en, oikia) | ἐν with an accusative: ἐν governs the dative. |
| ✗ twice Case (eis, oikia) | εἰς with a genitive: εἰς governs the accusative. |
| ✗ twice Gender (fem, pater) | A feminine article before a masculine noun: the article takes its noun's gender. |
| ✗ twice Number (nom.sg, pater) | A singular article before a plural noun. |
| ✗ twice Case (acc.sg, pater) | An accusative article before a nominative noun. |
| ✗ twice Case (acc.sg, lego) | A subject in the accusative: a subject is nominative. |
| ✗ twice Case (acc.sg, meter) | An owner in the accusative: an owner is genitive. |
| ✗ twice Person (1, 2) | Two subjects marking two persons on one verb. |

## Heads found by the merge

A course's tokens may state no head: core `findHeads` finds them by the same merge. A word attaches onto another by a
relation of its part of speech's `on` only where the two, merged, are what the sentence writes and the head marks a value
the word decides: its person and number. So a pronoun subject is found; an article, an adjective or a preposition is not
(agreement proves no head), and a sentence that needs one states it. A noun's case and number come in one lexeme
(nom.sg); a value no host marks onto a noun is its own, so a noun subject is found like a pronoun (#249). Of two
nominatives beside one verb neither is proven, and both stay unsettled, unless the verb marks more of one (a pronoun's
person beside a noun's number) or one's case is its alone (a neuter's dir.sg is Acc,Nom,Voc). Beside εἰμί the noun with
the article is described, the subject, and the other said of it (ὁ Ἀσκληπιὸς θεός ἐστιν), else a name beside a common
noun (Ξανθίππη μήτηρ ἐστίν), by the role each slot of εἰμί's frame plays (language.yaml `roles`, ADR 0190); where that is
wrong (Ξανθίππη ἡ Σωκράτους γυνή ἐστιν, a name and an article) the source states both. A subject two verbs would take (ἐγὼ δέ, ὥσπερ οὖν οὐκ οἶδα, οὐδὲ
οἴομαι) is stated on its token in the source (`n`, `head`, `rel`), to the main clause's verb. Each row is a course
sentence's tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
| s.01.16: the verb's ending marks its subject | `tis,masc,nom.sg *eimi,pres,2sg *sy,nom` | 3 → 2 nsubj |  |
| s.01.22: a pronoun subject before its verb | <bdi lang="grc">ἐγώ εἰμί</bdi> | 1 → 2 nsubj |  |
| s.10.27: a subject two verbs would take: unsettled | <bdi lang="grc">ἐγώ δέ ὥσπερ οὖν οὐ οἶδα οὐδέ οἴομαι</bdi> | none | 1: 6 nsubj or 8 nsubj |
| s.02.20: a noun subject, its case and number in one lexeme | `ho,masc,nom.sg *pater,nom.sg *hyios,acc.sg *echo,pres,3sg` | 2 → 4 nsubj |  |
| s.08.28: two nominatives beside εἰμί: the one with the article is described | `ho,masc,nom.sg *asklepios,nom.sg *theos,nom.sg *eimi,pres,3sg` | 2 → 4 nsubj, 3 → 4 xcomp |  |
| s.02.11: two nominatives with no article: the name is described | <bdi lang="grc">Ξανθίππη μήτηρ ἐστίν</bdi> | 1 → 3 nsubj, 2 → 3 xcomp |  |
| s.01.44: two joined by a conjunction: unsettled | <bdi lang="grc">ἡμέρα ἐστίν ἤ νύξ</bdi> | none | 1: 2 nsubj; 4: 2 nsubj |
| s.10.285: a neuter plural fits both slots of εἰμί and agrees in neither: no predicate | `ho,neut,dir.pl *oikidion,dir.pl entautha *eimi,pres,3sg` | none |  |
| s.10.43: a nominative beside a neuter's Acc,Nom,Voc: the nominative alone is the subject | `ho,fem,nom.sg *meter,nom.sg ho,neut,dir.sg *paidion,dir.sg *thelazo,aor,3sg` | 2 → 5 nsubj |  |

## Left out, and left unmarked

What the prompt does not decide, the learner may choose (ADR 0085): the phrase says what a sentence may leave out or leave
unmarked (core `phraseVariants`, language.yaml `drop` and `unmarked`), and the one merge makes each variant. The course
keeps writing what it writes. A pronoun a postpositive leans on (ἐγὼ μέν, σὺ δέ: lexemes.yaml `postpositive`) is never
left out: the particle would stand first. `nabu variants ../courses/grc --write` adds the variants to the accept sets.

| phrase | the variants |
|---|---|
| <bdi lang="grc">ἐγώ λέγω</bdi>: ἐγώ: left out | <bdi lang="grc">λέγω</bdi> |
| <bdi lang="grc">σύ εἶ</bdi>: σύ: left out | <bdi lang="grc">εἶ</bdi> |
| <bdi lang="grc">ἡμεῖς ὁρῶμεν</bdi>: ἡμεῖς: left out | <bdi lang="grc">ὁρῶμεν</bdi> |
| <bdi lang="grc">οὗτος λέγει</bdi>: οὗτος: stays | none |
| <bdi lang="grc">ἐγώ μέν ἄνω εἰμί</bdi>: ἐγὼ μὲν: stays, since μέν leans on it (postpositive) | none |
| <bdi lang="grc">πατήρ λέγει</bdi>: a noun: stays | none |
| <bdi lang="grc">τά ὄρη εἰσίν</bdi>: a neuter plural: the singular verb too | <bdi lang="grc">τά ὄρη ἐστίν</bdi> |
| <bdi lang="grc">οἱ παῖδες λέγουσιν</bdi>: a masculine plural: plural only | none |
