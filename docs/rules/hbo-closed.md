# Biblical Hebrew (hbo): the closed classes, and the closed-first track that teaches them

- Status: drafted 2026-12-01 for [ADR 0162](../adr/0162-tracks.md) (tracks); every line REVIEW.
- Sources: Joüon & Muraoka (2011, "JM §") for forms and syntax, cited by section (not yet checked page by page);
  Holladay for glosses. Van Pelt & Pratico, *Charts of Biblical Hebrew* (2007), Pratico & Van Pelt (2007) and Lambdin
  (1971) are in the library for checking paradigms: the forms pinned here (below) have not yet been checked against
  them. Facts only; no example sentence of anyone's. The sentences are drafted, not Bible passages: the owner allowed new sentences for this track
  (2026-12-01), and readings from a paradigm table for forms the Codex does not have (CLAUDE.md, Biblical Hebrew notes).

## What counts as closed

`packages/katantra/languages/hbo/language.yaml`'s `closed` (read by the compiler's `Language.is_closed`):

- every lexeme of the parts of speech ADP, AUX, CCONJ, DET, NUM, PART, PRON and SCONJ (the suffixed pronouns are
  PRON);
- every bound lexeme (the conjugations, the verb's prefixes and endings, the imperative, infinitives and participles,
  the cohortative and jussive, a noun's number and state, the agreement of adjectives and participles, the ה of
  direction);
- the words counted with them as the other courses' are: הָיָה, יֵשׁ and אַיִן, כֹּל, הִנֵּה and בִּי, the pronominal
  adverbs (where, when, how, why, here, there, thus) and the words of degree and focus (גַּם, עוֹד, מְאֹד, רַק, אַךְ,
  עַתָּה, יַחַד).

## The track

`courses/hbo/course.yaml` `tracks: [closed-first]`: eleven units of its own (`courses/hbo/units/cf01.yaml` …
`cf11.yaml`), 49 lessons and 246 sentences, no stories. First written by a generator never kept in the reference
library: the units are the source (#121, 2026-12-15), edited directly. Its generator (`gen.py` and one spec per unit)
asked @nabu/core for every token's lexical form, spells it pointed (the text) and in letters (the accept set), and cuts
each written lexeme's piece from the pointed word; the article after בְּ, לְ, כְּ is not listed, as the main track
writes it. A sentence ends with sof pasuq, as the main track's do.

| Unit | What it teaches | JM |
|---|---|---|
| cf01 | the personal pronouns in sentences with no verb; וְ; לֹא; הֲ | §§ 39, 104, 154, 160-161 |
| cf02 | the article; זֶה, זֹאת, אֵלֶּה; מִי, מָה; אַיֵּה, אֵיפֹה, אֵי; שָׁם, פֹּה; יֵשׁ, אֵין; הִנֵּה | §§ 35-37, 102, 154, 160 |
| cf03 | בְּ, לְ, כְּ, מִן (and with the article); אֶל, עַל, עִם, עַד, תַּחַת, בֵּין, אַחַר | §§ 103, 133 |
| cf04 | the suffixed pronouns on nouns and on prepositions; יֵשׁ לִי (I have) | §§ 94, 103, 154e |
| cf05 | the perfect and its persons; אֵת and אֹתוֹ; אֲשֶׁר | §§ 41-42, 125, 145, 158 |
| cf06 | the imperfect and its prefixes and endings; לֹא with it; כִּי, אִם, פֶּן | §§ 43-44, 113, 157, 167-168 |
| cf07 | the wayyiqtol (וַיִּ-, וַתִּ-, וָאֶ-); the weqatal; הָיָה, וַיְהִי, יְהִי | §§ 43, 47, 79, 117-119, 166 |
| cf08 | the imperative; נָא; בִּי; אַל with the jussive; לְמַעַן; הֲלֹם | §§ 48, 105, 114, 168 |
| cf09 | the infinitive with לְ; the participle; גַּם, עוֹד, מְאֹד, רַק, אַךְ, עַתָּה, כֹּה, כֵּן, יַחְדָּו | §§ 49-50, 102, 121, 124 |
| cf10 | אֶחָד to עֲשָׂרָה; כֹּל; the construct; לָמָּה, מַדּוּעַ, מָתַי, אֵיךְ, מֵאַיִן | §§ 92, 100, 129, 139, 161 |
| cf11 | שֶׁ; כָּמוֹךָ, עִמָּדִי; לְבִלְתִּי; the infinitive absolute; the passive participle; the cohortative; the dual; the ה of direction; the feminine plural | §§ 38, 45, 50, 91, 93, 114, 123, 160 |

Then the vocabulary phase (`phase: vocabulary` from `cv01.yaml`): eight units, 24 lessons and 121 sentences over the
main track's words (the family; day and night; the king and his servant; at the well; words and names; in the garden;
on the road; blessed is the LORD), each with a short drafted story.

The open words the closed phase needs (the compiler's `track.open-lexeme` list): אִישׁ, אִשָּׁה, אָדָם, טוֹב, גָּדוֹל,
קוֹל, שֵׁם, אָב, אֵם, אָח, בֵּן, בַּיִת, עִיר, גַּן, הַר, עֵץ, יוֹם, מַיִם, מֶלֶךְ, יֶלֶד; the verbs שָׁמַר (the paradigm
verb), שָׁמַע, הָלַךְ, יָשַׁב, בּוֹא, אָמַר, נָתַן, רָאָה, יָדַע, קָרָא, יָרֵא; בָּרוּךְ, כִּבֵּד; the names יְהוָה, יַעֲקֹב,
יוֹסֵף.

## Readings

Each token's Tiberian reading is the main track's where it writes the same word with the same lexemes (so
`consistentReadings` holds), else nabu.audio.pointing's from the pointed word, stress by rule. The lost generator
corrected what the rules get wrong (its `READINGS`, each REVIEW; a new token needs the same by hand): the heavy suffixes -tem, -ḵem, -ten take the
stress (ʾattém, rəʾîṯém, qôləḵém); a perfect's -tî, -tā after a quiescent alef is stressed before it (bā́ʾṯî,
māṣā́ʾṯî); the weqatal moves the stress to -tā, -tî (wəšāmartā́); the qal perfect's qamets before a vocal shewa is
long (šāmərâ: the morphology code passed); לָמָּה lā́mmâ, הָהָרָה hāhā́râ. A sentence's last word is in pause: the
sentences end on words whose pausal form is their contextual one, or take the pinned pausal form (מִי אָתָּה, מָיִם).

כִּי's lexicon entry pins its word card's reading (kî-, the main track's most common), which the track's כִּי would
otherwise have changed, with its clip.

## Changes to the lexicon it needed

- 15 new lexemes: אֲנַחְנוּ, אַתֶּם; עַתָּה, כֵּן, רַק, אַךְ, פֹּה, מָתַי, אֵיךְ, לָמָּה; פֶּן; שְׁלֹשָׁה, אַרְבָּעָה, חֲמִשָּׁה,
  עֲשָׂרָה (the forms with a masculine noun).
- Pinned forms: the plurals אֲנָשִׁים, מְלָכִים, בָּנִים; אֹת before a suffix (אֹתוֹ); בּ before a suffix (בּוֹ); בֵּית
  before a suffix (בֵּיתוֹ); עֶבֶד and בַּת are `construct-same`.
- A rule fix: the suffixed pronouns' series after a final consonant missed a final שׁ or שׂ (a set matches a letter
  with its marks exactly): אִישׁ + -î gave אִישׁי. Each of the seven allomorphs has a twin after `{CLOSE}{SDOT}`
  (`SDOT` in language.yaml): אִישִׁי, אִישָׁהּ.

## What the rules do not give yet (found writing the track; the sentences avoid them)

- Stems before a suffix the lexicon does not pin (בִּתּוֹ, אֲחֹתוֹ, מַלְכּוֹ, עַבְדִּי, אֲדֹנוֹ).
- The cohortative and jussive of a regular verb (only stored forms), the 3fp imperfect.

Given since the track was written (2026-12-01, all REVIEW): הָלַךְ's imperfect, wayyiqtol and infinitive (listed
forms: יֵלֵךְ, וַתֵּלֶךְ, לֶכֶת; JM § 75g); לָקַח's assimilation (listed: יִקַּח, וַיִּקַּח, אֶקַּח, קַחַת; JM § 72);
the I-alef imperative (אֱמֹר, אֱכֹל: a stem template, JM § 73) and the III-he imperative after ח, ע or ה (עֲלֵה,
הֱיֵה: JM § 79), with וֶהְיֵה's conjunction (`rule:hbo-conjunction|he`); the ה of direction after a consonant
(הָעִירָה: `rule:hbo-directional`, JM § 93c); and the stems before a suffix whose own shape depends on the stem
(אֹתִי, אִמָּהּ, בֵּיתִי, עִמָּנוּ, מִמֶּנִּי, לָהֶם: pinned stems keyed to the suffix's plain shape, as the lexicon keys
them).

## Not taught yet

- הֵנָּה, אַתֵּן, אֵלֶּה's other uses, the numbers above ten and the feminine forms of three to ten; the ordinals;
  מִי with suffixes; לִפְנֵי and the other compound prepositions; the energic nun; the niphal, piel, hiphil and
  hithpael as forms (the course's verbs in them are lexemes of their own).

## Every closed lexeme

| Class | Lexeme | Written | Gloss | Unit | Lesson |
|---|---|---|---|---|---|
| PRON | anachnu | אֲנַחְנוּ | we | cf01 | hbo.cf01.we-they |
| PRON | ani | אֲנִי | I | cf01 | hbo.cf01.i-you |
| PRON | anokhi | אָנֹכִי | I | cf01 | hbo.cf01.i-you |
| PRON | at | אַתְּ | you (to a woman) | cf01 | hbo.cf01.i-you |
| PRON | atta | אַתָּה | you (to a man) | cf01 | hbo.cf01.i-you |
| PRON | attem | אַתֶּם | you (to several people) | cf01 | hbo.cf01.we-they |
| PRON | hem | הֵם | they (m.) | cf01 | hbo.cf01.we-they |
| PRON | hi | הִיא | she; it | cf01 | hbo.cf01.he-she |
| PRON | hu | הוּא | he; it | cf01 | hbo.cf01.he-she |
| PRON | mah | מָה | what? (מַה־, also מֶה) | cf02 | hbo.cf02.who-what |
| PRON | mi | מִי | who? | cf02 | hbo.cf02.who-what |
| PRON | sfx-1cs | ני | my; me (the suffix -î, -nî) | cf02 | hbo.cf02.there-is |
| PRON | sfx-1cp | נו | our; us (the suffix -ēnû, -nû) | cf04 | hbo.cf04.our-their |
| PRON | sfx-2fs | ך | your; you (said to a woman: the suffix -ēḵ, -ḵ) | cf04 | hbo.cf04.my-your |
| PRON | sfx-2mp | כם | your; you (said to several people: the suffix -ḵem) | cf04 | hbo.cf04.our-their |
| PRON | sfx-2ms | כה | your; you (said to a man: the suffix -ḵā) | cf04 | hbo.cf04.my-your |
| PRON | sfx-3fs | ה | her; it (f.) (the suffix -āh, -hā) | cf04 | hbo.cf04.his-her |
| PRON | sfx-3mp | הם | their; them (the suffix -ām, -hem) | cf04 | hbo.cf04.our-their |
| PRON | sfx-3ms | ו | his; him (the suffix -ô, -w, -hû) | cf04 | hbo.cf04.his-her |
| DET | ha | הַ | the (written joined to the next word) | cf01 | hbo.cf01.not |
| DET | zeh | זֶה | this (m.) | cf01 | hbo.cf01.question |
| DET | elleh | אֵלֶּה | these | cf02 | hbo.cf02.this |
| DET | zot | זֹאת | this (f.); this thing | cf02 | hbo.cf02.this |
| ADP | ad | עַד | until; as far as | cf03 | hbo.cf03.to |
| ADP | ahar | אַחַר | after; behind | cf03 | hbo.cf03.from |
| ADP | al | עַל | on, upon; over; about, concerning | cf03 | hbo.cf03.on-with |
| ADP | be | בְּ | in; at; with, by (written joined to the next word) | cf03 | hbo.cf03.in |
| ADP | beyn | בֵּין | between (בֵּין X וּבֵין Y: between X and Y) | cf03 | hbo.cf03.on-with |
| ADP | el | אֵל | to, toward (written אֶל־, joined to the next word) | cf03 | hbo.cf03.to |
| ADP | im.with | עִם | with (with suffixes עִמִּי 'with me', עִמְּךָ 'with you') | cf03 | hbo.cf03.on-with |
| ADP | ke | כְּ | like, as (written joined to the next word) | cf03 | hbo.cf03.in |
| ADP | le | לְ | to, for (written joined to the next word) | cf03 | hbo.cf03.to |
| ADP | min | מִן | from; out of; than (מִן־, or מִ- joined to the word) | cf03 | hbo.cf03.from |
| ADP | tahat | תַּחַת | under, beneath; instead of | cf03 | hbo.cf03.on-with |
| ADP | et | אֵת | the mark of a definite direct object (not translated) | cf05 | hbo.cf05.he-she |
| ADP | immad | עִמָּד | with (only with suffixes: עִמָּדִי 'with me') | cf11 | hbo.cf11.like-you |
| ADP | kemo | כְּמוֹ | like, as (with suffixes: כָּמוֹךָ 'like you, as yourself') | cf11 | hbo.cf11.like-you |
| CCONJ | we | וְ | and (written joined to the next word) | cf01 | hbo.cf01.he-she |
| SCONJ | asher | אֲשֶׁר | who, which, that (relative) | cf05 | hbo.cf05.who |
| SCONJ | im | אִם | if; (עַד אִם) until | cf06 | hbo.cf06.that-if |
| SCONJ | ki | כִּי | that; because, for | cf06 | hbo.cf06.that-if |
| SCONJ | pen | פֶּן | lest, so that … not | cf06 | hbo.cf06.that-if |
| SCONJ | lemaan | מַעַן | so that, in order that; for the sake of | cf08 | hbo.cf08.do-not |
| SCONJ | she | שֶׁ | who, which, that (the short relative, written joined: שֶׁ־) | cf11 | hbo.cf11.like-you |
| PART | ha.q | הֲ | (marks a yes-no question: הֲ, written joined to the next word) | cf01 | hbo.cf01.question |
| PART | lo | לֹא | not; no | cf01 | hbo.cf01.not |
| PART | al.neg | אַל | do not (with the jussive: אַל־תִּירָא 'do not fear') | cf08 | hbo.cf08.do-not |
| PART | na | נָא | please, now (softens a command or request) | cf08 | hbo.cf08.please |
| PART | bilti | בִּלְתִּי | not (לְבִלְתִּי + infinitive: not to) | cf11 | hbo.cf11.like-you |
| NUM | arbaah | אַרְבָּעָה | four | cf10 | hbo.cf10.how-many |
| NUM | asarah | עֲשָׂרָה | ten | cf10 | hbo.cf10.how-many |
| NUM | ehad | אֶחָד | one | cf10 | hbo.cf10.how-many |
| NUM | hamishah | חֲמִשָּׁה | five | cf10 | hbo.cf10.how-many |
| NUM | shloshah | שְׁלֹשָׁה | three | cf10 | hbo.cf10.how-many |
| NUM | shnayim | שְׁנַיִם | two (שְׁנֵיהֶם: the two of them) | cf10 | hbo.cf10.how-many |
| VERB | eyn | אַיִן | there is not; is not (אֵין, with suffixes אֵינֶנּוּ 'he is not') | cf02 | hbo.cf02.there-is |
| VERB | yesh | יֵשׁ | there is, there are | cf02 | hbo.cf02.there-is |
| VERB | hayah | הָיָה | to be; to become, happen | cf07 | hbo.cf07.it-was |
| ADV | ay | אֵי | where? (אֵי; with a suffix אַיֶּכָּה 'where are you?') | cf02 | hbo.cf02.where |
| ADV | ayyeh | אַיֵּה | where? | cf02 | hbo.cf02.where |
| ADV | eifoh | אֵיפֹה | where? | cf02 | hbo.cf02.where |
| ADV | po | פֹּה | here | cf02 | hbo.cf02.where |
| ADV | sham | שָׁם | there | cf02 | hbo.cf02.where |
| ADV | halom | הֲלֹם | here, to this place | cf08 | hbo.cf08.come |
| ADV | akh | אַךְ | surely; only, but | cf09 | hbo.cf09.only-now |
| ADV | attah | עַתָּה | now | cf09 | hbo.cf09.only-now |
| ADV | gam | גַּם | also, too; even | cf09 | hbo.cf09.also-still |
| ADV | ken | כֵּן | so, thus; rightly | cf09 | hbo.cf09.only-now |
| ADV | koh | כֹּה | thus, so; here | cf09 | hbo.cf09.only-now |
| ADV | meod | מְאֹד | very; (as a noun) strength, might | cf09 | hbo.cf09.also-still |
| ADV | od | עוֹד | again; still; more | cf09 | hbo.cf09.also-still |
| ADV | raq | רַק | only; but | cf09 | hbo.cf09.only-now |
| ADV | yahdav | יַחַד | together | cf09 | hbo.cf09.together |
| ADV | ayin.whence | אַיִן | where? (מֵאַיִן: from where?) | cf10 | hbo.cf10.why |
| ADV | ekh | אֵיךְ | how? | cf10 | hbo.cf10.why |
| ADV | lammah | לָמָּה | why? | cf10 | hbo.cf10.why |
| ADV | maddua | מַדּוּעַ | why? | cf10 | hbo.cf10.why |
| ADV | matay | מָתַי | when? | cf10 | hbo.cf10.why |
| bound | fs | (unwritten) | -â, -et: one woman, one feminine thing (an adjective, a participle) | cf01 | hbo.cf01.he-she |
| bound | mp | (unwritten) | -îm: several (an adjective, a participle) | cf01 | hbo.cf01.we-they |
| bound | ms | (unwritten) | one man, one masculine thing: no ending, a zero | cf01 | hbo.cf01.i-you |
| bound | sg | (unwritten) | one (a noun): no ending, a zero | cf01 | hbo.cf01.i-you |
| bound | pl | (unwritten) | several (a noun): its plural is the noun's own stored form (-îm, -ôṯ: JM §§ 90, 96-97) | cf02 | hbo.cf02.this |
| bound | perf-1cp | (unwritten) | -nû: we (the perfect) | cf05 | hbo.cf05.we-they |
| bound | perf-1cs | (unwritten) | -tî: I (the perfect) | cf05 | hbo.cf05.i-you |
| bound | perf-2fs | (unwritten) | -t: you, a woman (the perfect) | cf05 | hbo.cf05.i-you |
| bound | perf-2mp | (unwritten) | -tem: you, several (the perfect) | cf05 | hbo.cf05.we-they |
| bound | perf-2ms | (unwritten) | -tā: you, a man (the perfect) | cf05 | hbo.cf05.i-you |
| bound | perf-3cp | (unwritten) | -û: they (the perfect) | cf05 | hbo.cf05.we-they |
| bound | perf-3fs | (unwritten) | -â: she (the perfect) | cf05 | hbo.cf05.he-she |
| bound | perf-3ms | (unwritten) | he (the perfect): the stem alone, a zero | cf05 | hbo.cf05.he-she |
| bound | qatal | (unwritten) | the perfect (qatal): its endings say who, a zero beside the weqatal's vav | cf05 | hbo.cf05.he-she |
| bound | fs.verb | (unwritten) | -î: you, a woman (the imperfect, the imperative) | cf06 | hbo.cf06.i-you |
| bound | impf-1cp | (unwritten) | ni-: we (the imperfect, the wayyiqtol) | cf06 | hbo.cf06.we-you |
| bound | impf-1cs | (unwritten) | ʾe-: I (the imperfect, the wayyiqtol) | cf06 | hbo.cf06.i-you |
| bound | impf-2 | (unwritten) | ti-: you (the imperfect, the wayyiqtol) | cf06 | hbo.cf06.i-you |
| bound | impf-3 | (unwritten) | yi-: he, they (the imperfect, the wayyiqtol); ti- with -nâ, they (women) | cf06 | hbo.cf06.he-will |
| bound | impf-3fs | (unwritten) | ti-: she (the imperfect, the wayyiqtol) | cf06 | hbo.cf06.he-will |
| bound | mp.verb | (unwritten) | -û: you, they, several (the imperfect, the imperative) | cf06 | hbo.cf06.he-will |
| bound | ms.verb | (unwritten) | one man (the imperfect, the imperative): no ending, a zero | cf06 | hbo.cf06.he-will |
| bound | yiqtol | (unwritten) | the imperfect (yiqtol): its prefix says who, a zero beside the wayyiqtol's vav | cf06 | hbo.cf06.he-will |
| bound | jus | (unwritten) | the jussive: let him (it) …; with אַל, do not …! (a zero: its forms are stored) | cf07 | hbo.cf07.it-was |
| bound | wayyiqtol | (unwritten) | wa-: and … did, the narrative past (wayyiqtol) | cf07 | hbo.cf07.and-he |
| bound | weqatal | (unwritten) | wə-: and (then) … shall, the converted perfect (weqatal) | cf07 | hbo.cf07.and-then |
| bound | impv | (unwritten) | the imperative: the imperfect's stem with no prefix, a zero (JM § 48) | cf08 | hbo.cf08.go |
| bound | inf | (unwritten) | the infinitive construct: to …, a zero (JM § 49) | cf09 | hbo.cf09.to-do |
| bound | ptc | (unwritten) | the participle: one who …, …ing, a zero (JM § 50) | cf09 | hbo.cf09.is-doing |
| bound | cons | (unwritten) | the construct state: X of …, the noun's own stored form (JM § 92) | cf10 | hbo.cf10.all |
| bound | coh | (unwritten) | the cohortative: let me, let us … (-â; a zero: its forms are stored) | cf11 | hbo.cf11.blessed |
| bound | dir | ה | toward: the directional -â (שְׁכֶמָה 'to Shechem', הַבַּיְתָה 'home') | cf11 | hbo.cf11.blessed |
| bound | du | (unwritten) | two of a pair (a noun): its dual is the noun's own stored form (-áyim: JM § 91) | cf11 | hbo.cf11.pairs |
| bound | fp | (unwritten) | -ôṯ: several women, several feminine things (an adjective, a participle) | cf11 | hbo.cf11.pairs |
| bound | fp.verb | (unwritten) | -nâ: you, they, several women (the imperfect, the imperative) | cf11 | hbo.cf11.pairs |
| bound | infabs | (unwritten) | the infinitive absolute, a zero (JM § 49) | cf11 | hbo.cf11.like-you |
| bound | pass | (unwritten) | the passive participle: …ed, a zero (JM § 50c) | cf11 | hbo.cf11.blessed |
| bound | perf-2fp | (unwritten) | -ten: you, several women (the perfect) | cf11 | hbo.cf11.pairs |
| INTJ | hinneh | הִנֵּה | look!, here is …; (with a suffix) here I am | cf02 | hbo.cf02.there-is |
| INTJ | bi | בִּי | please, pardon (בִּי אֲדֹנִי: please, my lord) | cf08 | hbo.cf08.come |
| NOUN | kol | כֹּל | all, every; the whole (כָּל־, כֹּל) | cf10 | hbo.cf10.all |

119 closed lexemes.
