# chg subjects: agreement across words (generated)
Written by tools/notes/chg-phrases.ts from languages/chg: never by hand. Merging across words: each phrase is its words joined by their relations (a
token's `head` and `rel`). One merge: a word merges onto its head's phrase as a lexeme merges onto its word, by its part
of speech's `on` in language.yaml's `phrase`. A subject (`nsubj`) stands before its head and has its person and number
marked there (`marks`): its head takes them, by `mergeFor`, in place of the person ending or copula it was given. A value
no lexeme of the head can bring is left unmarked (the third person singular: kätti), and a value the subject leaves open
may be brought beside one it marks (sizlär's -siz, which says Polite=Form, beside -lär). A predicate that writes no copula
is left as written (S 4.3.3, p. 23: män bay). A noun or a name heads a third person's phrase. Every form is REVIEW.
To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: `#/chg/chg-Arab/standard/phrases/w=*sizlar,nom>2:nsubj *kat,past,pp1s` (words apart by spaces,
each its lexemes apart by commas, the base marked *, then `>head:rel`).

Chaghatay drops its subject pronouns (the owner, 2026-12-08; S 4.3.3, 6.1), and a verb with a plural subject may leave
its -lAr out (S 6.3.1, p. 36: ular bardi; S 8, ular erdi(lär)): the tables give the form the subject marks whole.

## kättim, I left (s.cf07.1): the past's endings (S 6.3.1, p. 36)

| subject | | the phrase | the head |
|---|---|---|---|
| man | I | <bdi lang="chg" dir="rtl">من کتتیم</bdi> män kättim | **kat** + past + pp1s |
| san | you (one, familiar) | <bdi lang="chg" dir="rtl">سن کتتینک</bdi> sän kättiŋ | **kat** + past + pp2s (in place of pp1s) |
| siz | you (polite) | <bdi lang="chg" dir="rtl">سیز کتتینکیز</bdi> siz kättiŋiz | **kat** + past + pp2 (in place of pp1s) |
| biz | we | <bdi lang="chg" dir="rtl">بیز کتتوق</bdi> biz kättuq | **kat** + past + pp1p (in place of pp1s) |
| bizlar | we (bizlär) | <bdi lang="chg" dir="rtl">بیزلار کتتوق</bdi> bizlär kättuq | **kat** + past + pp1p (in place of pp1s) |
| sizlar | you (several) | <bdi lang="chg" dir="rtl">سیزلار کتتینکلار</bdi> sizlär kättiŋlar | **kat** + past + pp2s + p3pl (in place of pp1s) |
| ul | he, she, it | <bdi lang="chg" dir="rtl">اول کتتی</bdi> ul kätti | **kat** + past + p3 (in place of pp1s) |
| ular | they | <bdi lang="chg" dir="rtl">اولار کتتیلار</bdi> ular kättilär | **kat** + past + p3 + p3pl (in place of pp1s) |
| padishah | the king | <bdi lang="chg" dir="rtl">پادشاه کتتی</bdi> pādišāh kätti | **kat** + past + p3 (in place of pp1s) |
| padishah | the kings | <bdi lang="chg" dir="rtl">پادشاهلار کتتیلار</bdi> pādišāhlar kättilär | **kat** + past + p3 + p3pl (in place of pp1s) |

## kätämän, I leave (s.cf04.2): the Present-Future's endings (S 5.2.1, pp. 27-28)

| subject | | the phrase | the head |
|---|---|---|---|
| man | I | <bdi lang="chg" dir="rtl">من کتامن</bdi> män kätämän | **kat** + pres + p1s |
| san | you (one, familiar) | <bdi lang="chg" dir="rtl">سن کتاسن</bdi> sän kätäsän | **kat** + pres + p2s (in place of p1s) |
| siz | you (polite) | <bdi lang="chg" dir="rtl">سیز کتاسیز</bdi> siz kätäsiz | **kat** + pres + p2 (in place of p1s) |
| biz | we | <bdi lang="chg" dir="rtl">بیز کتامیز</bdi> biz kätämiz | **kat** + pres + p1p (in place of p1s) |
| bizlar | we (bizlär) | <bdi lang="chg" dir="rtl">بیزلار کتامیز</bdi> bizlär kätämiz | **kat** + pres + p1p (in place of p1s) |
| sizlar | you (several) | <bdi lang="chg" dir="rtl">سیزلار کتاسیزلار</bdi> sizlär kätäsizlär | **kat** + pres + p2 + p3pl (in place of p1s) |
| ul | he, she, it | <bdi lang="chg" dir="rtl">اول کتادور</bdi> ul kätädur | **kat** + pres + p3.dur (in place of p1s) |
| ular | they | <bdi lang="chg" dir="rtl">اولار کتادورلار</bdi> ular kätädurlar | **kat** + pres + p3.dur + p3pl (in place of p1s) |
| padishah | the king | <bdi lang="chg" dir="rtl">پادشاه کتادور</bdi> pādišāh kätädur | **kat** + pres + p3.dur (in place of p1s) |
| padishah | the kings | <bdi lang="chg" dir="rtl">پادشاهلار کتادورلار</bdi> pādišāhlar kätädurlar | **kat** + pres + p3.dur + p3pl (in place of p1s) |

## inimän, I am a younger brother (s.cf01.2): the copula on a predicate (S 4.3.2, pp. 22-23)

| subject | | the phrase | the head |
|---|---|---|---|
| man | I | <bdi lang="chg" dir="rtl">من اینیمن</bdi> män inimän | **ini** + nom + cop.1s |
| san | you (one, familiar) | <bdi lang="chg" dir="rtl">سن اینیسن</bdi> sän inisän | **ini** + nom + cop.2s (in place of cop.1s) |
| siz | you (polite) | <bdi lang="chg" dir="rtl">سیز اینیسیز</bdi> siz inisiz | **ini** + nom + cop.2 (in place of cop.1s) |
| biz | we | <bdi lang="chg" dir="rtl">بیز اینیمیز</bdi> biz inimiz | **ini** + nom + cop.1p (in place of cop.1s) |
| bizlar | we (bizlär) | <bdi lang="chg" dir="rtl">بیزلار اینیمیز</bdi> bizlär inimiz | **ini** + nom + cop.1p (in place of cop.1s) |
| sizlar | you (several) | <bdi lang="chg" dir="rtl">سیزلار اینیسیزلار</bdi> sizlär inisizlär | **ini** + nom + cop.2 + cop.pl (in place of cop.1s) |
| ul | he, she, it | <bdi lang="chg" dir="rtl">اول اینی&#x200C;دور</bdi> ul ini·dur | **ini** + nom + dur (in place of cop.1s) |
| ular | they | <bdi lang="chg" dir="rtl">اولار اینی&#x200C;دورلار</bdi> ular ini·durlar | **ini** + nom + dur + cop.pl (in place of cop.1s) |
| padishah | the king | <bdi lang="chg" dir="rtl">پادشاه اینی&#x200C;دور</bdi> pādišāh ini·dur | **ini** + nom + dur (in place of cop.1s) |
| padishah | the kings | <bdi lang="chg" dir="rtl">پادشاهلار اینی&#x200C;دورلار</bdi> pādišāhlar ini·durlar | **ini** + nom + dur + cop.pl (in place of cop.1s) |

## A predicate with no copula

| subject | | the phrase | the head |
|---|---|---|---|
| man | I | <bdi lang="chg" dir="rtl">من اینی</bdi> män ini | **ini** + nom |
| san | you (one, familiar) | <bdi lang="chg" dir="rtl">سن اینی</bdi> sän ini | **ini** + nom |
| siz | you (polite) | <bdi lang="chg" dir="rtl">سیز اینی</bdi> siz ini | **ini** + nom |

## What the rules refuse

| | |
|---|---|
| ✗ attach man (at before) | A subject after its verb: a subject stands before its head (`at: before`). |
| ✗ twice Person (1, 2) | Two subjects marking two persons on one verb: the person is marked twice. |

## Heads found by the merge

A course's tokens state no head: core `findHeads` finds them by the same merge. A word attaches onto another by a relation
of its part of speech's `on` only where the two, merged, are what the sentence writes (neither word gains or loses a
lexeme) and the head marks a value the word decides: its person and number, never one its part of speech brings of
itself (a noun's third person: a bare object is no subject). A word that more than one head would take is left
unsettled, and so is a word beside another the same head would take by the same relation. A word whose own lexemes
bring what a head marks (a predicate with its copula) heads its clause. Each row is a course sentence's tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
| s.cf01.2: the predicate's copula marks its subject | <bdi lang="chg" dir="rtl">من اینیمن</bdi> män inimän | 1 → 2 nsubj |  |
| s.cf07.1: the verb's ending marks its subject | <bdi lang="chg" dir="rtl">من کتتیم</bdi> män kättim | 1 → 2 nsubj |  |
| s.cf05.1: an object in the accusative is not taken | <bdi lang="chg" dir="rtl">من پچاقنی اچامن</bdi> män pičaqni ačamän | 1 → 3 nsubj |  |
| s.cv04.2: a bare object is not taken: the noun's third person is its own | <bdi lang="chg" dir="rtl">اول نماز اوتایدور</bdi> ul namāz ötäydur | 1 → 3 nsubj |  |
| s.02.24: ul as a determiner (ul.that) is no subject; yoq marks no person | <bdi lang="chg" dir="rtl">اول شهرده آط یوق</bdi> ul šahardä aṭ yoq | none |  |
| s.cf01.19: emas marks no person: nothing proves the relation | <bdi lang="chg" dir="rtl">اول المه ایماس</bdi> ul alma emäs | none |  |
| s.13.20: two verbs that each mark a third person: unsettled | <bdi lang="chg" dir="rtl">اول بزارغه بارور ایردی</bdi> ul bazārǧa barur erdi | none | 1: 3 nsubj or 4 nsubj |

## A subject swapped

A composed sentence (recombination, languages/chg/notes/rules.md) puts in a subject's place each lexeme that differs from it only in
what a head marks for it (core `swapsAt`; chg's personal pronouns, never kim or öz), and the one merge makes the head
again. A phrase with a reflexive (UD Reflex=Yes: öz) is not swapped: the reflexive agrees with its antecedent, which the
merge does not join yet. Nor is a first person, in either number, put in where a first-person personal pronoun no head
marks (an object, a postposition's complement) stands: we are I and others, so the subject would take in its referent,
which needs a reflexive (ul män učun kälür never becomes biz män učun kälämiz, which would want özümiz). A second person
may be another addressee, so it is put in (män sän učun kälämän becomes sän sän učun käläsän: you, for you over there;
the same addressee's line is the authored özüŋ učun; ADR 0183, the owner's ruling of 2026-12-20). Only a pronoun of the subject's own
clause counts (the PRON role's `binding`; core `clausesOf`): a conjunction joining clauses (`clause`: ammā, kim,
-ke; not wa or taqi, which join words as well, so a clause they join is not split) ends one, so män munda, ammā ul
anda·dur becomes män munda, ammā män anda·män. A wa or taqi whose token states its head (`rel: cc`, the conjunct after
it, as UD attaches a cc; issue #442) joins clauses where that conjunct is a predicate (a verb, a word with a copula or
a subject): män inimän wä ul siŋil·dur, its wä stated cc of siŋil·dur, is two clauses, and its ul may become män. One
with no head stated never splits a clause (#118). Each row is a course sentence, its subject found by the merge, swapped
at the word named.

| sentence | the swaps |
|---|---|
| s.cf07.1: a verb's ending | <bdi lang="chg" dir="rtl">بیز کتتوق</bdi> biz kättuq<br><bdi lang="chg" dir="rtl">بیزلار کتتوق</bdi> bizlär kättuq<br><bdi lang="chg" dir="rtl">سن کتتینک</bdi> sän kättiŋ<br><bdi lang="chg" dir="rtl">سیز کتتینکیز</bdi> siz kättiŋiz<br><bdi lang="chg" dir="rtl">سیزلار کتتینکلار</bdi> sizlär kättiŋlar<br><bdi lang="chg" dir="rtl">اول کتتی</bdi> ul kätti<br><bdi lang="chg" dir="rtl">اولار کتتیلار</bdi> ular kättilär |
| s.cf05.1: the Present-Future, an object between | <bdi lang="chg" dir="rtl">بیز پچاقنی اچامیز</bdi> biz pičaqni ačamiz<br><bdi lang="chg" dir="rtl">بیزلار پچاقنی اچامیز</bdi> bizlär pičaqni ačamiz<br><bdi lang="chg" dir="rtl">سن پچاقنی اچاسن</bdi> sän pičaqni ačasän<br><bdi lang="chg" dir="rtl">سیز پچاقنی اچاسیز</bdi> siz pičaqni ačasiz<br><bdi lang="chg" dir="rtl">سیزلار پچاقنی اچاسیزلار</bdi> sizlär pičaqni ačasizlär<br><bdi lang="chg" dir="rtl">اول پچاقنی اچادور</bdi> ul pičaqni ačadur<br><bdi lang="chg" dir="rtl">اولار پچاقنی اچادورلار</bdi> ular pičaqni ačadurlar |
| s.cf01.2: a predicate's copula | <bdi lang="chg" dir="rtl">بیز اینیمیز</bdi> biz inimiz<br><bdi lang="chg" dir="rtl">بیزلار اینیمیز</bdi> bizlär inimiz<br><bdi lang="chg" dir="rtl">سن اینیسن</bdi> sän inisän<br><bdi lang="chg" dir="rtl">سیز اینیسیز</bdi> siz inisiz<br><bdi lang="chg" dir="rtl">سیزلار اینیسیزلار</bdi> sizlär inisizlär<br><bdi lang="chg" dir="rtl">اول اینی&#x200C;دور</bdi> ul ini·dur<br><bdi lang="chg" dir="rtl">اولار اینی&#x200C;دورلار</bdi> ular ini·durlar |
| s.09.9: a reflexive: no swap | none |
| s.cf06.7: a postposition's second person: sän too (another addressee, ADR 0183) | <bdi lang="chg" dir="rtl">بیز سن اوچون کلامیز</bdi> biz sän učun kälämiz<br><bdi lang="chg" dir="rtl">بیزلار سن اوچون کلامیز</bdi> bizlär sän učun kälämiz<br><bdi lang="chg" dir="rtl">سن سن اوچون کلاسن</bdi> sän sän učun käläsän<br><bdi lang="chg" dir="rtl">سیز سن اوچون کلاسیز</bdi> siz sän učun käläsiz<br><bdi lang="chg" dir="rtl">سیزلار سن اوچون کلاسیزلار</bdi> sizlär sän učun käläsizlär<br><bdi lang="chg" dir="rtl">اول سن اوچون کلادور</bdi> ul sän učun kälädur<br><bdi lang="chg" dir="rtl">اولار سن اوچون کلادورلار</bdi> ular sän učun kälädurlar |
| s.cf05.19: a first-person object: never män, biz or bizlär (we are I and others, ADR 0183) | <bdi lang="chg" dir="rtl">سن بیزغه کلاسن</bdi> sän bizgä käläsän<br><bdi lang="chg" dir="rtl">سیز بیزغه کلاسیز</bdi> siz bizgä käläsiz<br><bdi lang="chg" dir="rtl">سیزلار بیزغه کلاسیزلار</bdi> sizlär bizgä käläsizlär<br><bdi lang="chg" dir="rtl">اول بیزغه کلادور</bdi> ul bizgä kälädur |
| apart: a second-person object not beside its subject: sän too (another addressee) | <bdi lang="chg" dir="rtl">بیز المه سنکا بیردوق</bdi> biz alma saŋa bärduq<br><bdi lang="chg" dir="rtl">بیزلار المه سنکا بیردوق</bdi> bizlär alma saŋa bärduq<br><bdi lang="chg" dir="rtl">من المه سنکا بیردیم</bdi> män alma saŋa bärdim<br><bdi lang="chg" dir="rtl">سن المه سنکا بیردینک</bdi> sän alma saŋa bärdiŋ<br><bdi lang="chg" dir="rtl">سیز المه سنکا بیردینکیز</bdi> siz alma saŋa bärdiŋiz<br><bdi lang="chg" dir="rtl">سیزلار المه سنکا بیردینکلار</bdi> sizlär alma saŋa bärdiŋlar<br><bdi lang="chg" dir="rtl">اولار المه سنکا بیردیلار</bdi> ular alma saŋa bärdilär |
| s.cf04.26: at 4, across clauses: män in the first clause is no concern of the second, so män is put in | <bdi lang="chg" dir="rtl">من مونده اما بیز انده&#x200C;میز</bdi> män munda ammā biz anda·miz<br><bdi lang="chg" dir="rtl">من مونده اما بیزلار انده&#x200C;میز</bdi> män munda ammā bizlär anda·miz<br><bdi lang="chg" dir="rtl">من مونده اما من انده&#x200C;من</bdi> män munda ammā män anda·män<br><bdi lang="chg" dir="rtl">من مونده اما سن انده&#x200C;سن</bdi> män munda ammā sän anda·sän<br><bdi lang="chg" dir="rtl">من مونده اما سیز انده&#x200C;سیز</bdi> män munda ammā siz anda·siz<br><bdi lang="chg" dir="rtl">من مونده اما سیزلار انده&#x200C;سیزلار</bdi> män munda ammā sizlär anda·sizlär<br><bdi lang="chg" dir="rtl">من مونده اما اولار انده&#x200C;دورلار</bdi> män munda ammā ular anda·durlar |
| clause: at 4, a first-person object in the subject's own clause after ammā: never män, biz or bizlär | <bdi lang="chg" dir="rtl">من مونده اما سن المه منکا بیردینک</bdi> män munda ammā sän alma maŋa bärdiŋ<br><bdi lang="chg" dir="rtl">من مونده اما سیز المه منکا بیردینکیز</bdi> män munda ammā siz alma maŋa bärdiŋiz<br><bdi lang="chg" dir="rtl">من مونده اما سیزلار المه منکا بیردینکلار</bdi> män munda ammā sizlär alma maŋa bärdiŋlar<br><bdi lang="chg" dir="rtl">من مونده اما اولار المه منکا بیردیلار</bdi> män munda ammā ular alma maŋa bärdilär |
| wa-clause: at 4, after s.cf01.27 with its män left unattached: wä stated cc of siŋil·dur, a predicate by its copula (issue #442), so two clauses and män is put in | <bdi lang="chg" dir="rtl">من اینیمن و بیز سنکلمیز</bdi> män inimän wä biz siŋilmiz<br><bdi lang="chg" dir="rtl">من اینیمن و بیزلار سنکلمیز</bdi> män inimän wä bizlär siŋilmiz<br><bdi lang="chg" dir="rtl">من اینیمن و من سنکلمن</bdi> män inimän wä män siŋilmän<br><bdi lang="chg" dir="rtl">من اینیمن و سن سنکلسن</bdi> män inimän wä sän siŋilsän<br><bdi lang="chg" dir="rtl">من اینیمن و سیز سنکلسیز</bdi> män inimän wä siz siŋilsiz<br><bdi lang="chg" dir="rtl">من اینیمن و سیزلار سنکلسیزلار</bdi> män inimän wä sizlär siŋilsizlär<br><bdi lang="chg" dir="rtl">من اینیمن و اولار سنکل&#x200C;دورلار</bdi> män inimän wä ular siŋil·durlar |
| wa-no-head: at 4, the same with no head stated: one clause (#118), never män, biz or bizlär | <bdi lang="chg" dir="rtl">من اینیمن و سن سنکلسن</bdi> män inimän wä sän siŋilsän<br><bdi lang="chg" dir="rtl">من اینیمن و سیز سنکلسیز</bdi> män inimän wä siz siŋilsiz<br><bdi lang="chg" dir="rtl">من اینیمن و سیزلار سنکلسیزلار</bdi> män inimän wä sizlär siŋilsizlär<br><bdi lang="chg" dir="rtl">من اینیمن و اولار سنکل&#x200C;دورلار</bdi> män inimän wä ular siŋil·durlar |
| wa-word: at 4, wä stated cc of ul, no predicate: it joins words, one clause (constructed) | <bdi lang="chg" dir="rtl">من اینیمن و سن سنکلسن</bdi> män inimän wä sän siŋilsän<br><bdi lang="chg" dir="rtl">من اینیمن و سیز سنکلسیز</bdi> män inimän wä siz siŋilsiz<br><bdi lang="chg" dir="rtl">من اینیمن و سیزلار سنکلسیزلار</bdi> män inimän wä sizlär siŋilsizlär<br><bdi lang="chg" dir="rtl">من اینیمن و اولار سنکل&#x200C;دورلار</bdi> män inimän wä ular siŋil·durlar |
| taqi-clause: at 5, ul mäni kördi taqi ul küldi (constructed): taqi stated cc of küldi, a verb (issue #442), so the object mäni is in the other clause and män is put in | <bdi lang="chg" dir="rtl">اول منی کوردی تقی بیز کولدوق</bdi> ul meni kördi taqi biz külduq<br><bdi lang="chg" dir="rtl">اول منی کوردی تقی بیزلار کولدوق</bdi> ul meni kördi taqi bizlär külduq<br><bdi lang="chg" dir="rtl">اول منی کوردی تقی من کولدوم</bdi> ul meni kördi taqi män küldüm<br><bdi lang="chg" dir="rtl">اول منی کوردی تقی سن کولدینک</bdi> ul meni kördi taqi sän küldiŋ<br><bdi lang="chg" dir="rtl">اول منی کوردی تقی سیز کولدینکیز</bdi> ul meni kördi taqi siz küldiŋiz<br><bdi lang="chg" dir="rtl">اول منی کوردی تقی سیزلار کولدینکلار</bdi> ul meni kördi taqi sizlär küldiŋlar<br><bdi lang="chg" dir="rtl">اول منی کوردی تقی اولار کولدیلار</bdi> ul meni kördi taqi ular küldilär |
| taqi-no-head: at 5, the same with no head stated: one clause, never män, biz or bizlär | <bdi lang="chg" dir="rtl">اول منی کوردی تقی سن کولدینک</bdi> ul meni kördi taqi sän küldiŋ<br><bdi lang="chg" dir="rtl">اول منی کوردی تقی سیز کولدینکیز</bdi> ul meni kördi taqi siz küldiŋiz<br><bdi lang="chg" dir="rtl">اول منی کوردی تقی سیزلار کولدینکلار</bdi> ul meni kördi taqi sizlär küldiŋlar<br><bdi lang="chg" dir="rtl">اول منی کوردی تقی اولار کولدیلار</bdi> ul meni kördi taqi ular küldilär |

## A noun put in another's place

A composed sentence may also put another lexeme in a noun's place (core `putsAt`, ADR 0171 amendment): one of the same
part of speech, the same values of its own and another meaning, its merged lexemes kept, and the one merge makes the
word again (the allomorphs follow the new stem). A lexeme of another part of speech, the word's own, or one another
word of the sentence writes (ini pičaq tilädi never becomes ini ini tilädi) is passed over,
and so is a word of a phrase (ADR 0170: a light verb's noun, a set ezafe phrase's words), whose meaning is the phrase's.
Each row is a course sentence, the noun at the place named, and the lexemes offered.

| sentence | offered | the puts |
|---|---|---|
| s.cf05.1: an object with -ni | `kitab`, `at.name`, `kat`, `pichaq` | <bdi lang="chg" dir="rtl">من کتابنی اچامن</bdi> män kitābni ačamän<br><bdi lang="chg" dir="rtl">من آتنی اچامن</bdi> män atni ačamän |
| s.09.9: a possessed object | `pichaq`, `at.name` | <bdi lang="chg" dir="rtl">اول اوز پچاقینی اوقودی</bdi> ul öz pičaqini oqudi<br><bdi lang="chg" dir="rtl">اول اوز آتینی اوقودی</bdi> ul öz atini oqudi |
| s.14.22: a word of a phrase (šukr qïl-, a light verb): none | `kitab`, `namaz` | none |
| s.cf08.18: a noun the sentence writes already: never ini | `ini`, `alma` | <bdi lang="chg" dir="rtl">اینی المه تیلادی</bdi> ini alma tilädi |

## Left out, left unmarked

What the prompt does not decide, the learner may choose (ADR 0085): the subject rules say what a sentence may leave out
(core `phraseVariants`, language.yaml `drop` and `unmarked`), and the one merge makes each variant. A subject
pronoun may be left out where its verb or copula still marks one of its values (chg is pro-drop: S 4.3.3); a third
person's -lAr may be left out on the verb or the copula (S 5.2.1, 6.3.1); a copula's person may be left out beside its
subject pronoun (S 4.3.3: män bay), never with the pronoun gone; and a pronoun of the same values and meaning may stand
for it (biz, bizlär). A numeral's noun may take the plural, its number stressed (Eckmann 1966 §94; `opens`, ADR 0189),
but not after bir, nor a counting word or a measure. A predicate with no copula marks nothing: its subject stays. Every row is REVIEW.

| phrase | the variants |
|---|---|
| <bdi lang="chg" dir="rtl">من کتتیم</bdi> män kättim: a verb's ending says I | <bdi lang="chg" dir="rtl">کتتیم</bdi> kättim |
| <bdi lang="chg" dir="rtl">اولار قیلدیلار</bdi> ular qildilar: they: the pronoun, -lAr or both left out | <bdi lang="chg" dir="rtl">اولار قیلدی</bdi> ular qildi<br><bdi lang="chg" dir="rtl">قیلدیلار</bdi> qildilar<br><bdi lang="chg" dir="rtl">قیلدی</bdi> qildi |
| <bdi lang="chg" dir="rtl">آطلار قیلدیلار</bdi> aṭlar qildilar: a noun subject: -lAr left out, the noun stays | <bdi lang="chg" dir="rtl">آطلار قیلدی</bdi> aṭlar qildi |
| <bdi lang="chg" dir="rtl">من اینیمن</bdi> män inimän: a copula: the pronoun or the copula left out, never both | <bdi lang="chg" dir="rtl">من اینی</bdi> män ini<br><bdi lang="chg" dir="rtl">اینیمن</bdi> inimän |
| <bdi lang="chg" dir="rtl">اولار یخشی&#x200C;دورلار</bdi> ular yaḫši·durlar: a third person's copula | <bdi lang="chg" dir="rtl">اولار یخشی&#x200C;دور</bdi> ular yaḫši·dur<br><bdi lang="chg" dir="rtl">اولار یخشی</bdi> ular yaḫši<br><bdi lang="chg" dir="rtl">یخشی&#x200C;دورلار</bdi> yaḫši·durlar<br><bdi lang="chg" dir="rtl">یخشی&#x200C;دور</bdi> yaḫši·dur |
| <bdi lang="chg" dir="rtl">من اینی</bdi> män ini: no copula: nothing marked, nothing left out | none |
| <bdi lang="chg" dir="rtl">بیز کتتوق</bdi> biz kättuq: biz or bizlär | <bdi lang="chg" dir="rtl">بیزلار کتتوق</bdi> bizlär kättuq<br><bdi lang="chg" dir="rtl">کتتوق</bdi> kättuq |
| <bdi lang="chg" dir="rtl">توقوز آط یوق</bdi> toqquz aṭ yoq: a numeral's noun, singular or, its number stressed, plural (#505) | <bdi lang="chg" dir="rtl">توقوز آطلار یوق</bdi> toqquz aṭlar yoq |
| <bdi lang="chg" dir="rtl">اوچ کشی کلدی</bdi> üč kiši käldi: the verb of the plural noun with -lAr or without | <bdi lang="chg" dir="rtl">اوچ کشیلار کلدیلار</bdi> üč kišilär käldilär<br><bdi lang="chg" dir="rtl">اوچ کشیلار کلدی</bdi> üč kišilär käldi |
| <bdi lang="chg" dir="rtl">ایکی کتابنی</bdi> ikki kitābni: the plural before the case | <bdi lang="chg" dir="rtl">ایکی کتابلارنی</bdi> ikki kitāblarni |
| <bdi lang="chg" dir="rtl">بیر آط</bdi> bir aṭ: bir is singular: no plural | none |
| <bdi lang="chg" dir="rtl">یتی پاره</bdi> yätti pāra: a counting word: no plural | none |
| <bdi lang="chg" dir="rtl">ایکی یاشته</bdi> ikki yašta: years of age: no plural | none |
