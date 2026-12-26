# fa subjects: agreement across words (generated)
Written by tools/notes/fa-phrases.ts from languages/fa: never by hand.
Merging across words: each phrase is its words joined by their relations (a token's `head` and `rel`). One merge: a word
merges onto its head's phrase as a lexeme merges onto its word, by its part of speech's `on` in language.yaml's
`phrase`. A subject (`nsubj`) stands before its head and has its person and number marked there (`marks`): its head takes
them, by `mergeFor`, in place of the person ending it was given (Yousef 2018, section 11.4, p. 178). A noun or a name heads a
third person's phrase (`realises: {Person: '3'}`). Every form is REVIEW.

The ezafe (ADR 0166) links a noun to what follows it within one word: a clitic the noun's token lists, never a merge
across words. Persian possessors stand after the noun with the ezafe (کتابِ من) or as a clitic on it (کتابم); neither
marks anything on another word, so neither is a phrase relation here. Which of the two a sentence takes is its accept set's.

To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: `#/fa/fa-Arab/standard/phrases/w=man>2:nsubj *raftan,past,1sg` (words apart by spaces, each
its lexemes apart by commas, the base marked *, then `>head:rel`).

## raftam, I went: the past's person endings

| subject | | the phrase | the head |
|---|---|---|---|
| man | I | <bdi lang="fa-Arab" dir="rtl">من رفتم</bdi> | **raftan** + past + 1sg |
| to | you (one, familiar) | <bdi lang="fa-Arab" dir="rtl">تو رفتی</bdi> | **raftan** + past + 2sg (in place of 1sg) |
| u | he, she | <bdi lang="fa-Arab" dir="rtl">او رفت</bdi> | **raftan** + past + 3sg.zero (in place of 1sg) |
| ma | we | <bdi lang="fa-Arab" dir="rtl">ما رفتیم</bdi> | **raftan** + past + 1pl (in place of 1sg) |
| shoma | you (polite, or several) | <bdi lang="fa-Arab" dir="rtl">شما رفتید</bdi> | **raftan** + past + 2pl (in place of 1sg) |
| ishan | they (polite: he, she) | <bdi lang="fa-Arab" dir="rtl">ایشان رفتند</bdi> | **raftan** + past + 3pl (in place of 1sg) |
| bachche | the child | <bdi lang="fa-Arab" dir="rtl">بچه رفت</bdi> | **raftan** + past + 3sg.zero (in place of 1sg) |
| bachche-hā | the children | <bdi lang="fa-Arab" dir="rtl">بچه&#x200C;ها رفتند</bdi> | **raftan** + past + 3pl (in place of 1sg) |
| ketab-hā | the books | <bdi lang="fa-Arab" dir="rtl">کتاب&#x200C;ها رفتند</bdi> | **raftan** + past + 3pl (in place of 1sg) |

## miravam, I go: the present's person endings

| subject | | the phrase | the head |
|---|---|---|---|
| man | I | <bdi lang="fa-Arab" dir="rtl">من می&#x200C;روم</bdi> | mi + **raftan** + pres + 1sg |
| to | you (one, familiar) | <bdi lang="fa-Arab" dir="rtl">تو می&#x200C;روی</bdi> | mi + **raftan** + pres + 2sg (in place of 1sg) |
| u | he, she | <bdi lang="fa-Arab" dir="rtl">او می&#x200C;رود</bdi> | mi + **raftan** + pres + 3sg (in place of 1sg) |
| ma | we | <bdi lang="fa-Arab" dir="rtl">ما می&#x200C;رویم</bdi> | mi + **raftan** + pres + 1pl (in place of 1sg) |
| shoma | you (polite, or several) | <bdi lang="fa-Arab" dir="rtl">شما می&#x200C;روید</bdi> | mi + **raftan** + pres + 2pl (in place of 1sg) |
| ishan | they (polite: he, she) | <bdi lang="fa-Arab" dir="rtl">ایشان می&#x200C;روند</bdi> | mi + **raftan** + pres + 3pl (in place of 1sg) |
| bachche | the child | <bdi lang="fa-Arab" dir="rtl">بچه می&#x200C;رود</bdi> | mi + **raftan** + pres + 3sg (in place of 1sg) |
| bachche-hā | the children | <bdi lang="fa-Arab" dir="rtl">بچه&#x200C;ها می&#x200C;روند</bdi> | mi + **raftan** + pres + 3pl (in place of 1sg) |
| ketab-hā | the books | <bdi lang="fa-Arab" dir="rtl">کتاب&#x200C;ها می&#x200C;روند</bdi> | mi + **raftan** + pres + 3pl (in place of 1sg) |

## hastam, I am: the copula

| subject | | the phrase | the head |
|---|---|---|---|
| man | I | <bdi lang="fa-Arab" dir="rtl">من هستم</bdi> | **budan** + pres + 1sg |
| to | you (one, familiar) | <bdi lang="fa-Arab" dir="rtl">تو هستی</bdi> | **budan** + pres + 2sg (in place of 1sg) |
| u | he, she | <bdi lang="fa-Arab" dir="rtl">او است</bdi> | **budan** + pres + 3sg.zero (in place of 1sg) |
| ma | we | <bdi lang="fa-Arab" dir="rtl">ما هستیم</bdi> | **budan** + pres + 1pl (in place of 1sg) |
| shoma | you (polite, or several) | <bdi lang="fa-Arab" dir="rtl">شما هستید</bdi> | **budan** + pres + 2pl (in place of 1sg) |
| ishan | they (polite: he, she) | <bdi lang="fa-Arab" dir="rtl">ایشان هستند</bdi> | **budan** + pres + 3pl (in place of 1sg) |
| bachche | the child | <bdi lang="fa-Arab" dir="rtl">بچه است</bdi> | **budan** + pres + 3sg.zero (in place of 1sg) |
| bachche-hā | the children | <bdi lang="fa-Arab" dir="rtl">بچه&#x200C;ها هستند</bdi> | **budan** + pres + 3pl (in place of 1sg) |
| ketab-hā | the books | <bdi lang="fa-Arab" dir="rtl">کتاب&#x200C;ها هستند</bdi> | **budan** + pres + 3pl (in place of 1sg) |

## What the rules refuse

| | |
|---|---|
| ✗ attach man (at before) | A subject after its verb: a subject stands before its head (`at: before`). |
| ✗ twice Person (1, 2) | Two subjects marking two persons on one verb: the person is marked twice. |

## Heads found by the merge

A course's tokens may state no head: core `findHeads` finds them by the same merge. A word attaches onto another by a
relation of its part of speech's `on` only where the two, merged, are what the sentence writes and the head marks a value
the word decides: its person and number, never one its part of speech brings of itself (a noun's third person). A subject
that two heads would take (a verb and the subjunctive after it: من می&#x200C;خواهم بخرم; two clauses: من خسته هستم اما شاد هستم)
is stated on its token in the source (`n`, `head`, `rel`), to the first finite verb. Each row is a course sentence's
tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
| s.day.1: the verb's ending marks its subject | <bdi lang="fa-Arab" dir="rtl">من دارم</bdi> | 1 → 2 nsubj |  |
| copula: a third person: the copula's zero marks it | <bdi lang="fa-Arab" dir="rtl">او است</bdi> | 1 → 2 nsubj |  |
| want: a subject before a verb and its subjunctive: unsettled | <bdi lang="fa-Arab" dir="rtl">من می&#x200C;خواهم بخرم</bdi> | none | 1: 2 nsubj or 3 nsubj |

## Left out, left unmarked

What the prompt does not decide, the learner may choose (ADR 0085): the phrase says what a sentence may leave out (core
`phraseVariants`, language.yaml `drop` and `unmarked`), and the one merge makes each variant. A subject pronoun may be
left out, since the verb's ending says its person; a noun subject never is. An inanimate plural subject may take a singular
verb (Yousef p. 178: the preferred one; a plural not wrong); an animate plural may not (a noun's `Animacy`, stored on the
animate ones, inanimate by default). Nabu's `nabu variants ../courses/fa --write` adds them to the accept sets. Every row is REVIEW.

| phrase | the variants |
|---|---|
| <bdi lang="fa-Arab" dir="rtl">من رفتم</bdi>: a verb's ending says I | <bdi lang="fa-Arab" dir="rtl">رفتم</bdi> |
| <bdi lang="fa-Arab" dir="rtl">او است</bdi>: the copula says he or she | <bdi lang="fa-Arab" dir="rtl">است</bdi> |
| <bdi lang="fa-Arab" dir="rtl">کتاب&#x200C;ها هستند</bdi>: the books: a singular verb too | <bdi lang="fa-Arab" dir="rtl">کتاب&#x200C;ها است</bdi> |
| <bdi lang="fa-Arab" dir="rtl">بچه&#x200C;ها آمدند</bdi>: the children: the plural only | none |
