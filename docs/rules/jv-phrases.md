# jv subjects and the honour their heads mark (generated)
Written by packages/core/scripts/jv-phrases.ts from packages/katantra/languages/jv and profiles/jv-Latn.pujl.yaml and
jv-Java.simplified.yaml: never by hand. Merging across words: each phrase is its words joined by their relations (a
token's `head` and `rel`). One merge: a word merges onto its head's phrase as a lexeme merges onto its word, by its part
of speech's `on` in language.yaml's `phrase`. A subject pronoun (`nsubj`) stands before its verb or adjective and has
its honour marked there (`marks: {Polite: Polite}`), for Polite=Elev alone (`marksOnly`): its head takes the lexeme of
its `concept` that says Polite=Elev (lunga, kesah → tindak), and an honorific head gives itself up for its concept's
other lexeme where the subject is not honoured (kula tindak → kula kesah: the counterpart of its own level the head has
not, the one the merge finds first). A head that honours no one is left as it was given, in the sentence's level
(krama lugu's kesah, ngoko's lunga); a head with no honorific counterpart is left as it is. Every form is REVIEW.
To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: `#/jv/jv-Latn/pujl/phrases/w=panjenengan>2:nsubj lunga` (words apart by spaces, each its
lexemes apart by commas, the base marked *, then `>head:rel`).

Javanese leaves its subjects out freely, but its verb marks no person: an honorific verb honours whoever it is said of,
you or him alike (panjenengan tindak, panjenenganipun tindak). A subject left out would leave the sentence saying
another thing than its translation (ADR 0085), so the phrase states no `drop` and no `unmarked` (REVIEW).

## go: lunga, kesah, tindak

| subject | | the phrase | the head |
|---|---|---|---|
| aku | I (ngoko) | aku lunga <bdi lang="jv-Java">ꦲꦏꦸꦭꦸꦔ</bdi> | lunga |
| kula | I (krama) | kula lunga <bdi lang="jv-Java">ꦏꦸꦭꦭꦸꦔ</bdi> | lunga |
| kowe | you (ngoko lugu) | kowé lunga <bdi lang="jv-Java">ꦏꦺꦴꦮꦺꦭꦸꦔ</bdi> | lunga |
| sampeyan | you (krama lugu) | sampéyan lunga <bdi lang="jv-Java">ꦱꦩ꧀ꦥꦺꦪꦤ꧀ꦭꦸꦔ</bdi> | lunga |
| panjenengan | you, honoured (the alus levels) | panjenengan tindak <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦠꦶꦤ꧀ꦢꦏ꧀</bdi> | tindak (in place of lunga) |
| dheweke | he, she (ngoko) | dhèwèké lunga <bdi lang="jv-Java">ꦝꦺꦮꦺꦏ꧀ꦏꦺꦭꦸꦔ</bdi> | lunga |
| piyambakipun | he, she (krama) | piyambakipun lunga <bdi lang="jv-Java">ꦥꦶꦪꦩ꧀ꦧꦏ꧀ꦏꦶꦥꦸꦤ꧀ꦭꦸꦔ</bdi> | lunga |
| panjenengane | he, she, honoured (ngoko) | panjenengané tindak <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦤꦺꦠꦶꦤ꧀ꦢꦏ꧀</bdi> | tindak (in place of lunga) |
| panjenenganipun | he, she, honoured (krama) | panjenenganipun tindak <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦤꦶꦥꦸꦤ꧀ꦠꦶꦤ꧀ꦢꦏ꧀</bdi> | tindak (in place of lunga) |

## eat: mangan, nedha, dhahar (the active's nasal prefix)

| subject | | the phrase | the head |
|---|---|---|---|
| aku | I (ngoko) | aku mangan <bdi lang="jv-Java">ꦲꦏꦸꦩꦔꦤ꧀</bdi> | av + **mangan** |
| kula | I (krama) | kula mangan <bdi lang="jv-Java">ꦏꦸꦭꦩꦔꦤ꧀</bdi> | av + **mangan** |
| kowe | you (ngoko lugu) | kowé mangan <bdi lang="jv-Java">ꦏꦺꦴꦮꦺꦩꦔꦤ꧀</bdi> | av + **mangan** |
| sampeyan | you (krama lugu) | sampéyan mangan <bdi lang="jv-Java">ꦱꦩ꧀ꦥꦺꦪꦤ꧀ꦩꦔꦤ꧀</bdi> | av + **mangan** |
| panjenengan | you, honoured (the alus levels) | panjenengan dhahar <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦝꦲꦂ</bdi> | av + **dhahar** (in place of mangan) |
| dheweke | he, she (ngoko) | dhèwèké mangan <bdi lang="jv-Java">ꦝꦺꦮꦺꦏ꧀ꦏꦺꦩꦔꦤ꧀</bdi> | av + **mangan** |
| piyambakipun | he, she (krama) | piyambakipun mangan <bdi lang="jv-Java">ꦥꦶꦪꦩ꧀ꦧꦏ꧀ꦏꦶꦥꦸꦤ꧀ꦩꦔꦤ꧀</bdi> | av + **mangan** |
| panjenengane | he, she, honoured (ngoko) | panjenengané dhahar <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦤꦺꦝꦲꦂ</bdi> | av + **dhahar** (in place of mangan) |
| panjenenganipun | he, she, honoured (krama) | panjenenganipun dhahar <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦤꦶꦥꦸꦤ꧀ꦝꦲꦂ</bdi> | av + **dhahar** (in place of mangan) |

## sleep: turu, tilem, saré

| subject | | the phrase | the head |
|---|---|---|---|
| aku | I (ngoko) | aku turu <bdi lang="jv-Java">ꦲꦏꦸꦠꦸꦫꦸ</bdi> | turu |
| kula | I (krama) | kula turu <bdi lang="jv-Java">ꦏꦸꦭꦠꦸꦫꦸ</bdi> | turu |
| kowe | you (ngoko lugu) | kowé turu <bdi lang="jv-Java">ꦏꦺꦴꦮꦺꦠꦸꦫꦸ</bdi> | turu |
| sampeyan | you (krama lugu) | sampéyan turu <bdi lang="jv-Java">ꦱꦩ꧀ꦥꦺꦪꦤ꧀ꦠꦸꦫꦸ</bdi> | turu |
| panjenengan | you, honoured (the alus levels) | panjenengan saré <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦱꦫꦺ</bdi> | sare (in place of turu) |
| dheweke | he, she (ngoko) | dhèwèké turu <bdi lang="jv-Java">ꦝꦺꦮꦺꦏ꧀ꦏꦺꦠꦸꦫꦸ</bdi> | turu |
| piyambakipun | he, she (krama) | piyambakipun turu <bdi lang="jv-Java">ꦥꦶꦪꦩ꧀ꦧꦏ꧀ꦏꦶꦥꦸꦤ꧀ꦠꦸꦫꦸ</bdi> | turu |
| panjenengane | he, she, honoured (ngoko) | panjenengané saré <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦤꦺꦱꦫꦺ</bdi> | sare (in place of turu) |
| panjenenganipun | he, she, honoured (krama) | panjenenganipun saré <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦤꦶꦥꦸꦤ꧀ꦱꦫꦺ</bdi> | sare (in place of turu) |

## ill: lara, sakit, gerah (an adjective)

| subject | | the phrase | the head |
|---|---|---|---|
| aku | I (ngoko) | aku lara <bdi lang="jv-Java">ꦲꦏꦸꦭꦫ</bdi> | lara |
| kula | I (krama) | kula lara <bdi lang="jv-Java">ꦏꦸꦭꦭꦫ</bdi> | lara |
| kowe | you (ngoko lugu) | kowé lara <bdi lang="jv-Java">ꦏꦺꦴꦮꦺꦭꦫ</bdi> | lara |
| sampeyan | you (krama lugu) | sampéyan lara <bdi lang="jv-Java">ꦱꦩ꧀ꦥꦺꦪꦤ꧀ꦭꦫ</bdi> | lara |
| panjenengan | you, honoured (the alus levels) | panjenengan gerah <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦒꦼꦫꦃ</bdi> | gerah (in place of lara) |
| dheweke | he, she (ngoko) | dhèwèké lara <bdi lang="jv-Java">ꦝꦺꦮꦺꦏ꧀ꦏꦺꦭꦫ</bdi> | lara |
| piyambakipun | he, she (krama) | piyambakipun lara <bdi lang="jv-Java">ꦥꦶꦪꦩ꧀ꦧꦏ꧀ꦏꦶꦥꦸꦤ꧀ꦭꦫ</bdi> | lara |
| panjenengane | he, she, honoured (ngoko) | panjenengané gerah <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦤꦺꦒꦼꦫꦃ</bdi> | gerah (in place of lara) |
| panjenenganipun | he, she, honoured (krama) | panjenenganipun gerah <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦤꦶꦥꦸꦤ꧀ꦒꦼꦫꦃ</bdi> | gerah (in place of lara) |

## hear: krungu, midhanget

| subject | | the phrase | the head |
|---|---|---|---|
| aku | I (ngoko) | aku krungu <bdi lang="jv-Java">ꦲꦏꦸꦏꦿꦸꦔꦸ</bdi> | krungu |
| kula | I (krama) | kula krungu <bdi lang="jv-Java">ꦏꦸꦭꦏꦿꦸꦔꦸ</bdi> | krungu |
| kowe | you (ngoko lugu) | kowé krungu <bdi lang="jv-Java">ꦏꦺꦴꦮꦺꦏꦿꦸꦔꦸ</bdi> | krungu |
| sampeyan | you (krama lugu) | sampéyan krungu <bdi lang="jv-Java">ꦱꦩ꧀ꦥꦺꦪꦤ꧀ꦏꦿꦸꦔꦸ</bdi> | krungu |
| panjenengan | you, honoured (the alus levels) | panjenengan midhanget <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦩꦶꦝꦔꦼꦠ꧀</bdi> | midhanget (in place of krungu) |
| dheweke | he, she (ngoko) | dhèwèké krungu <bdi lang="jv-Java">ꦝꦺꦮꦺꦏ꧀ꦏꦺꦏꦿꦸꦔꦸ</bdi> | krungu |
| piyambakipun | he, she (krama) | piyambakipun krungu <bdi lang="jv-Java">ꦥꦶꦪꦩ꧀ꦧꦏ꧀ꦏꦶꦥꦸꦤ꧀ꦏꦿꦸꦔꦸ</bdi> | krungu |
| panjenengane | he, she, honoured (ngoko) | panjenengané midhanget <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦤꦺꦩꦶꦝꦔꦼꦠ꧀</bdi> | midhanget (in place of krungu) |
| panjenenganipun | he, she, honoured (krama) | panjenenganipun midhanget <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦤꦶꦥꦸꦤ꧀ꦩꦶꦝꦔꦼꦠ꧀</bdi> | midhanget (in place of krungu) |

## An honorific head given

A head given as the honorific gives itself up where the subject is not honoured, and keeps itself where it is.

| | the phrase | the head |
|---|---|---|
| aku tindak | aku lunga <bdi lang="jv-Java">ꦲꦏꦸꦭꦸꦔ</bdi> | lunga (in place of tindak) |
| kula tindak | kula kesah <bdi lang="jv-Java">ꦏꦸꦭꦏꦼꦱꦃ</bdi> | kesah (in place of tindak) |
| panjenengan tindak | panjenengan tindak <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦠꦶꦤ꧀ꦢꦏ꧀</bdi> | tindak |
| panjenenganipun tindak | panjenenganipun tindak <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦤꦶꦥꦸꦤ꧀ꦠꦶꦤ꧀ꦢꦏ꧀</bdi> | tindak |

## What the rules refuse

| | |
|---|---|
| ✗ attach panjenengan (at before) | A subject after its verb: a subject stands before its head (`at: before`). |
| ✗ attach panjenengan | A pronoun subject of a noun: the phrase takes a verb or an adjective (`pos`). |

## Heads found by the merge

Most of the course's tokens state no head: core `findHeads` finds them by the same merge. A word attaches onto another
by a relation of its part of speech's `on` only where the two, merged, are what the sentence writes and the head marks
a value the word decides: its honour. Where more than one head would take a word, the course states it (`n`, `head`,
`rel` on the tokens, #68), as UD attaches it: a subject shared by two verbs to the first (aku ngajak kancaku dolan:
ngajak; dhèwèké maca lan nulis: maca), a pronoun after a noun to that noun as its possessor (buku sampéyan kula
bektakaken: sampéyan to buku, kula to bektakaken), a subject of a clause of its own to that clause's predicate (yèn aku
bisa, aku teka: aku to bisa), a question word before another subject to the verb as its object (sinten sampéyan
takèni). In a cleft (sapa sing ana ing kono?) sing is stated the subject of ana and the merge finds sapa there too,
though UD would make it the root (REVIEW). Each row is a course sentence's tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
| s.u03.11: an honorific verb marks its honoured subject | panjenengan dhahar <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦝꦲꦂ</bdi> | 1 → 2 nsubj |  |
| s.u03.1: a plain subject and its plain verb: the head agrees in honour | aku mangan <bdi lang="jv-Java">ꦲꦏꦸꦩꦔꦤ꧀</bdi> | 1 → 2 nsubj |  |
| s.u07.25: a subject two verbs would take: unsettled until stated | aku ngajak kancaku dolan <bdi lang="jv-Java">ꦲꦏꦸꦔꦗꦏ꧀ꦏꦤ꧀ꦕꦏꦸꦢꦺꦴꦭꦤ꧀</bdi> | none | 1: 2 nsubj or 4 nsubj |
| s.u09.72: an honoured subject and its verb | panjenengan saré <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦱꦫꦺ</bdi> | 1 → 2 nsubj |  |

## Left out

The phrase states no `drop` and no `unmarked`, so core `phraseVariants` makes no variant (above).

| phrase | the variants |
|---|---|
| panjenengan tindak <bdi lang="jv-Java">ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦠꦶꦤ꧀ꦢꦏ꧀</bdi>: an honoured subject stays: tindak alone could be about anyone honoured | none |
| aku lunga <bdi lang="jv-Java">ꦲꦏꦸꦭꦸꦔ</bdi>: a plain subject stays: lunga marks nothing | none |
