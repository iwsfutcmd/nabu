# hbo phrases: agreement across words (generated)
Written by packages/core/scripts/hbo-phrases.ts from packages/katantra/languages/hbo and profiles/hbo-Hebr.tiberian.yaml: never by hand.
Merging across words: each phrase is its words joined by their relations (a token's `head` and `rel`). One merge: a word
merges onto its head's phrase as a lexeme merges onto its word, by its part of speech's `on` in language.yaml's
`phrase`. Every ruling here is REVIEW (drafted 2026-12-18, issue #64, for the owner's sign-off).

- A subject (`nsubj`) has its person, gender and number marked on its finite verb (`marks`): the verb takes them, by
  `mergeFor`, in place of the prefix or ending it was given (JM § 150). A noun or a name heads a third person's phrase
  (`realises: {Person: '3'}`). It stands before or after its verb (a wayyiqtol's after, JM § 155k), so its side is not
  stated. A value no lexeme of the verb brings is left unmarked: the first person and the third plural of the perfect
  have no gender (שָׁמַרְתִּי, שָׁמְרוּ).
- Onto a participle or an adjective as predicate (a nominal clause, JM § 154) the subject marks gender and number
  alone; onto a noun, a name or an adverb as predicate it marks nothing (הוּא אָחִי).
- A subject pronoun may be left out before a finite verb (`drop`), since the verb says who (JM § 146a); never before a
  participle or an adjective, whose clause would then have no subject. The course's accept sets take both
  (courses/hbo/CLAUDE.md, ADR 0085); `nabu variants ../courses/hbo --write` adds what they lacked.
- An attributive adjective (`amod`) stands after its noun and takes its gender and number (`agrees`); a dual noun
  takes a plural adjective (JM § 148a).
- A subordinating conjunction (כִּי, אֲשֶׁר) begins a clause of its own (`clause`).
- The construct (government of the next noun, JM § 129) is not stated as a phrase yet: the construct is a lexeme of its
  word (`cons`), and the noun after it agrees with nothing. ADR 0084's word-order variants stay listed by hand.

To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: `#/hbo/hbo-Hebr/tiberian/phrases/w=hu>2:nsubj *shamar,qatal,perf-3ms` (words apart by
spaces, each its lexemes apart by commas, the base marked *, then `>head:rel`).

## שָׁמַר: the perfect (qatal), JM § 42

The verb is given as the third person masculine singular; the subject marks the rest.

| subject | | the phrase | the verb |
|---|---|---|---|
| אֲנִי | I | <bdi lang="hbo" dir="rtl">אֲנִי שָׁמַרְתִּי</bdi> | **shamar** + qatal + perf-1cs (in place of perf-3ms) |
| אַתָּה | you (a man) | <bdi lang="hbo" dir="rtl">אַתָּה שָׁמַרְתָּ</bdi> | **shamar** + qatal + perf-2ms (in place of perf-3ms) |
| אַתְּ | you (a woman) | <bdi lang="hbo" dir="rtl">אַתְּ שָׁמַרְתְּ</bdi> | **shamar** + qatal + perf-2fs (in place of perf-3ms) |
| הוּא | he | <bdi lang="hbo" dir="rtl">הוּא שָׁמַר</bdi> | **shamar** + qatal + perf-3ms |
| הִיא | she | <bdi lang="hbo" dir="rtl">הִיא שָׁמְרָה</bdi> | **shamar** + qatal + perf-3fs (in place of perf-3ms) |
| אֲנַחְנוּ | we | <bdi lang="hbo" dir="rtl">אֲנַחְנוּ שָׁמַרְנוּ</bdi> | **shamar** + qatal + perf-1cp (in place of perf-3ms) |
| אַתֶּם | you (several) | <bdi lang="hbo" dir="rtl">אַתֶּם שְׁמַרְתֶּם</bdi> | **shamar** + qatal + perf-2mp (in place of perf-3ms) |
| הֵם | they | <bdi lang="hbo" dir="rtl">הֵם שָׁמְרוּ</bdi> | **shamar** + qatal + perf-3cp (in place of perf-3ms) |
| אִישׁ | a man | <bdi lang="hbo" dir="rtl">אִישׁ שָׁמַר</bdi> | **shamar** + qatal + perf-3ms |
| אִשָּׁה | a woman | <bdi lang="hbo" dir="rtl">אִשָּׁה שָׁמְרָה</bdi> | **shamar** + qatal + perf-3fs (in place of perf-3ms) |
| אֲנָשִׁים | men | <bdi lang="hbo" dir="rtl">אֲנָשִׁים שָׁמְרוּ</bdi> | **shamar** + qatal + perf-3cp (in place of perf-3ms) |

## יִשְׁמֹר: the imperfect (yiqtol), JM § 44

The verb is given as the third person masculine singular; the subject marks the rest.

| subject | | the phrase | the verb |
|---|---|---|---|
| אֲנִי | I | <bdi lang="hbo" dir="rtl">אֲנִי אֶשְׁמֹר</bdi> | impf-1cs + **shamar** + yiqtol (in place of impf-3, ms.verb) |
| אַתָּה | you (a man) | <bdi lang="hbo" dir="rtl">אַתָּה תִּשְׁמֹר</bdi> | impf-2 + **shamar** + yiqtol + ms.verb (in place of impf-3) |
| אַתְּ | you (a woman) | <bdi lang="hbo" dir="rtl">אַתְּ תִּשְׁמְרִי</bdi> | impf-2 + **shamar** + yiqtol + fs.verb (in place of impf-3, ms.verb) |
| הוּא | he | <bdi lang="hbo" dir="rtl">הוּא יִשְׁמֹר</bdi> | impf-3 + **shamar** + yiqtol + ms.verb |
| הִיא | she | <bdi lang="hbo" dir="rtl">הִיא תִּשְׁמֹר</bdi> | impf-3fs + **shamar** + yiqtol (in place of impf-3, ms.verb) |
| אֲנַחְנוּ | we | <bdi lang="hbo" dir="rtl">אֲנַחְנוּ נִשְׁמֹר</bdi> | impf-1cp + **shamar** + yiqtol (in place of impf-3, ms.verb) |
| אַתֶּם | you (several) | <bdi lang="hbo" dir="rtl">אַתֶּם תִּשְׁמְרוּ</bdi> | impf-2 + **shamar** + yiqtol + mp.verb (in place of impf-3, ms.verb) |
| הֵם | they | <bdi lang="hbo" dir="rtl">הֵם יִשְׁמְרוּ</bdi> | impf-3 + **shamar** + yiqtol + mp.verb (in place of ms.verb) |
| אִישׁ | a man | <bdi lang="hbo" dir="rtl">אִישׁ יִשְׁמֹר</bdi> | impf-3 + **shamar** + yiqtol + ms.verb |
| אִשָּׁה | a woman | <bdi lang="hbo" dir="rtl">אִשָּׁה תִּשְׁמֹר</bdi> | impf-3fs + **shamar** + yiqtol (in place of impf-3, ms.verb) |
| אֲנָשִׁים | men | <bdi lang="hbo" dir="rtl">אֲנָשִׁים יִשְׁמְרוּ</bdi> | impf-3 + **shamar** + yiqtol + mp.verb (in place of ms.verb) |

## וַיִּשְׁמֹר: the narrative past (wayyiqtol), JM § 47

The verb is given as the third person masculine singular; the subject marks the rest.

| subject | | the phrase | the verb |
|---|---|---|---|
| אֲנִי | I | <bdi lang="hbo" dir="rtl">וָאֶשְׁמֹר אֲנִי</bdi> | wayyiqtol + impf-1cs + **shamar** (in place of impf-3, ms.verb) |
| אַתָּה | you (a man) | <bdi lang="hbo" dir="rtl">וַתִּשְׁמֹר אַתָּה</bdi> | wayyiqtol + impf-2 + **shamar** + ms.verb (in place of impf-3) |
| אַתְּ | you (a woman) | <bdi lang="hbo" dir="rtl">וַתִּשְׁמְרִי אַתְּ</bdi> | wayyiqtol + impf-2 + **shamar** + fs.verb (in place of impf-3, ms.verb) |
| הוּא | he | <bdi lang="hbo" dir="rtl">וַיִּשְׁמֹר הוּא</bdi> | wayyiqtol + impf-3 + **shamar** + ms.verb |
| הִיא | she | <bdi lang="hbo" dir="rtl">וַתִּשְׁמֹר הִיא</bdi> | wayyiqtol + impf-3fs + **shamar** (in place of impf-3, ms.verb) |
| אֲנַחְנוּ | we | <bdi lang="hbo" dir="rtl">וַנִּשְׁמֹר אֲנַחְנוּ</bdi> | wayyiqtol + impf-1cp + **shamar** (in place of impf-3, ms.verb) |
| אַתֶּם | you (several) | <bdi lang="hbo" dir="rtl">וַתִּשְׁמְרוּ אַתֶּם</bdi> | wayyiqtol + impf-2 + **shamar** + mp.verb (in place of impf-3, ms.verb) |
| הֵם | they | <bdi lang="hbo" dir="rtl">וַיִּשְׁמְרוּ הֵם</bdi> | wayyiqtol + impf-3 + **shamar** + mp.verb (in place of ms.verb) |
| אִישׁ | a man | <bdi lang="hbo" dir="rtl">וַיִּשְׁמֹר אִישׁ</bdi> | wayyiqtol + impf-3 + **shamar** + ms.verb |
| אִשָּׁה | a woman | <bdi lang="hbo" dir="rtl">וַתִּשְׁמֹר אִשָּׁה</bdi> | wayyiqtol + impf-3fs + **shamar** (in place of impf-3, ms.verb) |
| אֲנָשִׁים | men | <bdi lang="hbo" dir="rtl">וַיִּשְׁמְרוּ אֲנָשִׁים</bdi> | wayyiqtol + impf-3 + **shamar** + mp.verb (in place of ms.verb) |

## A participle or adjective as predicate

The subject marks gender and number; a participle and an adjective have no person.

| subject | | the phrase | the predicate |
|---|---|---|---|
| אֲנִי | I | <bdi lang="hbo" dir="rtl">אֲנִי יֹשֶׁבֶת</bdi> | **yashav** + ptc + fs (in place of ms) |
| אַתָּה | you (a man) | <bdi lang="hbo" dir="rtl">אַתָּה יֹשֵׁב</bdi> | **yashav** + ptc + ms |
| אַתְּ | you (a woman) | <bdi lang="hbo" dir="rtl">אַתְּ יֹשֶׁבֶת</bdi> | **yashav** + ptc + fs (in place of ms) |
| הוּא | he | <bdi lang="hbo" dir="rtl">הוּא יֹשֵׁב</bdi> | **yashav** + ptc + ms |
| הִיא | she | <bdi lang="hbo" dir="rtl">הִיא יֹשֶׁבֶת</bdi> | **yashav** + ptc + fs (in place of ms) |
| אֲנַחְנוּ | we | <bdi lang="hbo" dir="rtl">אֲנַחְנוּ יֹשְׁבוֹת</bdi> | **yashav** + ptc + fp (in place of ms) |
| אַתֶּם | you (several) | <bdi lang="hbo" dir="rtl">אַתֶּם יֹשְׁבִים</bdi> | **yashav** + ptc + mp (in place of ms) |
| הֵם | they | <bdi lang="hbo" dir="rtl">הֵם יֹשְׁבִים</bdi> | **yashav** + ptc + mp (in place of ms) |
| אִישׁ | a man | <bdi lang="hbo" dir="rtl">אִישׁ יֹשֵׁב</bdi> | **yashav** + ptc + ms |
| אִשָּׁה | a woman | <bdi lang="hbo" dir="rtl">אִשָּׁה יֹשֶׁבֶת</bdi> | **yashav** + ptc + fs (in place of ms) |
| אֲנָשִׁים | men | <bdi lang="hbo" dir="rtl">אֲנָשִׁים יֹשְׁבִים</bdi> | **yashav** + ptc + mp (in place of ms) |
| אִישׁ | a man | <bdi lang="hbo" dir="rtl">אִישׁ טוֹב</bdi> | **tov** + ms |
| אִשָּׁה | a woman | <bdi lang="hbo" dir="rtl">אִשָּׁה טוֹבָה</bdi> | **tov** + fs (in place of ms) |
| אֲנָשִׁים | men | <bdi lang="hbo" dir="rtl">אֲנָשִׁים טוֹבִים</bdi> | **tov** + mp (in place of ms) |

## The adjective after its noun

Given bare: the merge gives it its noun's gender and number.

| noun | the phrase | the adjective |
|---|---|---|
| אִישׁ, a man | <bdi lang="hbo" dir="rtl">אִישׁ טוֹב</bdi> | **tov** + ms |
| אִשָּׁה, a woman | <bdi lang="hbo" dir="rtl">אִשָּׁה טוֹבָה</bdi> | **tov** + fs |
| אֲנָשִׁים, men | <bdi lang="hbo" dir="rtl">אֲנָשִׁים טוֹבִים</bdi> | **tov** + mp |
| עֵינַיִם, eyes (a dual) | <bdi lang="hbo" dir="rtl">עֵינַיִם טוֹבוֹת</bdi> | **tov** + fp |

## What the rules refuse

| | |
|---|---|
| ✗ twice Person (1, 2) | Two subjects marking two persons on one verb. |
| ✗ attach tov (at after) | An attributive adjective before its noun: it stands after. |

## Heads found by the merge

A course's tokens may state no head: core `findHeads` finds them by the same merge, where the head marks a value the
word decides. A subject pronoun or a name is found; a word two verbs would take is stated on its token in the source
(`n`, `head`, `rel`). A noun's number lexeme is its own (no host marks a value onto a noun, #249), so a noun subject
is found beside a participle or an adjective. Beside a finite verb, which may leave its subject out, agreement proves no
noun its subject (the person may be the unsaid pronoun's, the noun its object), and nothing is found. Each row is a
course sentence's tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
| s.cf05.4: a pronoun before its perfect | `hi *halakh,qatal,perf-3fs el *ir,ha,sg` | 1 → 2 nsubj |  |
| s.06.39: two clauses, two subjects: stated in the source | `wayyiqtol,impf-3,*halakh,ms.verb avram ke,*asher *dibber,qatal,perf-3ms *el,sfx-3ms yhwh` | none |  |
| s.02.32: a noun subject beside its participle | `*ruach,sg,cons *elohim,sg *rachaf,ptc,fs` | 1 → 3 nsubj |  |
| s.01.17: a noun beside a finite verb: not proven | `impf-3,*hayah,jus,ms.verb *or,sg` | none |  |
| s.03.20: a participle whose subject is stated takes no other (#30) | `ha,*adam,sg>2:nsubj *hithallekh,ptc,ms be,ha,*gan,sg` | none |  |

## Left out

What the prompt does not decide, the learner may choose (ADR 0085): the phrase says what a sentence may leave out (core
`phraseVariants`, language.yaml `drop`), and the one merge makes each variant.

| phrase | the variants |
|---|---|
| <bdi lang="hbo" dir="rtl">אַתָּה שָׁמַרְתָּ</bdi>: a pronoun before its perfect: left out | <bdi lang="hbo" dir="rtl">שָׁמַרְתָּ</bdi> |
| <bdi lang="hbo" dir="rtl">הִיא תִּשְׁמֹר</bdi>: a pronoun before its imperfect: left out | <bdi lang="hbo" dir="rtl">תִּשְׁמֹר</bdi> |
| <bdi lang="hbo" dir="rtl">אֲנִי יֹשֶׁבֶת</bdi>: a pronoun before a participle: stays | <bdi lang="hbo" dir="rtl">אָנֹכִי יֹשֶׁבֶת</bdi> |
| <bdi lang="hbo" dir="rtl">הָאִישׁ שָׁמַר</bdi>: a noun subject: stays | none |
