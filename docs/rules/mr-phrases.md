# mr phrases: agreement across words (generated)
Written by packages/core/scripts/mr-phrases.ts from packages/katantra/languages/mr and profiles/mr-Deva.standard.yaml: never by hand.
Merging across words: each phrase is its words joined by their relations (a token's `head` and `rel`). One merge: a word
merges onto its head's phrase as a lexeme merges onto its word, by its part of speech's `on` in language.yaml's
`phrase`. A subject in the direct case (`nsubj`) stands before its verb and marks its person and number there; a noun
subject marks its gender too (मुलगा आला, मुलगी आली, मूल आले). A pronoun marks no gender: मी and तू have none of their
own (who speaks and who listens is the sentence's `persons` tag), and a demonstrative chooses its own on its token, so
the verb keeps the gender it is written with. A verb that takes an object (`Subcat: Tran`, stored on the verb) agrees
in the past with its object in the direct case (`obj`), whatever its subject (मी आंबा खाल्ला, मी पोळी खाल्ली; the
subject takes -ने, or none: मी, आम्ही); in the present and future it agrees with its subject as any verb does. Where the
object takes -ला (an animate or definite one, in the oblique) or is left unsaid, the past verb agrees with neither: it is
neutral, the neuter third person singular (त्याने मुलाला पाहिले, मी खाल्ले: Dhongade & Wali 2009, pp. 179-182), so a
-ला object (`obj` in the oblique) merges only onto a neutral verb.

Of the doers, तू alone is marked on such a past verb as well: after the agreement with the object, or the neutral ending,
stands -स (`2sg.subj`, UD's [subj] layer: तू आंबा खाल्लास, तू पोळी खाल्लीस, तू मुलाला पाहिलेस: Dhongade & Wali
2009, pp. 182-185, whose n. 2 finds it in every aspect and context; Masica 1991, p. 261; Pandharipande 2007, p. 775;
#458). The course writes it always; an answer may leave it out while तू itself stands (`unmarked`, `beside`: तू आंबा
खाल्ला, below), since nothing else then says who ate (never आंबा खाल्ला alone). REVIEW: that it may be left out in speech
is read from an adult's question in Dhongade & Wali's Appendix B (p. 305); Pandharipande's example (46), p. 781, has तू
with an unmarked verb, and Navalkar (1894, § 222) gives no -स with तूं's older form त्वां; no source states it as a
choice. A child's line there (p. 317) says little: the appendix finds her person endings not yet right (p. 323). In a negative
नाही carries it (केले नाहीस: Dhongade & Wali, p. 228). तुम्ही stands as it did: its -त there is not modelled yet (#577).

An adjective in -ā, a possessive or a determiner before its noun takes its gender, number and case (`agrees`: मोठा घोडा,
मोठ्या घरात, माझी बहीण). A noun or a name heads a third person's phrase. Dhongade & Wali (2009), pp. 91-93; Pandharipande
(2007). Every form is REVIEW.

To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: `#/mr/mr-Deva/standard/phrases/w=*tumhi,dir>2:nsubj *ja,prs,m,1sg` (words apart by spaces,
each its lexemes apart by commas, the base marked *, then `>head:rel`).

## jāto, I go: the present

| subject | | the phrase | the head |
|---|---|---|---|
| mi | I (a man) | <bdi lang="mr-Deva">मी जातो</bdi> | **ja** + m + prs + 1sg |
| tu | you (one, familiar; a man) | <bdi lang="mr-Deva">तू जातोस</bdi> | **ja** + m + prs + 2sg (in place of 1sg) |
| amhi | we (not you) | <bdi lang="mr-Deva">आम्ही जातो</bdi> | **ja** + m + prs + 1pl (in place of 1sg) |
| apan | we (you and I) | <bdi lang="mr-Deva">आपण जातो</bdi> | **ja** + m + prs + 1pl (in place of 1sg) |
| tumhi | you (several, or polite) | <bdi lang="mr-Deva">तुम्ही जाता</bdi> | **ja** + m + prs + 2pl (in place of 1sg) |
| mulga | the boy | <bdi lang="mr-Deva">मुलगा जातो</bdi> | **ja** + m + prs + 3sg (in place of 1sg) |
| mulgi | the girl | <bdi lang="mr-Deva">मुलगी जाते</bdi> | **ja** + f + prs + 3sg (in place of m, 1sg) |
| mul | the child | <bdi lang="mr-Deva">मूल जाते</bdi> | **ja** + n + prs + 3sg (in place of m, 1sg) |
| mulga (pl) | the boys | <bdi lang="mr-Deva">मुलगे जातात</bdi> | **ja** + m + prs + 3pl (in place of 1sg) |
| mulgi (pl) | the girls | <bdi lang="mr-Deva">मुली जातात</bdi> | **ja** + f + prs + 3pl (in place of m, 1sg) |

## gelo, I went: the past of a verb with no object

| subject | | the phrase | the head |
|---|---|---|---|
| mi | I (a man) | <bdi lang="mr-Deva">मी गेलो</bdi> | **ja** + m + pst + 1sg |
| tu | you (one, familiar; a man) | <bdi lang="mr-Deva">तू गेलास</bdi> | **ja** + m + pst + 2sg (in place of 1sg) |
| amhi | we (not you) | <bdi lang="mr-Deva">आम्ही गेलो</bdi> | **ja** + m + pst + 1pl (in place of 1sg) |
| apan | we (you and I) | <bdi lang="mr-Deva">आपण गेलो</bdi> | **ja** + m + pst + 1pl (in place of 1sg) |
| tumhi | you (several, or polite) | <bdi lang="mr-Deva">तुम्ही गेलात</bdi> | **ja** + m + pst + 2pl (in place of 1sg) |
| mulga | the boy | <bdi lang="mr-Deva">मुलगा गेला</bdi> | **ja** + m + pst + 3sg (in place of 1sg) |
| mulgi | the girl | <bdi lang="mr-Deva">मुलगी गेली</bdi> | **ja** + f + pst + 3sg (in place of m, 1sg) |
| mul | the child | <bdi lang="mr-Deva">मूल गेले</bdi> | **ja** + n + pst + 3sg (in place of m, 1sg) |
| mulga (pl) | the boys | <bdi lang="mr-Deva">मुलगे गेले</bdi> | **ja** + m + pst + 3pl (in place of 1sg) |
| mulgi (pl) | the girls | <bdi lang="mr-Deva">मुली गेल्या</bdi> | **ja** + f + pst + 3pl (in place of m, 1sg) |

## jāīn, I will go: the future

| subject | | the phrase | the head |
|---|---|---|---|
| mi | I (a man) | <bdi lang="mr-Deva">मी जाईन</bdi> | **ja** + fut + 1sg |
| tu | you (one, familiar; a man) | <bdi lang="mr-Deva">तू जाशील</bdi> | **ja** + fut + 2sg (in place of 1sg) |
| amhi | we (not you) | <bdi lang="mr-Deva">आम्ही जाऊ</bdi> | **ja** + fut + 1pl (in place of 1sg) |
| apan | we (you and I) | <bdi lang="mr-Deva">आपण जाऊ</bdi> | **ja** + fut + 1pl (in place of 1sg) |
| tumhi | you (several, or polite) | <bdi lang="mr-Deva">तुम्ही जाल</bdi> | **ja** + fut + 2pl (in place of 1sg) |
| mulga | the boy | <bdi lang="mr-Deva">मुलगा जाईल</bdi> | **ja** + m + fut + 3sg (in place of 1sg) |
| mulgi | the girl | <bdi lang="mr-Deva">मुलगी जाईल</bdi> | **ja** + f + fut + 3sg (in place of 1sg) |
| mul | the child | <bdi lang="mr-Deva">मूल जाईल</bdi> | **ja** + n + fut + 3sg (in place of 1sg) |
| mulga (pl) | the boys | <bdi lang="mr-Deva">मुलगे जातील</bdi> | **ja** + m + fut + 3pl (in place of 1sg) |
| mulgi (pl) | the girls | <bdi lang="mr-Deva">मुली जातील</bdi> | **ja** + f + fut + 3pl (in place of 1sg) |

## āhe, is: the copula

| subject | | the phrase | the head |
|---|---|---|---|
| mi | I (a man) | <bdi lang="mr-Deva">मी आहे</bdi> | **as** + prs + 1sg |
| tu | you (one, familiar; a man) | <bdi lang="mr-Deva">तू आहेस</bdi> | **as** + prs + 2sg (in place of 1sg) |
| amhi | we (not you) | <bdi lang="mr-Deva">आम्ही आहोत</bdi> | **as** + prs + 1pl (in place of 1sg) |
| apan | we (you and I) | <bdi lang="mr-Deva">आपण आहोत</bdi> | **as** + prs + 1pl (in place of 1sg) |
| tumhi | you (several, or polite) | <bdi lang="mr-Deva">तुम्ही आहात</bdi> | **as** + prs + 2pl (in place of 1sg) |
| mulga | the boy | <bdi lang="mr-Deva">मुलगा आहे</bdi> | **as** + m + prs + 3sg (in place of 1sg) |
| mulgi | the girl | <bdi lang="mr-Deva">मुलगी आहे</bdi> | **as** + f + prs + 3sg (in place of 1sg) |
| mul | the child | <bdi lang="mr-Deva">मूल आहे</bdi> | **as** + n + prs + 3sg (in place of 1sg) |
| mulga (pl) | the boys | <bdi lang="mr-Deva">मुलगे आहेत</bdi> | **as** + m + prs + 3pl (in place of 1sg) |
| mulgi (pl) | the girls | <bdi lang="mr-Deva">मुली आहेत</bdi> | **as** + f + prs + 3pl (in place of 1sg) |

## khāllā, ate: the past of a verb with an object agrees with the object

| | the phrase | the words |
|---|---|---|
| I ate a mango (मी: no -ने) | <bdi lang="mr-Deva">मी आंबा खाल्ला</bdi> | **mi** + dir · **amba** + dir.sg · **kha** + m + pst + 3sg (in place of 1sg) |
| I ate a chapati | <bdi lang="mr-Deva">मी पोळी खाल्ली</bdi> | **mi** + dir · **poli** + dir.sg · **kha** + f + pst + 3sg (in place of m, 1sg) |
| I ate a banana | <bdi lang="mr-Deva">मी केळे खाल्ले</bdi> | **mi** + dir · **kele** + dir.sg · **kha** + n + pst + 3sg (in place of m, 1sg) |
| I ate mangoes | <bdi lang="mr-Deva">मी आंबे खाल्ले</bdi> | **mi** + dir · **amba** + dir.pl · **kha** + m + pst + 3pl (in place of 1sg) |
| she ate a chapati (तिने) | <bdi lang="mr-Deva">तिने पोळी खाल्ली</bdi> | **to** + obl + ne · **poli** + dir.sg · **kha** + f + pst + 3sg (in place of m) |
| Rahul read the book | <bdi lang="mr-Deva">राहुलने पुस्तक वाचले</bdi> | **rahul** + obl.sg + ne · **pustak** + dir.sg · **vac** + n + pst + 3sg (in place of m) |

## pāhile, saw: a past verb whose object takes -ला agrees with neither (the neutral form, -e)

| | the phrase | the words |
|---|---|---|
| he saw the boy (त्याने मुलाला) | <bdi lang="mr-Deva">त्याने मुलाला पाहिले</bdi> | **to** + obl + ne · **mulga** + obl.sg + la · **pah** + pst + n + 3sg |
| I saw Rahul (मी: no -ने) | <bdi lang="mr-Deva">मी राहुलला पाहिले</bdi> | **mi** + dir · **rahul** + obl.sg + la · **pah** + pst + n + 3sg |
| Seema saw me (मला) | <bdi lang="mr-Deva">सीमाने मला पाहिले</bdi> | **sima** + obl.sg + ne · **mi** + obl + la · **pah** + pst + n + 3sg |
| I ate (its object unsaid: neutral too) | <bdi lang="mr-Deva">मी खाल्ले</bdi> | **mi** + dir · **kha** + pst + n + 3sg |

## khāllās, you ate: तू takes -स after the ending that agrees with the object

| | the phrase | the words |
|---|---|---|
| you ate a mango | <bdi lang="mr-Deva">तू आंबा खाल्लास</bdi> | **tu** + dir · **amba** + dir.sg · **kha** + m + pst + 3sg + 2sg.subj |
| you ate a chapati | <bdi lang="mr-Deva">तू पोळी खाल्लीस</bdi> | **tu** + dir · **poli** + dir.sg · **kha** + f + pst + 3sg + 2sg.subj (in place of m) |
| you ate a banana | <bdi lang="mr-Deva">तू केळे खाल्लेस</bdi> | **tu** + dir · **kele** + dir.sg · **kha** + n + pst + 3sg + 2sg.subj (in place of m) |
| you ate mangoes | <bdi lang="mr-Deva">तू आंबे खाल्लेस</bdi> | **tu** + dir · **amba** + dir.pl · **kha** + m + pst + 3pl + 2sg.subj (in place of 3sg) |
| you ate chapatis | <bdi lang="mr-Deva">तू पोळ्या खाल्ल्यास</bdi> | **tu** + dir · **poli** + dir.pl · **kha** + f + pst + 3pl + 2sg.subj (in place of m, 3sg) |
| you ate bananas | <bdi lang="mr-Deva">तू केळी खाल्लीस</bdi> | **tu** + dir · **kele** + dir.pl · **kha** + n + pst + 3pl + 2sg.subj (in place of m, 3sg) |
| you saw the boy (his -ला: neutral, then -स) | <bdi lang="mr-Deva">तू मुलाला पाहिलेस</bdi> | **tu** + dir · **mulga** + obl.sg + la · **pah** + n + pst + 3sg + 2sg.subj |
| you ate (its object unsaid) | <bdi lang="mr-Deva">तू खाल्लेस</bdi> | **tu** + dir · **kha** + n + pst + 3sg + 2sg.subj |
| you did not eat (नाही says तू, the verb does not) | <bdi lang="mr-Deva">तू खाल्ले नाहीस</bdi> | **tu** + dir · **kha** + pst + n + 3sg · **nahi** + prs + 2sg |

## khāto, eats: in the present a verb with an object agrees with its subject

| | the phrase | the words |
|---|---|---|
| the girl eats a mango | <bdi lang="mr-Deva">मुलगी आंबा खाते</bdi> | **mulgi** + dir.sg · **amba** + dir.sg · **kha** + f + prs + 3sg (in place of m) |
| the boys eat a chapati | <bdi lang="mr-Deva">मुलगे पोळी खातात</bdi> | **mulga** + dir.pl · **poli** + dir.sg · **kha** + m + prs + 3pl (in place of 3sg) |

## moṭhā, big: an adjective or a possessive takes its noun's gender, number and case

| | the phrase | the words |
|---|---|---|
| a big house | <bdi lang="mr-Deva">मोठे घर</bdi> | **motha** + n + dir.sg · **ghar** + dir.sg |
| a big school | <bdi lang="mr-Deva">मोठी शाळा</bdi> | **motha** + f + dir.sg · **shala** + dir.sg |
| a big boy | <bdi lang="mr-Deva">मोठा मुलगा</bdi> | **motha** + m + dir.sg · **mulga** + dir.sg |
| big houses | <bdi lang="mr-Deva">मोठी घरे</bdi> | **motha** + n + dir.pl · **ghar** + dir.pl |
| in the big house (मोठ्या घरात) | <bdi lang="mr-Deva">मोठ्या घरात</bdi> | **motha** + n + obl.sg · **ghar** + obl.sg + ta |
| my sister | <bdi lang="mr-Deva">माझी बहीण</bdi> | **maza** + f + dir.sg · **bahin** + dir.sg |

## What the rules refuse

| | |
|---|---|
| ✗ attach mi (at before) | A subject after its verb: a subject stands before its head (`at: before`). |
| ✗ twice Case (obl, ja) | A subject in the oblique (मला): a subject is in the direct case (`as`). |
| ✗ twice Person (1, 2) | Two subjects marking two persons on one verb. |
| ✗ twice Gender (m, ghar) | An adjective in another gender than its noun's (मोठा घर). |
| ✗ twice Case (obl.sg, pah) | A past verb agreeing with an object that takes -ला (मी मुलाला पाहिला): the verb is neutral. |
| ✗ twice Case (dir, kha) | तू with a past verb written without its -स (तू आंबा खाल्ला): a course line writes it; only an answer may leave it out (Left out, below). |
| ✗ twice Case (dir, pah) | The same where the verb is neutral (तू मुलाला पाहिले). |
| ✗ twice Person (mi, kha) | -स with another subject (मी आंबा खाल्लास). |
| ✗ twice Case (obl, kha) | -स with a doer in -ने (त्याने आंबा खाल्लास). |
| ✗ incomplete Mood | The same with a name (राहुलने आंबा खाल्लास). |
| ✗ twice Case (dir, kha) | A third person doer without -ने (तो आंबा खाल्ला). |

## Heads found by the merge

The course's tokens state few heads: core `findHeads` finds them by the same merge, where the head marks a value the
word decides (a subject's person and number). A subject before two verbs (मी चहा पिते आणि शाळेत जाते; two clauses: मी
आलो नाही कारण मी आजारी होतो) is stated on its token in the source (`n`, `head`, `rel`), to the first. Of a pronoun and a noun beside a present
verb (ती पोळी खाते), both in the direct case, the pronoun is the subject: the verb marks its person, which the noun has
only by its part of speech. Each row is a phrase as a course sentence writes it.

| sentence | the words | found | unsettled |
|---|---|---|---|
| subject: a pronoun's person on its verb | <bdi lang="mr-Deva">मी जातो</bdi> | 1 → 2 nsubj |  |
| noun: a noun subject: its case and number are its own, which its part of speech requires (#249) | <bdi lang="mr-Deva">मुलगी आली</bdi> | 1 → 2 nsubj |  |
| you-object: तू by its -स, the object by the verb's agreement | <bdi lang="mr-Deva">तू आंबा खाल्लास</bdi> | 1 → 3 nsubj, 2 → 3 obj |  |
| you-negative: तू by नाही's ending, never the past verb's | <bdi lang="mr-Deva">तू खाल्ले नाहीस</bdi> | 1 → 3 nsubj |  |
| two-verbs: a subject before two verbs: unsettled | <bdi lang="mr-Deva">मी चहा पिते आणि जाते</bdi> | none | 1: 3 nsubj or 5 nsubj |

## Left out

What the prompt does not decide, the learner may choose (ADR 0085): a subject pronoun may be left out where the verb's
ending says its person and number (तू before a past verb with its -स too: आंबा खाल्लास): Marathi leaves a pronoun
subject out freely, its verb's agreement keeping who is meant (Dhongade & Wali 2009, pp. 202, 272): a personal pronoun,
or the distal तो, ती, ते, Marathi's third person pronoun (p. 49; `drop: {where:
[{PronType: Prs}, {PronType: Dem, Deixis: Remt}]}`: जातो for मी जातो, गेला for तो गेला). The proximal हा, ही, हे says this
one, which a prompt with *this* decides; a noun subject, and a subject with -ने, whose verb says only its object, never
are. तू beside a past verb may instead stand without the verb's -स (`unmarked`), never both left out.
`nabu variants ../courses/mr --write` adds them to the accept sets. Every row is REVIEW.

| phrase | the variants |
|---|---|
| <bdi lang="mr-Deva">मी जातो</bdi>: the ending says I | <bdi lang="mr-Deva">जातो</bdi> |
| <bdi lang="mr-Deva">तुम्ही गेलात</bdi>: the ending says you | <bdi lang="mr-Deva">गेलात</bdi> |
| <bdi lang="mr-Deva">तो गेला</bdi>: the ending says he | <bdi lang="mr-Deva">गेला</bdi> |
| <bdi lang="mr-Deva">मी आंबा खातो</bdi>: the ending says I, an object beside it | <bdi lang="mr-Deva">आंबा खातो</bdi> |
| <bdi lang="mr-Deva">तू आंबा खाल्लास</bdi>: -स says you; beside तू it may be left out | <bdi lang="mr-Deva">तू आंबा खाल्ला</bdi><br><bdi lang="mr-Deva">आंबा खाल्लास</bdi> |
| <bdi lang="mr-Deva">तू मुलाला पाहिलेस</bdi>: -स says you, the verb neutral | <bdi lang="mr-Deva">तू मुलाला पाहिले</bdi><br><bdi lang="mr-Deva">मुलाला पाहिलेस</bdi> |
| <bdi lang="mr-Deva">आंबा खाल्लास</bdi>: without तू, only -स says you: it stays | none |
| <bdi lang="mr-Deva">मी आंबा खाल्ला</bdi>: the verb says the mango, not I | none |
| <bdi lang="mr-Deva">हा राहुल आहे</bdi>: this one: the proximal stays | none |
| <bdi lang="mr-Deva">त्याने पुस्तक वाचले</bdi>: the verb says the book, not who read it | none |
| <bdi lang="mr-Deva">मुलगी आली</bdi>: a noun stays | none |
