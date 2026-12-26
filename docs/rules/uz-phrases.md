# uz subjects and possessors: agreement across words (generated)
Written by packages/core/scripts/uz-phrases.ts from packages/katantra/languages/uz and profiles/uz-Latn.standard.yaml and
uz-Cyrl.standard.yaml: never by hand. Merging across words: each phrase is its words joined by their relations (a token's
`head` and `rel`). One merge: a word merges onto its head's phrase as a lexeme merges onto its word, by its part of
speech's `on` in language.yaml's `phrase`. A subject (`nsubj`, in the nominative) stands before its head and has its
person and number marked there (`marks`): its head takes them, by `mergeFor`, in place of the person ending or copula it
was given. A possessor (`nmod:poss`, in the genitive) has its person and number marked on the noun it owns, as the
possessive's layered values (`Person[psor]`, `Number[psor]`, `Polite[psor]`: UD's layer for the possessor). A value no
lexeme of the head can bring is left unmarked (the third person singular: keldi), and a value the subject leaves open
may be brought beside one it marks (sizlar's -ngiz, which says Polite=Form, beside -lar). A noun or a name heads a third
person's phrase (`realises: {Person: '3'}`). Every form is REVIEW.
To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: `#/uz/uz-Latn/standard/phrases/w=*men,nom>2:nsubj *kelmoq,past,p3` (words apart by spaces,
each its lexemes apart by commas, the base marked *, then `>head:rel`).

Uzbek drops its subject and possessor pronouns where the head still marks them (REVIEW), and a
verb with a third person plural subject may leave its -lar out (ular keldi beside ular keldilar): the tables give the form
the subject marks whole.

## keldim, I came: the past's person endings

| subject | | the phrase | the head |
|---|---|---|---|
| men | I | men keldim <bdi lang="uz-Cyrl">мен келдим</bdi> | **kelmoq** + past + past-1sg |
| sen | you (one, familiar) | sen kelding <bdi lang="uz-Cyrl">сен келдинг</bdi> | **kelmoq** + past + past-2sg (in place of past-1sg) |
| siz | you (polite) | siz keldingiz <bdi lang="uz-Cyrl">сиз келдингиз</bdi> | **kelmoq** + past + past-2 (in place of past-1sg) |
| sizlar | you (several: sizlar) | sizlar keldingizlar <bdi lang="uz-Cyrl">сизлар келдингизлар</bdi> | **kelmoq** + past + past-2 + pl (in place of past-1sg) |
| biz | we | biz keldik <bdi lang="uz-Cyrl">биз келдик</bdi> | **kelmoq** + past + past-1pl (in place of past-1sg) |
| u | he, she, it | u keldi <bdi lang="uz-Cyrl">у келди</bdi> | **kelmoq** + past + p3 (in place of past-1sg) |
| ular | they | ular keldilar <bdi lang="uz-Cyrl">улар келдилар</bdi> | **kelmoq** + past + p3 + p3pl (in place of past-1sg) |
| ota | the father | ota keldi <bdi lang="uz-Cyrl">ота келди</bdi> | **kelmoq** + past + p3 (in place of past-1sg) |
| otalar | the fathers | otalar keldilar <bdi lang="uz-Cyrl">оталар келдилар</bdi> | **kelmoq** + past + p3 + p3pl (in place of past-1sg) |

## boraman, I go: the present-future's endings, the copula's

| subject | | the phrase | the head |
|---|---|---|---|
| men | I | men boraman <bdi lang="uz-Cyrl">мен бораман</bdi> | **bormoq** + pres + cop-1sg |
| sen | you (one, familiar) | sen borasan <bdi lang="uz-Cyrl">сен борасан</bdi> | **bormoq** + pres + cop-2sg (in place of cop-1sg) |
| siz | you (polite) | siz borasiz <bdi lang="uz-Cyrl">сиз борасиз</bdi> | **bormoq** + pres + cop-2 (in place of cop-1sg) |
| sizlar | you (several: sizlar) | sizlar borasizlar <bdi lang="uz-Cyrl">сизлар борасизлар</bdi> | **bormoq** + pres + cop-2 + pl (in place of cop-1sg) |
| biz | we | biz boramiz <bdi lang="uz-Cyrl">биз борамиз</bdi> | **bormoq** + pres + cop-1pl (in place of cop-1sg) |
| u | he, she, it | u boradi <bdi lang="uz-Cyrl">у боради</bdi> | **bormoq** + pres + pres-3sg (in place of cop-1sg) |
| ular | they | ular boradilar <bdi lang="uz-Cyrl">улар борадилар</bdi> | **bormoq** + pres + pres-3sg + p3pl (in place of cop-1sg) |
| ota | the father | ota boradi <bdi lang="uz-Cyrl">ота боради</bdi> | **bormoq** + pres + pres-3sg (in place of cop-1sg) |
| otalar | the fathers | otalar boradilar <bdi lang="uz-Cyrl">оталар борадилар</bdi> | **bormoq** + pres + pres-3sg + p3pl (in place of cop-1sg) |

## talabaman, I am a student: the copula on a predicate

| subject | | the phrase | the head |
|---|---|---|---|
| men | I | men talabaman <bdi lang="uz-Cyrl">мен талабаман</bdi> | **talaba** + nom + cop-1sg |
| sen | you (one, familiar) | sen talabasan <bdi lang="uz-Cyrl">сен талабасан</bdi> | **talaba** + nom + cop-2sg (in place of cop-1sg) |
| siz | you (polite) | siz talabasiz <bdi lang="uz-Cyrl">сиз талабасиз</bdi> | **talaba** + nom + cop-2 (in place of cop-1sg) |
| sizlar | you (several: sizlar) | sizlar talabasizlar <bdi lang="uz-Cyrl">сизлар талабасизлар</bdi> | **talaba** + nom + cop-2 + pl (in place of cop-1sg) |
| biz | we | biz talabamiz <bdi lang="uz-Cyrl">биз талабамиз</bdi> | **talaba** + nom + cop-1pl (in place of cop-1sg) |
| u | he, she, it | u talaba <bdi lang="uz-Cyrl">у талаба</bdi> | **talaba** + nom (in place of cop-1sg) |
| ular | they | ular talabalar <bdi lang="uz-Cyrl">улар талабалар</bdi> | **talaba** + pl + nom (in place of cop-1sg) |
| ota | the father | ota talaba <bdi lang="uz-Cyrl">ота талаба</bdi> | **talaba** + nom (in place of cop-1sg) |
| otalar | the fathers | otalar talabalar <bdi lang="uz-Cyrl">оталар талабалар</bdi> | **talaba** + pl + nom (in place of cop-1sg) |

## A possessor and its noun: kitobim, my book

| possessor | | the phrase | the noun |
|---|---|---|---|
| men | I | mening kitobim <bdi lang="uz-Cyrl">менинг китобим</bdi> | **kitob** + poss-1sg + nom |
| sen | you (one, familiar) | sening kitobing <bdi lang="uz-Cyrl">сенинг китобинг</bdi> | **kitob** + poss-2sg + nom (in place of poss-1sg) |
| siz | you (polite) | sizning kitobingiz <bdi lang="uz-Cyrl">сизнинг китобингиз</bdi> | **kitob** + poss-2 + nom (in place of poss-1sg) |
| sizlar | you (several: sizlar) | sizlarning kitobingiz <bdi lang="uz-Cyrl">сизларнинг китобингиз</bdi> | **kitob** + poss-2 + nom (in place of poss-1sg) |
| biz | we | bizning kitobimiz <bdi lang="uz-Cyrl">бизнинг китобимиз</bdi> | **kitob** + poss-1pl + nom (in place of poss-1sg) |
| u | he, she, it | uning kitobi <bdi lang="uz-Cyrl">унинг китоби</bdi> | **kitob** + poss-3 + nom (in place of poss-1sg) |
| ular | they | ularning kitobi <bdi lang="uz-Cyrl">уларнинг китоби</bdi> | **kitob** + poss-3 + nom (in place of poss-1sg) |
| ota | the father | otaning kitobi <bdi lang="uz-Cyrl">отанинг китоби</bdi> | **kitob** + poss-3 + nom (in place of poss-1sg) |
| otalar | the fathers | otalarning kitobi <bdi lang="uz-Cyrl">оталарнинг китоби</bdi> | **kitob** + poss-3 + nom (in place of poss-1sg) |

## What the rules refuse

| | |
|---|---|
| ✗ attach men (at before) | A subject after its verb: a subject stands before its head (`at: before`). |
| ✗ twice Person (1, 2) | Two subjects marking two persons on one verb: the person is marked twice. |
| ✗ twice Case (nom, kitob) | A possessor in the nominative: a possessor is in the genitive (`as`). |

## Heads found by the merge

A course's tokens state no head: core `findHeads` finds them by the same merge. A word attaches onto another by a relation
of its part of speech's `on` only where the two, merged, are what the sentence writes and the head marks a value the word
decides: its person and number, never one its part of speech brings of itself (a noun's third person). A word that more
than one head would take is left unsettled: a subject shared by two clauses (Men ketdim, chunki band edim), a possessor
before two owned nouns (Mening akam yoʻq, opam bor). `nabu heads` does not read a head a token states yet, so these stay
unsettled (9 in the course, 2026-12-16); each is a right reading either way. Each row is a course sentence's tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
| s.15: the predicate's copula marks its subject | men Azizman <bdi lang="uz-Cyrl">мен Азизман</bdi> | 1 → 2 nsubj |  |
| s.cv07.1: the verb's ending marks its subject | men uchrashdim <bdi lang="uz-Cyrl">мен учрашдим</bdi> | 1 → 2 nsubj |  |
| possessor: the possessive marks its possessor | mening kitobim <bdi lang="uz-Cyrl">менинг китобим</bdi> | 1 → 2 nmod:poss |  |
| s.cf04.15: a plural object takes -lar too: unsettled | ular qutilarni ochadilar <bdi lang="uz-Cyrl">улар қутиларни очадилар</bdi> | none | 1: 2 nsubj or 3 nsubj |
| s.cv07.10: a third person: the verb's zero marks it | u qaytdi <bdi lang="uz-Cyrl">у қайтди</bdi> | 1 → 2 nsubj |  |

## Left out, left unmarked

What the prompt does not decide, the learner may choose (ADR 0085): the phrase says what a sentence may leave out (core
`phraseVariants`, language.yaml `drop` and `unmarked`), and the one merge makes each variant. A subject or possessor
pronoun may be left out where its head still marks one of its values; a third person plural's -lar may be left out on the
verb or the copula; a noun subject or possessor is never left out. `nabu variants ../courses/uz --write` adds them to
the accept sets. Every row is REVIEW.

| phrase | the variants |
|---|---|
| men keldim <bdi lang="uz-Cyrl">мен келдим</bdi>: a verb's ending says I | keldim <bdi lang="uz-Cyrl">келдим</bdi> |
| ular keldilar <bdi lang="uz-Cyrl">улар келдилар</bdi>: they: the pronoun or -lar left out, never both | ular keldi <bdi lang="uz-Cyrl">улар келди</bdi><br>keldilar <bdi lang="uz-Cyrl">келдилар</bdi> |
| otalar keldilar <bdi lang="uz-Cyrl">оталар келдилар</bdi>: a noun subject: -lar left out, the noun stays | otalar keldi <bdi lang="uz-Cyrl">оталар келди</bdi> |
| men talabaman <bdi lang="uz-Cyrl">мен талабаман</bdi>: a copula: the pronoun left out | talabaman <bdi lang="uz-Cyrl">талабаман</bdi> |
| mening kitobim <bdi lang="uz-Cyrl">менинг китобим</bdi>: a possessor pronoun left out | kitobim <bdi lang="uz-Cyrl">китобим</bdi> |
| otaning kitobi <bdi lang="uz-Cyrl">отанинг китоби</bdi>: a noun possessor: nothing left out | none |
