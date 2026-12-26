# mnc pronouns: the case a role governs (generated)
Written by packages/core/scripts/mnc-phrases.ts from packages/katantra/languages/mnc and profiles/mnc-Latn.mollendorff.yaml and
mnc-Mong.standard.yaml: never by hand. Merging across words: each phrase is its words joined by their relations (a token's
`head` and `rel`). One merge: a word merges onto its head's phrase as a lexeme merges onto its word, by its part of
speech's `on` in language.yaml's `phrase`. A Manchu verb marks no person and a noun no possessor (Gorelova pp. 216-219),
so no head marks anything: an owner's or object's role governs its case (`as`). A subject (`nsubj`) stands before its
verb or predicate as it is: the nominative is unmarked (only bi and be have a form of their own for it, beside min-, men-,
which a zero `nom` brings onto them alone), so a subject governs no case and a subject in another case is not refused
(REVIEW: the merge cannot yet say "in the nominative, or in no case"); an owner (`nmod:poss`) before its noun in the genitive; an object (`obj`) before its verb
in the accusative. The pronoun writes its case as one word with it (mini, mimbe); a noun takes its case word apart
(bithe be), a word of its own that no rule here governs. Nothing may be left out: no head says anything of its pronoun,
so the phrase states no `drop`. Every form is REVIEW.
To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: `#/mnc/mnc-Latn/mollendorff/phrases/w=*bi,nom>2:nsubj *genembi,impf`.

## A subject: bi genembi, I go

| pronoun | | the phrase |
|---|---|---|
| bi | I | bi genembi <bdi lang="mnc-Mong">ᠪᡳ ᡤᡝᠨᡝᠮᠪᡳ</bdi> |
| si | you (one) | si genembi <bdi lang="mnc-Mong">ᠰᡳ ᡤᡝᠨᡝᠮᠪᡳ</bdi> |
| i | he, she | i genembi <bdi lang="mnc-Mong">ᡳ ᡤᡝᠨᡝᠮᠪᡳ</bdi> |
| be | we (not you) | be genembi <bdi lang="mnc-Mong">ᠪᡝ ᡤᡝᠨᡝᠮᠪᡳ</bdi> |
| muse | we (with you) | muse genembi <bdi lang="mnc-Mong">ᠮᡠᠰᡝ ᡤᡝᠨᡝᠮᠪᡳ</bdi> |
| suwe | you (several) | suwe genembi <bdi lang="mnc-Mong">ᠰᡠᠸᡝ ᡤᡝᠨᡝᠮᠪᡳ</bdi> |
| ce | they | ce genembi <bdi lang="mnc-Mong">ᠴᡝ ᡤᡝᠨᡝᠮᠪᡳ</bdi> |

## An owner: mini boo, my house

| pronoun | | the phrase |
|---|---|---|
| bi | I | mini boo <bdi lang="mnc-Mong">ᠮᡳᠨᡳ ᠪᠣᠣ</bdi> |
| si | you (one) | sini boo <bdi lang="mnc-Mong">ᠰᡳᠨᡳ ᠪᠣᠣ</bdi> |
| i | he, she | ini boo <bdi lang="mnc-Mong">ᡳᠨᡳ ᠪᠣᠣ</bdi> |
| be | we (not you) | meni boo <bdi lang="mnc-Mong">ᠮᡝᠨᡳ ᠪᠣᠣ</bdi> |
| muse | we (with you) | musei boo <bdi lang="mnc-Mong">ᠮᡠᠰᡝᡳ ᠪᠣᠣ</bdi> |
| suwe | you (several) | suweni boo <bdi lang="mnc-Mong">ᠰᡠᠸᡝᠨᡳ ᠪᠣᠣ</bdi> |
| ce | they | ceni boo <bdi lang="mnc-Mong">ᠴᡝᠨᡳ ᠪᠣᠣ</bdi> |

## An object: mimbe tuwambi, he looks at me

| pronoun | | the phrase |
|---|---|---|
| bi | I | mimbe tuwambi <bdi lang="mnc-Mong">ᠮᡳᠮᠪᡝ ᡨᡠᠸᠠᠮᠪᡳ</bdi> |
| si | you (one) | simbe tuwambi <bdi lang="mnc-Mong">ᠰᡳᠮᠪᡝ ᡨᡠᠸᠠᠮᠪᡳ</bdi> |
| i | he, she | imbe tuwambi <bdi lang="mnc-Mong">ᡳᠮᠪᡝ ᡨᡠᠸᠠᠮᠪᡳ</bdi> |
| be | we (not you) | membe tuwambi <bdi lang="mnc-Mong">ᠮᡝᠮᠪᡝ ᡨᡠᠸᠠᠮᠪᡳ</bdi> |
| muse | we (with you) | musebe tuwambi <bdi lang="mnc-Mong">ᠮᡠᠰᡝᠪᡝ ᡨᡠᠸᠠᠮᠪᡳ</bdi> |
| suwe | you (several) | suwembe tuwambi <bdi lang="mnc-Mong">ᠰᡠᠸᡝᠮᠪᡝ ᡨᡠᠸᠠᠮᠪᡳ</bdi> |
| ce | they | cembe tuwambi <bdi lang="mnc-Mong">ᠴᡝᠮᠪᡝ ᡨᡠᠸᠠᠮᠪᡳ</bdi> |

## What the rules refuse

| | |
|---|---|
| ✗ attach bi (at before) | A subject after its verb: a subject stands before its head (`at: before`). |
| ✗ twice Case (nom, boo) | An owner in the nominative: an owner is in the genitive (`as`). |
| ✗ twice Case (i.gen, tuwambi) | An object in the genitive: an object is in the accusative (`as`). |

## Heads found by the merge

A course's tokens state no head: core `findHeads` finds one only where the head marks a value the word decides. No
Manchu head marks anything, so the merge finds no head and leaves none unsettled (`nabu heads ../courses/mnc`: 0 found,
0 unsettled). Composition rests on noun swaps, which need no head (ADR 0171 amendment).

| sentence | the words | found | unsettled |
|---|---|---|---|
| a subject and its verb | `*bi,nom *genembi,impf` | none | none |
| an owner and its noun | `*bi,i.gen boo` | none | none |
