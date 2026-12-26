# Chaghatay (chg): the closed classes, and the closed-first track that teaches them

- Status: drafted 2026-11-30 for [ADR 0162](../adr/0162-tracks.md) (tracks); every line REVIEW.
- Source: Schluessel (2018), *An Introduction to Chaghatay* (CC BY-NC-ND), cited by book page (PDF page − 35). Facts
  only (letters, suffixes, spellings, glosses); no example sentence of his. Every Arabic spelling taken from his
  glossary was read on a page image.

## What counts as closed

`packages/katantra/languages/chg/language.yaml`'s `closed` (read by the compiler's `Language.is_closed`):

- every lexeme of the parts of speech ADP, AUX, CCONJ, DET, NUM, PART, PRON and SCONJ;
- every bound lexeme (the cases, the plural, the possessives, the tense, mood and person suffixes, the converbs and
  participles, the passive) but the derivational suffixes (-či, -čilik, -la, -liq, -ī), the ordinal -inči, the
  collective -äw and the similative -daq: a derived word is a lexeme of its own (the owner, 2026-11-28), and the ordinals are lexemes;
- the words counted with them as fa's and apc's are: bar and yoq, bol-, the light verbs et- and qil-, istä- and tilä-
  (want, ask for), de- (say), lāzim; the pronominal adverbs and the words of degree (qayda, qäni, qačan, nečük,
  andaq, daǧi, häm, yänä, čand, besyār, tola, köp); the ordinals ikkinči, törtünči, bäšinči; ay, āri, yaq.

## The track

`courses/chg/course.yaml` `tracks: [closed-first]`: eleven units of its own (`courses/chg/units/cf01.yaml` …
`cf11.yaml`), 52 lessons and 278 sentences, no stories. First written by a generator never kept in the reference
library: the units are the source (#121, 2026-12-15), edited directly. Its generator (`gen.py` and one spec per unit)
asked @nabu/core for every token's lexical form, its Arabic (each suffix's letters cut from the word as it spells) and
its Schluessel reading, the main track's reading where it writes the same word (kel- for the rules' käl-).

| Unit | What it teaches | Schluessel |
|---|---|---|
| cf01 | the personal pronouns; the copula's person endings (-män … -durlar) and emäs; wä; -mu | 1.3, 4.2-4.3 (p. 1-2, 20-23) |
| cf02 | bu, šu, šul, ušbu, ul, bir; bar, yoq; munda, anda; nemä, ne, kim; qayda, qäni; āri, yaq; ay | 2.2-2.6, 4.4 (p. 6-9, 24, 41) |
| cf03 | the plural and its harmony; the locative and "X-da Y bar" (have); the possessives; the genitive; öz | 3.2-3.4, 6.1-6.2 (p. 12-17, 34-39) |
| cf04 | the present-future and its persons; -ma-; -mu with each person; ammā, häm; qačan, nečük | 5.2-5.7 (p. 27-31) |
| cf05 | the accusative, dative and ablative with a verb; the pronouns' case forms | 3.3, 9.5, 10.13 (p. 13-17, 69, 85-86) |
| cf06 | bilä, učun (nemä učun), -din keyin, -din soŋra; -čä; -daki | 7.7, 11.10, 12.17, 12.22, 14.8 |
| cf07 | the past -di and its persons; -ma-; erdi, emäs erdi, bar erdi; de- closing a quote; ke and kim (that) | 6.3-6.4, 7.4-7.5 (p. 35-38, 46-48) |
| cf08 | the commands (-∅, -iŋ, -sun, -ali, -ayin), -ǧay; -a al- (can); istä-, tilä-; bol-; lāzim; qil-, et- | 6.6, 10.9-10.12, 15.4 |
| cf09 | -p, -may, -ǧač, -ǧali; the conditional -sa and ägär; čūnke, ägärčä, wali, lekin, taqi | 8.2, 9.6-9.8, 10.6, 12.11, 13.4 |
| cf10 | the participle -ǧan before a noun; the aorist and -mas; -miš, -ptur, ikän, turur; the passive -il-; -ur as a participle | 8.4-8.5, 10.7, 11.3-11.8, 12.14 |
| cf11 | the numbers bir to miŋ; the ordinals; här, hämmä, barčä, tamām, heč, näččä, čand, biräw; köp, tola, besyār, munčä (bu + -čä), andaq; -raq … -din; daǧi, yänä; qaysi, qandaǧ, qančä; tārīḫ-i (the ezafe); balke (rather) | ch. 12, appendix A (p. 108-123, 175-176); balke: Eckmann (1966) §§137, 166 |

Then the vocabulary phase (`phase: vocabulary` from `cv01.yaml`): eight units of its own, 24 lessons and 124 new
sentences over the course's vocabulary, each with one of the course's passages for its story, as Schluessel types
it and the main track has it (chg's stories are public-domain passages, never drafted): Babur on Ferghana and Osh,
its seven towns, Andijan's pears, the king at twelve and the pheasants; the Tadhkira's "do you have a king?"; Babur
on the Kafirs; Navāʾī's Seven Sleepers. A passage's `complete` steps are read as plain lines: their distractors are
the main track's.

The open words the closed phase needs (the compiler's `track.open-lexeme` list): the hosts chosen for their shapes
(ini, siŋil, alma, pičaq, köz: back and front, a final vowel and a voiceless consonant; ač-, kät-, kül-, yu-: a back,
a front, a rounded and a vowel-final verb; qisqa), and the main track's yaḫši, qara, öy, kün, Türk, tārīḫ and the
verbs bar-, bär-, käl-, al-, kör-, bil-, ye-.

## Changes to the lexicon it needed

- 31 new lexemes from Schluessel's glossary, each with a form in the notation (packages/katantra/languages/chg/notes/rules.md) that spells his
  Arabic and his reading: učun, ägär, lekin, čūnke, āri, yaq, qačan, qaysi, qäni, qandaǧ, qančä, nečük, ušbu, hämmä,
  barčä, biräw, säksän, munčä, lāzim, tilä-; the hosts above.
- ul takes an- before the locative and the ablative (anda, andin; S 10.13, p. 85-86).

## Not taught yet

- **The rules do not give yet** (rule debt): ul's dative aŋa (the dative's ŋa reads only män's and sän's stems);
  män's accusative meni (the rules give männi); a participle with a possessive and a case (kälgänidä, when he came).
- **The -maq infinitive** and ḫwāhla- (want); the voluntative -ay; the plural command -ŋlar; -ǧunčä (until) and
  -ǧičä; ič (inside) and the other relational nouns (tašqari, sāri, -ǧa qadar, burun, ilgäri); -siz, -dek; the
  auxiliaries tur-, qal-, kät- after a converb; mundaǧ, šundaq; ämdi, bügün, tünägün; altmiš, tümän; yā (or).
- **Derivation** (the passive's other uses, the causatives, the reciprocal, -š, -liq, -či, bē-, bā-): derived words
  are lexemes of their own, met as vocabulary.

## Every closed lexeme

| Class | Lexeme | Written | Gloss | Unit | Lesson |
|---|---|---|---|---|---|
| PRON | biz | بیز biz | we | cf01 | chg.cf01.we-they |
| PRON | man | من män | I | cf01 | chg.cf01.i-you |
| PRON | san | سن sän | you (to one person you know well) | cf01 | chg.cf01.i-you |
| PRON | siz | سیز siz | you (polite, to one person or several) | cf01 | chg.cf01.i-you |
| PRON | sizlar | سیزلار sizlär | you (to several people) | cf01 | chg.cf01.we-they |
| PRON | ul | اول ul | that; he, she, it | cf01 | chg.cf01.he-she |
| PRON | ular | اولار ular | they | cf01 | chg.cf01.we-they |
| PRON | kim | کیم kim | who? | cf02 | chg.cf02.what-who |
| PRON | ne | نه ne | what?, which? | cf02 | chg.cf02.what-who |
| PRON | nema | نمه nemä | what? | cf02 | chg.cf02.what-who |
| PRON | shu | شو šu | this, that (just mentioned) | cf02 | chg.cf02.this-that |
| PRON | oz | اوز öz | self; own | cf03 | chg.cf03.his-our |
| PRON | biraw | براو biräw | someone; one (bir + -äw) | cf11 | chg.cf11.all-every |
| DET | bu | بو bu | this | cf02 | chg.cf02.this-that |
| DET | shul | شول šul | that (very) | cf02 | chg.cf02.this-that |
| DET | ushbu | اوشبو ušbu | this (here) | cf02 | chg.cf02.this-that |
| DET | har | هر här | every, each | cf10 | chg.cf10.does |
| DET | barcha | بارچه barčä | all | cf11 | chg.cf11.all-every |
| DET | hamma | همه hämmä | all | cf11 | chg.cf11.all-every |
| DET | hech | هیچ heč | no, not any; ever | cf11 | chg.cf11.all-every |
| DET | nachcha | نچه näččä | some, several; how many? (ne + -čä) | cf11 | chg.cf11.all-every |
| DET | qancha | قانچه qančä | how much?, how many? | cf11 | chg.cf11.second |
| DET | qandagh | قانداغ qandaǧ | what kind of?; how? | cf11 | chg.cf11.how-many |
| DET | qaysi | قایسی qaysi | which? | cf11 | chg.cf11.second |
| DET | shubu | شبو šubu | this (very) | cf11 | chg.cf11.how-many |
| DET | tamam | تمام tamām | all, whole; complete | cf11 | chg.cf11.how-many |
| ADP | bila | بیله bilä | with; by means of | cf03 | chg.cf03.of |
| ADP | keyin | کیین keyin | after, later | cf06 | chg.cf06.after |
| ADP | songra | سونکره soŋra | after, later (with -din) | cf06 | chg.cf06.after |
| ADP | ucun | اوچون učun | for, because of, on behalf of | cf06 | chg.cf06.for |
| CCONJ | wa | و wä | and (between words) | cf01 | chg.cf01.and-is-it |
| CCONJ | amma | اما ammā | but, however | cf04 | chg.cf04.but-also |
| CCONJ | lekin | لیکن lekin | but | cf09 | chg.cf09.because |
| CCONJ | taqi | تقی taqi | and; also; again | cf09 | chg.cf09.because |
| CCONJ | wali | ولی walī | but, yet | cf09 | chg.cf09.because |
| CCONJ | balke | بلکه balke | rather, nay; but, on the contrary (Eckmann 1966 §§137, 166; Schluessel's glossary: an adverb, perhaps, even) | cf11 | chg.cf11.how-many |
| SCONJ | ke | (unwritten) | -ke, -ki: that (after a verb of saying: eyttike "said (that)") | cf07 | chg.cf07.said |
| SCONJ | kim.that | کیم kim | that (introducing what is said or told) | cf07 | chg.cf07.said |
| SCONJ | agar | اگر ägär | if | cf09 | chg.cf09.if |
| SCONJ | agarcha | اگرچه ägärčä | although | cf09 | chg.cf09.because |
| SCONJ | chunke | چونکه čūnke | because | cf09 | chg.cf09.because |
| PART | q | (unwritten) | -mu: a yes-or-no question | cf01 | chg.cf01.and-is-it |
| PART | ezafe | (unwritten) | ezafe: the -i that links a noun to what describes or owns it | cf11 | chg.cf11.how-many |
| NUM | bir | بیر bir | one; a, an | cf02 | chg.cf02.this-that |
| NUM | allik | الیک ällik | fifty | cf11 | chg.cf11.tens |
| NUM | alta | الته altä | six | cf11 | chg.cf11.one-to-ten |
| NUM | bash | بش bäš | five | cf11 | chg.cf11.one-to-ten |
| NUM | ikkawlan | ایکاولان ikkäwlän | the two of them, both together (ikkäw + bilän) | cf11 | chg.cf11.how-many |
| NUM | ikkaw | (only in ikkäwlän) | the two together (ikki + -äw) | cf11 | taught through ikkawlan |
| NUM | ikki | ایکی ikki | two | cf11 | chg.cf11.one-to-ten |
| NUM | ming | مینک miŋ | thousand | cf11 | chg.cf11.tens |
| NUM | on | اون on | ten | cf11 | chg.cf11.one-to-ten |
| NUM | ottuz | اوتوز ottuz | thirty | cf11 | chg.cf11.tens |
| NUM | qirq | قیرق qirq | forty | cf11 | chg.cf11.tens |
| NUM | sakkiz | سکز säkkiz | eight | cf11 | chg.cf11.one-to-ten |
| NUM | saksan | سکسان säksän | eighty | cf11 | chg.cf11.tens |
| NUM | toqquz | توقوز toqquz | nine | cf11 | chg.cf11.one-to-ten |
| NUM | toqsan | توقسان toqsan | ninety | cf11 | chg.cf11.tens |
| NUM | tort | تورت tört | four | cf11 | chg.cf11.one-to-ten |
| NUM | uch | اوچ üč | three | cf11 | chg.cf11.one-to-ten |
| NUM | yatmish | یتمش yätmiš | seventy | cf11 | chg.cf11.tens |
| NUM | yatti | یتی yätti | seven | cf11 | chg.cf11.one-to-ten |
| NUM | yigirma | ییکرمه yigirmä | twenty | cf11 | chg.cf11.tens |
| NUM | yuz | یوز yüz | hundred; face | cf11 | chg.cf11.tens |
| AUX | cop.1p | (unwritten) | -miz: we are (on the predicate: biz Türkmiz "we are Turks") | cf01 | chg.cf01.we-they |
| AUX | cop.1s | (unwritten) | -män: I am (on the predicate: män Türkmän "I am a Turk"; the pronoun may be left out) | cf01 | chg.cf01.i-you |
| AUX | cop.2 | (unwritten) | -siz: you are, politely, to one person or several (on the predicate) | cf01 | chg.cf01.i-you |
| AUX | cop.2s | (unwritten) | -sän: you are, to a friend, a child, God (on the predicate) | cf01 | chg.cf01.i-you |
| bound | cop.pl | (unwritten) | -lar, -lär: they are, you are (to several), after the copula: yaḫši·durlar, musulmānsizlar | cf01 | chg.cf01.we-they |
| AUX | dur | (unwritten) | -dur (-tur after a voiceless consonant): is, are, on the end of a sentence | cf01 | chg.cf01.he-she |
| AUX | emas | ایماس emäs | is not, are not | cf01 | chg.cf01.not |
| AUX | er | ایر- er- | to be (in the past: erdi "was") | cf07 | chg.cf07.was |
| AUX | ikan | ایکان ikän | it turns out; (they) were, it seems | cf10 | chg.cf10.they-say |
| AUX | turur | تورور turur | is, are (an older form of -dur) | cf10 | chg.cf10.they-say |
| VERB | de | دی- de- | to say; to call (a name) | cf07 | chg.cf07.said |
| VERB | bol | بول- bol- | to be, to become; to be found, grow | cf08 | chg.cf08.become |
| VERB | et | ات- et- | to make, do; to set up | cf08 | chg.cf08.become |
| VERB | ista | ایستا- istä- | to want; to look for, seek | cf08 | chg.cf08.want |
| VERB | qil | قیل- qil- | to do; to make | cf08 | chg.cf08.become |
| VERB | tila | تیلا- tilä- | to ask for, want | cf08 | chg.cf08.want |
| ADV | qani | قنی qäni | where? | cf02 | chg.cf02.where |
| ADV | qayda | قایده qayda | where? | cf02 | chg.cf02.where |
| ADV | ham | هم häm | also, too; and | cf04 | chg.cf04.but-also |
| ADV | nechuk | نیچوک nečük | how?; why? | cf04 | chg.cf04.but-also |
| ADV | qachan | قچان qačan | when? | cf04 | chg.cf04.do-you |
| ADV | andaq | انداق andaq | so, thus, like that (ul + -daq) | cf11 | chg.cf11.more |
| ADV | besyar | بسیار besyār | very (Persian) | cf11 | chg.cf11.more |
| ADV | chand | چند čand | how many; some (Persian) | cf11 | chg.cf11.how-many |
| ADV | daghi | داغی daǧi | also, too | cf11 | chg.cf11.more |
| ADV | yana | ینه yänä | again; another, one more | cf11 | chg.cf11.more |
| ADJ | bar | بار bar | there is, there are; exists | cf02 | chg.cf02.there-is |
| ADJ | yoq | یوق yoq | there is no, there are no; no | cf02 | chg.cf02.there-is |
| ADJ | lazim | لازم lāzim | necessary | cf08 | chg.cf08.want |
| ADJ | bashinchi | بیشینچی bäšinči | fifth | cf11 | chg.cf11.second |
| ADJ | ikkinchi | ایکینچی ikkinči | second | cf11 | chg.cf11.second |
| ADJ | kop | کوب köp | many, much | cf11 | chg.cf11.more |
| ADJ | tola | تولا tola | very; many, much | cf11 | chg.cf11.more |
| ADJ | tortunchi | تورتونچی törtünči | fourth | cf11 | chg.cf11.second |
| bound | nom | (unwritten) | the nominative: no ending (the subject; an object that is not definite) | cf01 | chg.cf01.i-you |
| bound | loc | (unwritten) | -da, -dä (-ta, -tä after a voiceless consonant): in, at, on | cf02 | chg.cf02.there-is |
| bound | gen | (unwritten) | -niŋ: of, 's | cf03 | chg.cf03.of |
| bound | pl | (unwritten) | -lar, -lär: the plural | cf03 | chg.cf03.plural |
| bound | poss1p | (unwritten) | -miz (after a vowel), -imiz, -umiz, -ümiz: our | cf03 | chg.cf03.his-our |
| bound | poss1s | (unwritten) | -m (after a vowel), -im, -um, -üm: my | cf03 | chg.cf03.my-your |
| bound | poss2 | (unwritten) | -ŋiz (after a vowel), -iŋiz, -uŋiz, -üŋiz: your, politely or to several | cf03 | chg.cf03.my-your |
| bound | poss.pl | (unwritten) | -lar: your, of several people (after -iŋiz): pādišāhiŋizlar | cf03 | chg.cf03.his-our |
| bound | poss2s | (unwritten) | -ŋ (after a vowel), -iŋ, -uŋ, -üŋ: your, to a friend | cf03 | chg.cf03.my-your |
| bound | poss3 | یی | -i (after a consonant), -si (after a vowel): his, her, its, their | cf03 | chg.cf03.his-our |
| bound | imp.sg | (unwritten) | the imperative to one person you know well: the stem alone (käl! "come!") | cf04 | chg.cf04.i-you |
| bound | neg | (unwritten) | -ma-, -mä-: not (inside the verb) | cf04 | chg.cf04.not |
| bound | p1p | (unwritten) | -miz: we (on the verb) | cf04 | chg.cf04.he-they |
| bound | p1s | (unwritten) | -män: I (on the verb) | cf04 | chg.cf04.i-you |
| bound | p2 | (unwritten) | -siz: you, politely, to one person or several (on the verb) | cf04 | chg.cf04.i-you |
| bound | p2s | (unwritten) | -sän: you, to a friend, a child, God (on the verb) | cf04 | chg.cf04.i-you |
| bound | p3.dur | (unwritten) | -dur: he, she, it (in the present-future: baradur "goes"; -tur after -ip: saliptur "he built") | cf04 | chg.cf04.he-they |
| bound | p3pl | (unwritten) | -lar, -lär: they; after -siz, you (to several): bardilar, baradurlar, barasizlar | cf04 | chg.cf04.he-they |
| bound | pres | (unwritten) | -a, -ä (-y after a vowel): the present-future: does, is doing, will do | cf04 | chg.cf04.i-you |
| bound | abl | (unwritten) | -din (-dan, -tin): from; than | cf05 | chg.cf05.from |
| bound | acc | (unwritten) | -ni: the object, when it is definite | cf05 | chg.cf05.the-object |
| bound | dat | نکا | -ǧa, -gä (-qa, -kä): to, for | cf05 | chg.cf05.to |
| bound | ca | (unwritten) | -čä: in the manner of; to the extent of (munčä, bu + -čä); in a language | cf06 | chg.cf06.in-the-manner |
| bound | daki | (unwritten) | -daki, -däki: that is in, of (a place) | cf06 | chg.cf06.in-the-manner |
| bound | p3 | (unwritten) | he, she, it, they: no ending (the third person of a finite verb: bardi "went") | cf07 | chg.cf07.he-they |
| bound | past | (unwritten) | -di, -du, -dü (-ti, -tu after a voiceless consonant): the past; alone, he, she, it did, or they did | cf07 | chg.cf07.i-left |
| bound | pp1p | (unwritten) | -q, -k: we (after the past -di and the conditional -sa) | cf07 | chg.cf07.he-they |
| bound | pp1s | (unwritten) | -m: I (after the past -di and the conditional -sa) | cf07 | chg.cf07.i-left |
| bound | pp2 | (unwritten) | -ŋiz: you, politely or to several (after the past -di and the conditional -sa) | cf07 | chg.cf07.i-left |
| bound | pp2s | (unwritten) | -ŋ: you, to one person you know well (after the past -di and the conditional -sa) | cf07 | chg.cf07.i-left |
| bound | cv-a | (unwritten) | -a, -ä (-y after a vowel): doing; with al-: can | cf08 | chg.cf08.can |
| bound | gay | (unwritten) | -ǧay, -gäy (-qay, -käy): shall, will; let (with person endings: -ǧaymiz "we shall") | cf08 | chg.cf08.let |
| bound | imp | (unwritten) | the imperative: -iŋ, -uŋ, -üŋ, -ŋ (politely, or to several); -ǧil, -gil (to one) | cf08 | chg.cf08.go |
| bound | juss | (unwritten) | -sun, -sün: let him, her, them; may … | cf08 | chg.cf08.let |
| bound | let | (unwritten) | -ali, -äli (-li after a vowel): let us …! | cf08 | chg.cf08.let |
| bound | vol-1s | (unwritten) | -ayin, -äyin: let me, I shall | cf08 | chg.cf08.let |
| bound | cond | (unwritten) | -sa, -sä: if, when | cf09 | chg.cf09.if |
| bound | cv-may | (unwritten) | -may, -mäy: without doing, not doing (and) | cf09 | chg.cf09.and-then |
| bound | cv-p | (unwritten) | -p, -ip, -up, -üp: and (then); having done | cf09 | chg.cf09.and-then |
| bound | gac | (unwritten) | -ǧač, -gäč (-qač, -käč): as soon as, when | cf09 | chg.cf09.as-soon-as |
| bound | gali | (unwritten) | -ǧali, -gäli (-qali, -käli): in order to; since | cf09 | chg.cf09.as-soon-as |
| bound | aor | (unwritten) | -ur, -ar (-r after a vowel; -s after the negative -ma-): does, will do; is, as a rule | cf10 | chg.cf10.does |
| bound | aor.ptcp | (unwritten) | -ur, -ar (-r after a vowel): who does, which does; with -da: while doing | cf10 | chg.cf10.was-washed |
| bound | mis | (unwritten) | -miš: did, it is said; (with er-) ermiš "was, they say" | cf10 | chg.cf10.they-say |
| bound | narr | یب | -ip (-up, -üp; -p after a vowel): did, it is told; is (found); with -tur (`p3.dur`) for he, she, it | cf10 | chg.cf10.they-say |
| bound | pass | (unwritten) | -il-, -l-, -n-: the passive | cf10 | chg.cf10.was-washed |
| bound | pcp | (unwritten) | -ǧan, -gän (-qan, -kän): who did, which was; (with -da) when | cf10 | chg.cf10.who-came |
| bound | cmp | (unwritten) | -raq, -räk: more ..., -er | cf11 | chg.cf11.more |
| INTJ | ari | آری āri | yes | cf02 | chg.cf02.yes-no |
| INTJ | ay.voc | ای ay | O!, oh! (calling someone) | cf02 | chg.cf02.yes-no |
| INTJ | yaq | یاق yaq | no | cf02 | chg.cf02.yes-no |

152 closed lexemes.
