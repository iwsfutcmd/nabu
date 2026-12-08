# chg subjects: agreement across words (generated)
Written by packages/core/scripts/chg-phrases.ts from lexicons/chg and profiles/chg-Arab.standard.yaml and
chg-Latn.schluessel.yaml: never by hand. Merging across words: each phrase is its words joined by their relations (a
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
| ul | he, she, it | <bdi lang="chg" dir="rtl">اول اینی‌دور</bdi> ul ini·dur | **ini** + nom + dur (in place of cop.1s) |
| ular | they | <bdi lang="chg" dir="rtl">اولار اینی‌دورلار</bdi> ular ini·durlar | **ini** + nom + dur + cop.pl (in place of cop.1s) |
| padishah | the king | <bdi lang="chg" dir="rtl">پادشاه اینی‌دور</bdi> pādišāh ini·dur | **ini** + nom + dur (in place of cop.1s) |
| padishah | the kings | <bdi lang="chg" dir="rtl">پادشاهلار اینی‌دورلار</bdi> pādišāhlar ini·durlar | **ini** + nom + dur + cop.pl (in place of cop.1s) |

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
