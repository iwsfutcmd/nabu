# Lebanese Arabic (apc): the closed classes, and the closed-first track that teaches them

- Status: drafted 2026-11-30 for [ADR 0162](../adr/0162-tracks.md) (tracks); every line REVIEW.
- Source: Kline (2022), *The Fundamentals of Lebanese Grammar* (Routledge), cited by book page (PDF page − 9). Facts
  only; no example sentence is taken from it. Every Arabic spelling taken from it was read on a page image.
- What it covers: Beirut speech, as the main track does. Regional forms Kline lists (ma …-sh, la7, ha-) are not taught.

## What counts as closed

`packages/katantra/languages/apc/language.yaml`'s `closed` (read by the compiler's `Language.is_closed`):

- every lexeme of the parts of speech ADP, AUX, CCONJ, DET, NUM, PART, PRON and SCONJ;
- every bound lexeme (the person prefixes and endings, the mood and aspect zeros, the number and agreement endings,
  the participles);
- the words counted with them, as fa's are (2026-11-29): badd- (want), fi- (can), lezem (must), 3end- (have, an ADP);
  ken and its sisters (kan, sar, dall, ma 3ad, ba3d- still); the pronominal and place adverbs (hon, honik, wen, kif,
  emta, lesh, 2addesh, hala2, ba3dein, hek, dayman, abadan, mumken, ktir, shway, kamen, aktar, sawa, la7al-, fo2,
  ta7t, jouwwa, barra); fi (there is); every numeral and the ordinals (awwal to 3asher); eh and la2.

## The track

`courses/apc/course.yaml` `tracks: [closed-first]`: thirteen units of its own (`courses/apc/units/cf01.yaml` …
`cf13.yaml`), 65 lessons and 354 sentences, no stories. First written by a generator never kept in the reference
library: the units are the source (#121, 2026-12-15), edited directly. Its generator (`gen.py` and one spec per unit)
asked @nabu/core for every token's lexical form and its spellings in both orthographies: the Arabic script as one word
with its proclitics, Arabizi with them apart (el, w, b, la, hal, 3a; 3al and bel joined), as the main track writes them.

| Unit | What it teaches | Kline |
|---|---|---|
| cf01 | the personal pronouns, an adjective agreeing with them (-e, -in), mish, w, aw, bas | ch. 3, 5, 7 (p. 10-15, 25-27, 39) |
| cf02 | hayda, hayde, haydol; haydek, haydik, holik; el and hal-; a noun's plural; hon, honik; eh, la2 | p. 8, 43-44, 58-59 |
| cf03 | shu, meen, wen, kif, lesh, emta, 2addesh, kam, ayya; fi and ma fi; 7ada, shi | p. 45-46, 61 |
| cf04 | the possessive endings, the ة said t before them; a noun before a name (Rami's key) | p. 41, 55-57 |
| cf05 | b-, 3a, la, fo2, ta7t, 7add, janb, bein, wara, 2eddem, ma3, men, metl, bala, bidoun; jouwwa, barra; 3end- and ma3- (have) | p. 48-53, 115-117 |
| cf06 | the present (b- and the person prefixes and endings), ma, 3am (right now), 3an | p. 74-104, 120 |
| cf07 | badd-, fi-, lezem, ra7, ta with the verb without b-; the command; ma before it (don't) | p. 105-119, 157-166 |
| cf08 | the past's endings, ma, ken, ken 3am (was doing), ken + verb (used to) | p. 60-62, 95-99 |
| cf09 | the object endings on a verb (-on, them, new), the dative -l- endings | p. 42-43, 113 |
| cf10 | la2anno, enno, iza, law, lamma, 2abel(ma), ba3d(ma), yalli, illa, ghayr, ta (so that) | p. 34-35, 52, 63-68, 153-156, 179-187 |
| cf11 | sefr to alf; tlet … 3ashr before a plural noun; the teens' r; the dual; the ordinals | p. 171-176 |
| cf12 | kell, ba3d, nafs, wala; ktir, shway, kamen, aktar … men; hala2, ba3dein, dayman, abadan, mumken, hek, la7al-; ya; -lna, -lik, -lkon | p. 28-38, 43, 167-170, 188 |
| cf13 | sar, dall, ba3d- (still), ma 3ad; the participle; the passive participle | p. 35-36, 60-73, 122-145 |

Then the vocabulary phase (`phase: vocabulary` from `cv01.yaml`): eight units of its own, 36 lessons and 190 new
sentences over the course's vocabulary (the main track's words, shared through the lexicon), each with a story:
greetings and the family, food and drink, the home and the street, the day and the time, likes and free time,
shopping, the weather and travel, health, the phone and work.

The open words the closed phase needs (the compiler's `track.open-lexeme` list): the hosts chosen for the forms
they show (fer7an, na3san: adjectives in -an; mefte7, 3elbe, dafter: a masculine noun, a feminine in -e, a sun
letter, each with a stored plural; katab, shal, masha, shadd, rattab: a sound, a hollow, a weak-final, a doubled and
a Form II verb), two names (Rami, Nour) and bukra.

## Changes to the lexicon it needed

- 40 new lexemes, each with a lexical form and its spellings: the hosts above; haydol, haydek, haydik, holik (p. 43);
  ayya (p. 46: Kline writes أيّ); 3an, metl, bein, janb, wara, 2eddem, jouwwa, barra (p. 49); obj-3pl, -on on a verb
  (p. 42); sefr; arb3in, sittin, sab3in, tmenin, tes3in (p. 172); the ordinals telet to 3asher (p. 175).
- men and 3an double their n before a vowel ending (menni, menno, 3anno: p. 14, 47, 51, 111).
- tlete to 3ashra have their short form before a noun (tlet, arba3, khams, sett, sabe3, tmen, tese3, 3ashr: p. 171)
  as a free allomorph: the main track says the long one before a noun too (khamse w nos, 3ashra dollar), and an
  allomorph cannot yet ask whether the noun after it is plural.
- The lemma of rattab takes its marks from the vocalization's `lexemes` (beside the command's رَتِّب).
- No word the main track writes gets new marks in the vocalization: the track's tokens pin their own where they
  differ, so no clip of the main track goes stale.

## Not taught yet

- **The rules do not give yet** (rule debt): an object after the plural's -o (katabouha) or the woman's -i (shiliya);
  the helping vowel before -lna and -lkon (Kline's katabelna, lezemelkon: the rules give katablna).
- **Demonstratives' short forms** ha and hol (p. 44); **mann-** (am not, p. 62); **taba3** (of, belonging to,
  p. 50-53); **(e)l-** (have, own, p. 118); **ba2a, ma ba2a**; **fa**, **ya … ya**, **7atta**, **kermel** (p. 63, 186);
  the subordinators in -ma beyond 2abelma and ba3dma (beinma, metl ma, talma, kellma …, p. 34-35, 52); **ayy** (any).
- **The prepositions Kline lists that the course lacks**: la7add, 7awal, 3a tul, bwejj, 3aks, ka, 7asab, badal,
  3ashen, kermel, 3abr (p. 48-50).
- **The big numbers**: mitein, alfein, the hundreds, malyon.

## Every closed lexeme

| Class | Lexeme | Written | Gloss | Unit | Lesson |
|---|---|---|---|---|---|
| PRON | ana | أنا ana | I | cf01 | apc.cf01.i-you |
| PRON | enta | إنت enta | you | cf01 | apc.cf01.i-you |
| PRON | enti | إنتي enti | you (to a woman) | cf01 | apc.cf01.i-you |
| PRON | ento | إنتو ento | you (to several people) | cf01 | apc.cf01.we-they |
| PRON | henne | هنّ henne | they | cf01 | apc.cf01.we-they |
| PRON | hiyye | هي hiyye | she | cf01 | apc.cf01.he-she |
| PRON | huwwe | هو huwwe | he | cf01 | apc.cf01.he-she |
| PRON | nehna | نحنا ne7na | we | cf01 | apc.cf01.we-they |
| PRON | hayda | هيدا hayda | this (masculine) | cf02 | apc.cf02.this |
| PRON | hayde | هيدي hayde | this (feminine) | cf02 | apc.cf02.this |
| PRON | haydek | هيداك haydek | that (masculine) | cf02 | apc.cf02.that |
| PRON | haydik | هيديك haydik | that (feminine) | cf02 | apc.cf02.that |
| PRON | haydol | هيدول haydol | these | cf02 | apc.cf02.these-those |
| PRON | holik | هوليك holik | those | cf02 | apc.cf02.these-those |
| PRON | 7ada | حدا 7ada | someone; anyone; (with ma) no one | cf03 | apc.cf03.there-is |
| PRON | meen | مين meen | who | cf03 | apc.cf03.what-who |
| PRON | shi | شي shi | something; anything | cf03 | apc.cf03.there-is |
| PRON | shu | شو shu | what | cf03 | apc.cf03.what-who |
| PRON | poss-1pl | نا na | -na: our | cf04 | apc.cf04.our-their |
| PRON | poss-1sg | ي i | -i: my (ending on a noun) | cf04 | apc.cf04.my-your |
| PRON | poss-2fs | ك ik | -ik: your (to a woman) | cf04 | apc.cf04.my-your |
| PRON | poss-2ms | ك ak | -ak: your (to a man) | cf04 | apc.cf04.my-your |
| PRON | poss-2pl | كن kon | -kon: your (to several people) | cf04 | apc.cf04.our-their |
| PRON | poss-3fs | ها a | -a: her | cf04 | apc.cf04.his-her |
| PRON | poss-3ms | ه o | -o: his | cf04 | apc.cf04.his-her |
| PRON | poss-3pl | هن on | -on: their (ending on a noun) | cf04 | apc.cf04.our-their |
| PRON | la-1sg | لي li | -li: to me; for me (on a verb) | cf09 | apc.cf09.to-me |
| PRON | la-2ms | لك lak | -lak: to you; for you (on a verb, to a man) | cf09 | apc.cf09.to-me |
| PRON | la-3fs | لها la | -la: to her; for her (on a verb) | cf09 | apc.cf09.to-me |
| PRON | la-3ms | له lo | -lo: to him; for him (on a verb) | cf09 | apc.cf09.to-me |
| PRON | la-3pl | لهن lon | -lon: to them; for them (on a verb) | cf09 | apc.cf09.to-me |
| PRON | obj-1pl | نا na | -na: us (on a verb) | cf09 | apc.cf09.me-you |
| PRON | obj-1sg | ني ni | -ni: me (on a verb) | cf09 | apc.cf09.me-you |
| PRON | obj-2fs | ك ik | -ik: you (on a verb, to a woman) | cf09 | apc.cf09.me-you |
| PRON | obj-2ms | ك ak | -ak: you (on a verb, to a man) | cf09 | apc.cf09.me-you |
| PRON | obj-2pl | كن kon | -kon: you (on a verb, to several people) | cf09 | apc.cf09.me-you |
| PRON | obj-3fs | ها a | -a: her; it (on a verb) | cf09 | apc.cf09.it |
| PRON | obj-3ms | ه o | -o: him; it (on a verb) | cf09 | apc.cf09.it |
| PRON | obj-3pl | هن on | -on: them (on a verb) | cf09 | apc.cf09.it |
| PRON | yalli | يلي yalli | who; which; that (relative) | cf10 | apc.cf10.who-which |
| PRON | la-1pl | لنا lna | -lna: to us; for us (on a verb) | cf12 | apc.cf12.calling |
| PRON | la-2fs | لك lik | -lik: to you; for you (on a verb, to a woman) | cf12 | apc.cf12.calling |
| PRON | la-2pl | لكن lkon | -lkon: to you; for you (on a verb, to several people) | cf12 | apc.cf12.calling |
| DET | el | ال el | the | cf02 | apc.cf02.the |
| DET | hal | هال hal | this (joined to a noun) | cf02 | apc.cf02.the |
| DET | ayya | أيّا ayya | which | cf03 | apc.cf03.how-much |
| DET | kam | كم kam | how many; a few | cf03 | apc.cf03.how-much |
| DET | ba3d.some | بعض ba3d | some (of) | cf12 | apc.cf12.all-some |
| DET | kell | كلّ kell | every; all | cf12 | apc.cf12.all-some |
| DET | nafs | نفس nafs | same | cf12 | apc.cf12.all-some |
| DET | wala | ولا wala | not a single; no (with ma) | cf12 | apc.cf12.all-some |
| ADP | ma3 | مع ma3 | with | cf04 | apc.cf04.plural |
| ADP | 2eddem | قدّام 2eddem | in front of | cf05 | apc.cf05.next-to |
| ADP | 3a | ع 3a | to; on | cf05 | apc.cf05.in-on |
| ADP | 3end | عند 3end | at; have (with an ending: 3endi, I have) | cf05 | apc.cf05.have |
| ADP | 7add | حدّ 7add | next to | cf05 | apc.cf05.next-to |
| ADP | b | ب b | in; at | cf05 | apc.cf05.in-on |
| ADP | bala | بلا bala | without | cf05 | apc.cf05.have |
| ADP | bein | بين bein | between | cf05 | apc.cf05.next-to |
| ADP | bidoun | بدون bedun | without | cf05 | apc.cf05.have |
| ADP | janb | جنب janb | next to; beside | cf05 | apc.cf05.next-to |
| ADP | la | ل la | for; to | cf05 | apc.cf05.with-from-for |
| ADP | men | من men | from; of | cf05 | apc.cf05.with-from-for |
| ADP | metl | متل metl | like | cf05 | apc.cf05.with-from-for |
| ADP | wara | ورا wara | behind | cf05 | apc.cf05.next-to |
| ADP | 3an | عن 3an | about; away from | cf06 | apc.cf06.right-now |
| ADP | 2abel | قبل 2abel | before | cf10 | apc.cf10.when |
| ADP | ba3d | بعد ba3d | after | cf10 | apc.cf10.when |
| ADP | ghayr | غير ghayr | other than; except | cf10 | apc.cf10.except |
| ADP | illa | إلّا ella | except; but; (after a negative) only | cf10 | apc.cf10.except |
| ADP | men.than | من men | than | cf12 | apc.cf12.very-more |
| CCONJ | aw | أو aw | or | cf01 | apc.cf01.and-or-but |
| CCONJ | bas | بسّ bas | only; just; but | cf01 | apc.cf01.and-or-but |
| CCONJ | w | و w | and | cf01 | apc.cf01.and-or-but |
| SCONJ | ta | تا ta | let's; so that (before a verb without b-) | cf07 | apc.cf07.command |
| SCONJ | 2abelma | قبلما 2abelma | before (… does something) | cf10 | apc.cf10.when |
| SCONJ | ba3dma | بعدما ba3dma | after (… did something) | cf10 | apc.cf10.when |
| SCONJ | enno | إنّه enno | that (after know, say, think) | cf10 | apc.cf10.because-that |
| SCONJ | iza | إذا iza | if | cf10 | apc.cf10.if |
| SCONJ | la2anno | لأنّه la2anno | because | cf10 | apc.cf10.because-that |
| SCONJ | lamma | لمّا lamma | when (not a question) | cf10 | apc.cf10.when |
| SCONJ | law | لو law | if (unreal or doubtful) | cf10 | apc.cf10.if |
| PART | mish | مش mish | not (before a word that is not a verb) | cf01 | apc.cf01.not |
| PART | ma | ما ma | not (before a verb or 3endi) | cf03 | apc.cf03.there-is |
| PART | ya | يا ya | (before a name or title: calling someone) | cf12 | apc.cf12.calling |
| PART | ma-3ad | ما عاد ma 3ad | no longer; not … any more | cf13 | apc.cf13.still |
| NUM | 3ashra | عشرة 3ashra | ten | cf11 | apc.cf11.one-to-ten |
| NUM | 3eshrin | عشرين 3eshrin | twenty | cf11 | apc.cf11.eleven-up |
| NUM | 7da3sh | حدعشر 7da3sh | eleven | cf11 | apc.cf11.eleven-up |
| NUM | alf | ألف alf | a thousand | cf11 | apc.cf11.tens |
| NUM | arb3a | أربعة arb3a | four | cf11 | apc.cf11.one-to-ten |
| NUM | arb3in | أربعين arb3in | forty | cf11 | apc.cf11.tens |
| NUM | arba3ta3sh | أربعتعشر arba3ta3sh | fourteen | cf11 | apc.cf11.eleven-up |
| NUM | khamse | خمسة khamse | five | cf11 | apc.cf11.one-to-ten |
| NUM | khamsin | خمسين khamsin | fifty | cf11 | apc.cf11.tens |
| NUM | khamsta3sh | خمستعشر khamsta3sh | fifteen | cf11 | apc.cf11.eleven-up |
| NUM | miyye | مية mit | a hundred | cf11 | apc.cf11.tens |
| NUM | sab3a | سبعة sab3a | seven | cf11 | apc.cf11.one-to-ten |
| NUM | sab3in | سبعين sab3in | seventy | cf11 | apc.cf11.tens |
| NUM | saba3ta3sh | سبعتعشر saba3ta3sh | seventeen | cf11 | apc.cf11.eleven-up |
| NUM | sefr | صفر sefr | zero | cf11 | apc.cf11.one-to-ten |
| NUM | setta3sh | ستّعشر setta3sh | sixteen | cf11 | apc.cf11.eleven-up |
| NUM | sette | ستّة sette | six | cf11 | apc.cf11.one-to-ten |
| NUM | sittin | ستّين sittin | sixty | cf11 | apc.cf11.tens |
| NUM | tes3a | تسعة tes3a | nine | cf11 | apc.cf11.one-to-ten |
| NUM | tes3in | تسعين tes3in | ninety | cf11 | apc.cf11.tens |
| NUM | tleta3sh | تلاتعشر tleta3sh | thirteen | cf11 | apc.cf11.eleven-up |
| NUM | tlete | تلاتة tlete | three | cf11 | apc.cf11.one-to-ten |
| NUM | tleten | تلاتين tleten | thirty | cf11 | apc.cf11.tens |
| NUM | tmene | تمانة tmene | eight | cf11 | apc.cf11.one-to-ten |
| NUM | tmenin | تمانين tmenin | eighty | cf11 | apc.cf11.tens |
| NUM | tmenta3sh | تمانتعشر tmenta3sh | eighteen | cf11 | apc.cf11.eleven-up |
| NUM | tna3sh | تنعشر tna3sh | twelve | cf11 | apc.cf11.eleven-up |
| NUM | tnen | تنين tnen | two | cf11 | apc.cf11.one-to-ten |
| NUM | tsa3ta3sh | تسعتعشر tsa3ta3sh | nineteen | cf11 | apc.cf11.eleven-up |
| NUM | wa7ad | واحد wa7ad | one | cf11 | apc.cf11.one-to-ten |
| AUX | 3am | عم 3am | -ing: right now (before a verb) | cf06 | apc.cf06.right-now |
| AUX | ra7.fut | رح ra7 | will; going to (before a verb) | cf07 | apc.cf07.will |
| AUX | kan | كان ken | was; were (the verb 'be' in the past) | cf08 | apc.cf08.was |
| VERB | fi | في fi | there is; there are | cf03 | apc.cf03.there-is |
| VERB | badd | بدّ badd | want (with an ending: baddo, badda, badna) | cf07 | apc.cf07.want |
| VERB | fi.can | في fi | can (with an ending: fiyyi, fik…) | cf07 | apc.cf07.can |
| VERB | lezem | لازم lezem | must; have to; should | cf07 | apc.cf07.must |
| VERB | dall | ضلّ dall | stay; keep on (doing) | cf13 | apc.cf13.stay |
| VERB | sar | صار sar | become; (with -li) it's been | cf13 | apc.cf13.become |
| ADV | hon | هون hon | here | cf02 | apc.cf02.the |
| ADV | honik | هونيك honik | there; over there | cf02 | apc.cf02.the |
| ADV | 2addesh | قدّيش 2addesh | how much; how many | cf03 | apc.cf03.how-much |
| ADV | emta | إمتى emta | when | cf03 | apc.cf03.why-when |
| ADV | kif | كيف kif | how | cf03 | apc.cf03.where-how |
| ADV | lesh | ليش lesh | why | cf03 | apc.cf03.why-when |
| ADV | wen | وين wen | where | cf03 | apc.cf03.where-how |
| ADV | barra | برّى barra | outside; out | cf05 | apc.cf05.inside-outside |
| ADV | fo2 | فوق fo2 | upstairs; up; above | cf05 | apc.cf05.in-on |
| ADV | jouwwa | جوّى juwwa | inside; in | cf05 | apc.cf05.inside-outside |
| ADV | ta7t | تحت ta7t | downstairs; down; under | cf05 | apc.cf05.in-on |
| ADV | sawa | سوا sawa | together | cf06 | apc.cf06.we-they |
| ADV | abadan | أبدا abadan | (not) at all; never | cf12 | apc.cf12.now-always |
| ADV | aktar | أكتر aktar | more; most; better | cf12 | apc.cf12.very-more |
| ADV | ba3dein | بعدين ba3dein | then; later; afterwards | cf12 | apc.cf12.now-always |
| ADV | dayman | دايما dayman | always | cf12 | apc.cf12.now-always |
| ADV | hala2 | هلّق hala2 | now | cf12 | apc.cf12.now-always |
| ADV | hek | هيك hek | like that; like this; so | cf12 | apc.cf12.like-this |
| ADV | kamen | كمان kamen | more; another; also | cf12 | apc.cf12.very-more |
| ADV | ktir | كتير ktir | very; a lot; too | cf12 | apc.cf12.very-more |
| ADV | la7al | لحال la7al | alone; by oneself (with an ending: la7ali, la7alo…) | cf12 | apc.cf12.like-this |
| ADV | mumken | ممكن mumken | maybe; possible | cf12 | apc.cf12.now-always |
| ADV | shway | شوي shway | a little; a bit | cf12 | apc.cf12.very-more |
| ADV | ba3d.still | بعد ba3d | still (with an ending: ba3dni, ba3dak…) | cf13 | apc.cf13.still |
| ADJ | 3asher | عاشر 3asher | tenth | cf11 | apc.cf11.sixth-tenth |
| ADJ | awwal | أوّل awwal | first | cf11 | apc.cf11.first-second |
| ADJ | khames | خامس khames | fifth | cf11 | apc.cf11.first-second |
| ADJ | rabe3 | رابع rabe3 | fourth | cf11 | apc.cf11.first-second |
| ADJ | sebe3 | سابع sebe3 | seventh | cf11 | apc.cf11.sixth-tenth |
| ADJ | sedes | سادس sedes | sixth | cf11 | apc.cf11.sixth-tenth |
| ADJ | telet | تالت telet | third | cf11 | apc.cf11.first-second |
| ADJ | temen | تامن temen | eighth | cf11 | apc.cf11.sixth-tenth |
| ADJ | tene | تاني tene | second; other | cf11 | apc.cf11.first-second |
| ADJ | tese3 | تاسع tese3 | ninth | cf11 | apc.cf11.sixth-tenth |
| bound | fs | (unwritten) | -e, -a: one woman, one feminine thing (on an adjective, a participle, a noun) | cf01 | apc.cf01.i-you |
| bound | ms | (unwritten) | one man, one masculine thing: no ending, a zero | cf01 | apc.cf01.i-you |
| bound | pl | (unwritten) | -in: several (on an adjective or a participle) | cf01 | apc.cf01.we-they |
| bound | pl.noun | (unwritten) | several (a noun): its plural is its own form (wlad) or a stored one, a zero | cf02 | apc.cf02.these-those |
| bound | sg | (unwritten) | one (a noun): no ending, a zero | cf02 | apc.cf02.this |
| bound | fs.verb | (unwritten) | -i: you, a woman (present, command) | cf06 | apc.cf06.i-you |
| bound | impf-1pl | (unwritten) | n-: we (present) | cf06 | apc.cf06.we-they |
| bound | impf-1sg | (unwritten) | a-: I (present); nothing after b- (bishrab) | cf06 | apc.cf06.i-you |
| bound | impf-2 | (unwritten) | t-: you (present) | cf06 | apc.cf06.i-you |
| bound | impf-3 | (unwritten) | y-: he, they (present) | cf06 | apc.cf06.he-she |
| bound | impf-3fs | (unwritten) | t-: she (present) | cf06 | apc.cf06.he-she |
| bound | ind | (unwritten) | b-: the present indicative (bishrab, byishrab) | cf06 | apc.cf06.i-you |
| bound | ms.verb | (unwritten) | one man (present, command): no ending, a zero | cf06 | apc.cf06.i-you |
| bound | perf-3ms | (unwritten) | he (past): the stem alone, a zero | cf06 | apc.cf06.i-you |
| bound | pl.verb | (unwritten) | -o: you, they, several (present, command) | cf06 | apc.cf06.we-they |
| bound | sub | (unwritten) | the subjunctive: no b- (bado yeshrab), a zero | cf06 | apc.cf06.right-now |
| bound | imp | (unwritten) | the command: the present stem, no prefix (Kline p. 161-166), a zero | cf07 | apc.cf07.command |
| bound | perf-1pl | (unwritten) | -na: we (past) | cf08 | apc.cf08.we-they |
| bound | perf-1sg | (unwritten) | -t: I (past) | cf08 | apc.cf08.i-you |
| bound | perf-2fs | (unwritten) | -te: you, a woman (past) | cf08 | apc.cf08.i-you |
| bound | perf-2ms | (unwritten) | -t: you, a man (past) | cf08 | apc.cf08.i-you |
| bound | perf-2pl | (unwritten) | -to: you, several (past) | cf08 | apc.cf08.we-they |
| bound | perf-3fs | (unwritten) | -et: she (past) | cf08 | apc.cf08.he-she |
| bound | perf-3pl | (unwritten) | -o: they (past) | cf08 | apc.cf08.we-they |
| bound | dual | ين en | -en: two (on a noun) | cf11 | apc.cf11.one-to-ten |
| bound | pass | (unwritten) | the passive participle (Kline p. 139-142), a zero: maktoub, msakkar | cf13 | apc.cf13.written |
| bound | ptcp | (unwritten) | the participle (Kline p. 122-124, 130), a zero: keteb, raye7 | cf13 | apc.cf13.walking |
| INTJ | eh | إيه eh | yes | cf02 | apc.cf02.this |
| INTJ | la2 | لأ la2 | no | cf02 | apc.cf02.this |

188 closed lexemes.
