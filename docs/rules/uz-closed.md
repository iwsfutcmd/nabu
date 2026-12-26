# Uzbek (uz): the closed classes, and the closed-first track that teaches them

- Status: drafted 2026-11-30 for [ADR 0162](../adr/0162-tracks.md) (tracks); every line REVIEW.
- Sources: Hancock-Parmer and Sjoberg (1963), *Uzbek Structural Grammar*, cited by page; facts only (suffixes,
  forms, glosses), no example sentence of theirs. Every sentence is drafted by an LLM and awaits native review.

## What counts as closed

`packages/katantra/languages/uz/language.yaml`'s `closed` (read by the compiler's `Language.is_closed`):

- every lexeme of the parts of speech ADP, AUX, CCONJ, DET, NUM, PART, PRON and SCONJ;
- every bound lexeme (the cases, the plural, the possessives, the tense, mood and person suffixes, the converbs, the
  participle, the verbal noun, the comparative, the counting -ta);
- the words counted with them as fa's, apc's and chg's are: bor and yoʻq, kerak, mumkin, lozim; boʻlmoq; the light
  verbs and the auxiliaries after a converb (qilmoq, olmoq, bermoq, qolmoq, turmoq, boshlamoq) and demoq (say); the
  pronominal adverbs and words of degree (qani, qanday, qachon, nega, qancha, hozir, keyin, ham, juda, yana, eng,
  mana); ha; the ordinals birinchi to beshinchi and yarim.

## The track

`courses/uz/course.yaml` `tracks: [closed-first]`: eleven units of its own (`courses/uz/units/cf01.yaml` … `cf11.yaml`),
45 lessons and 233 sentences, no stories. First written by a generator never kept in the reference library: the units
are the source (#121, 2026-12-15), edited directly. Its generator (`gen.py` and one spec per unit) wrote both
orthographies (Latin and Cyrillic) from one line of lexemes and asked @nabu/core for every token's lexical form and cut
each suffix's letters from the word as each script spells it; a noun, name or pronoun with no case lexeme took the
nominative's zero.

| Unit | What it teaches | Pages |
|---|---|---|
| cf01 | the personal pronouns; the predicate's person endings (-man, -san, -miz, -siz), emas, -mi, ha and yoʻq, va | HP 16-21, 44-46; S 66, 88-90, 97 |
| cf02 | bu, shu, u, oʻsha; mana, ana; kim, nima; bor, yoʻq; the locative -da; qayer, qani; -chi, ham, qanday | HP 14, 30, 42, 60, 62; S 58, 61, 63, 91-92 |
| cf03 | the plural -lar; the possessives; the genitive -(n)ing; -im bor (I have); oʻz | HP 20, 23, 57, 62-68; S 83-88 |
| cf04 | the present-future -a/-y and its persons; -ma-; -mi on a verb; the accusative -ni; qachon, nega, hozir, keyin | HP 38-42, 58; S 84, 110-112 |
| cf05 | the dative, ablative and terminative; the pronouns' forms; bilan, uchun, kabi; -dan keyin, -dan oldin, -dan beri | HP 59-61, 74-75, 82; S 58-59, 84-85, 89-94 |
| cf06 | the past -di and its persons; its negative; edi, emas edi, bor edi; ekan; -yap (right now) | HP 49-51, 62; S 117-118, 121-122, 131 |
| cf07 | the commands (the stem, -(i)ng, -ma- before them); -sin, -(a)ylik; -moqchi (want to) | HP 47; S 109-110, 118-119 |
| cf08 | -a ol- (can); the verbal noun -(i)sh with kerak, mumkin, lozim; menga … kerak; boʻlmoq; qilmoq | HP 38, 78-81; S 120, 123-124 |
| cf09 | -(i)b and -ib ber-, -ib ol-, qol-; -a boshla-; deb; the conditional -sa and agar; ammo, yoki, chunki | S 113-117, 129-134, 155-158 |
| cf10 | the participle -gan before a noun; the comparative -roq with -dan; eng | HP 83-84; S 62, 72, 95, 99-101 |
| cf11 | the numbers bir to million; -ta; the ordinals; yarim; hamma, barcha, har, hech, necha, qancha; juda, yana, qaysi; tur-; the infinitive -moq | HP 27-28, 32, 69-70; S 57, 73 |

Then the vocabulary phase (`phase: vocabulary` from `cv01.yaml`): eight units, 24 lessons and 123 new sentences over
the main track's vocabulary, theme by theme as its units (the family, the house, tea and plov, the town, the day and
the week, the bazaar, yesterday, the weather and a journey), each with a short drafted story between Malika and Bobur
(uz's own stories are drafted too, so these are no different in kind).

The open words the closed phase needs (the compiler's `track.open-lexeme` list): the hosts chosen for their shapes
(eshik, qalam, quti: a consonant, a vowel and a q; ochmoq, kulmoq, ketmoq and the vowel stem oʻqimoq; band, xursand),
and the main track's kitob, kishi, bola, katta, kichik, yaxshi, soat, dushanba and kelmoq.

## Changes to the lexicon it needed

- 49 new lexemes, each with a form the rules spell in both scripts: the closed words the main track did not have
  (sen, ular, shu, oʻsha, ana, oʻz, agar, ammo, yoki, chunki, nega, kabi, oldin, beri, ekan, lozim, mumkin, eng, yarim,
  the ordinals, oltmish, sakson, toqson, million, boʻlmoq, qolmoq, boshlamoq, demoq), the affixes (the familiar
  possessive and past -ng, the predicate's -san, the third person plural -lar, the conditional -sa, the optatives -sin
  and -(a)ylik, the converbs -a and -(i)b, the participle -gan, the verbal noun -(i)sh), and the hosts.
- The past's persons and the third person's zero also merge onto the conditional (kelsam, kelsang, kelsa); the
  possessives onto oʻz (oʻzim); language.yaml declares the values they bring (Mood Cnd, Opt; VerbForm Conv, Part,
  Vnoun; NumType Ord, Frac; Aspect Imp; Reflex).
- A verb's citation cell is the infinitive, which a lexeme brings (-moq): a token of a verb and -moq alone is its lemma,
  and the compiler's `lexeme.inflected-form` passes it over (a token whose other lexemes bring exactly its base's
  citation cell).

## Not taught yet

- -gin (the softened command), -inglar (the plural command), -moqda (the literary present), the aorist -ar/-mas, -dagi,
  -niki, -siz, -li, -cha, the relational nouns (ichida, ostida, oldida, orqasida), -guncha, -gani, -mas, -ib turmoq as
  "keeps doing", the passive, the causative and the reciprocal (derived verbs are lexemes of their own, met as
  vocabulary).
- Two lemmas in the lexicon are possessed forms (singil's is singlim, doʻst's is doʻstim): a sentence that writes them
  in lower case would trip `lexeme.inflected-form`, so the track's sentences avoid them. The lemmas want the owner's look.

## Every closed lexeme

warning: The `UV_NATIVE_TLS` environment variable is deprecated and will be removed in a future release. Use `UV_SYSTEM_CERTS` instead.
| Class | Lexeme | Written | Gloss | Unit | Lesson |
|---|---|---|---|---|---|
| PRON | biz | biz биз | we | cf01 | uz.cf01.he-we-they |
| PRON | men | men мен | I | cf01 | uz.cf01.i-you |
| PRON | sen | sen сен | you (to one person, familiar) | cf01 | uz.cf01.i-you |
| PRON | siz | siz сиз | you (polite) | cf01 | uz.cf01.i-you |
| PRON | u | u у | he, she, it; that | cf01 | uz.cf01.he-we-they |
| PRON | ular | ular улар | they | cf01 | uz.cf01.he-we-they |
| PRON | ana | ana ана | there is, there (pointing far) | cf02 | uz.cf02.what-who |
| PRON | bu | bu бу | this | cf02 | uz.cf02.this-that |
| PRON | kim | kim ким | who | cf02 | uz.cf02.what-who |
| PRON | nima | nima нима | what | cf02 | uz.cf02.what-who |
| PRON | osha | oʻsha ўша | that (one known to both) | cf02 | uz.cf02.this-that |
| PRON | qayer | qayer қаер | where, what place | cf02 | uz.cf02.where |
| PRON | shu | shu шу | this, that (just mentioned) | cf02 | uz.cf02.this-that |
| PRON | oz | oʻz ўз | self; own | cf03 | uz.cf03.have |
| PRON | hamma | hammasi ҳаммаси | all; everybody | cf11 | uz.cf11.all |
| DET | barcha | barcha барча | all | cf11 | uz.cf11.all |
| DET | har | har ҳар | every, each | cf11 | uz.cf11.all |
| DET | hech | hech ҳеч | no, not any | cf11 | uz.cf11.all |
| DET | qaysi | qaysi қайси | which | cf11 | uz.cf11.more |
| ADP | beri | beri бери | since (after -dan) | cf05 | uz.cf05.after-before |
| ADP | bilan | bilan билан | with; by means of | cf05 | uz.cf05.with-for |
| ADP | kabi | kabi каби | like, as | cf05 | uz.cf05.with-for |
| ADP | oldin | oldin олдин | before (after -dan) | cf05 | uz.cf05.after-before |
| ADP | uchun | uchun учун | for | cf05 | uz.cf05.with-for |
| CCONJ | va | va ва | and | cf01 | uz.cf01.and |
| CCONJ | lekin | lekin лекин | but | cf07 | uz.cf07.want |
| CCONJ | ammo | ammo аммо | but | cf09 | uz.cf09.but-because |
| CCONJ | yoki | yoki ёки | or | cf09 | uz.cf09.but-because |
| SCONJ | agar | agar агар | if | cf09 | uz.cf09.if |
| SCONJ | chunki | chunki чунки | because | cf09 | uz.cf09.but-because |
| PART | q | mi ми | -mi: yes/no question | cf01 | uz.cf01.are-you |
| PART | chi | chi чи | -chi: and ...? what about ...? | cf02 | uz.cf02.and-you |
| NUM | besh | besh беш | five | cf11 | uz.cf11.one-to-ten |
| NUM | bir | bir бир | one; a, an | cf11 | uz.cf11.one-to-ten |
| NUM | ellik | ellik эллик | fifty | cf11 | uz.cf11.tens |
| NUM | ikki | ikki икки | two | cf11 | uz.cf11.one-to-ten |
| NUM | million | million миллион | million | cf11 | uz.cf11.tens |
| NUM | ming | ming минг | thousand | cf11 | uz.cf11.tens |
| NUM | necha | necha неча | how many; what number | cf11 | uz.cf11.all |
| NUM | olti | olti олти | six | cf11 | uz.cf11.one-to-ten |
| NUM | oltmish | oltmish олтмиш | sixty | cf11 | uz.cf11.tens |
| NUM | on | oʻn ўн | ten | cf11 | uz.cf11.one-to-ten |
| NUM | ottiz | oʻttiz ўттиз | thirty | cf11 | uz.cf11.tens |
| NUM | qirq | qirq қирқ | forty | cf11 | uz.cf11.tens |
| NUM | sakkiz | sakkiz саккиз | eight | cf11 | uz.cf11.one-to-ten |
| NUM | sakson | sakson саксон | eighty | cf11 | uz.cf11.tens |
| NUM | toqqiz | toʻqqiz тўққиз | nine | cf11 | uz.cf11.one-to-ten |
| NUM | toqson | toʻqson тўқсон | ninety | cf11 | uz.cf11.tens |
| NUM | tort | toʻrt тўрт | four | cf11 | uz.cf11.one-to-ten |
| NUM | uch | uch уч | three | cf11 | uz.cf11.one-to-ten |
| NUM | yarim | yarim ярим | half | cf11 | uz.cf11.first |
| NUM | yetmish | yetmish етмиш | seventy | cf11 | uz.cf11.tens |
| NUM | yetti | yetti етти | seven | cf11 | uz.cf11.one-to-ten |
| NUM | yigirma | yigirma йигирма | twenty | cf11 | uz.cf11.tens |
| NUM | yuz | yuz юз | hundred | cf11 | uz.cf11.tens |
| AUX | emas | emas эмас | not (with nouns and adjectives) | cf01 | uz.cf01.not |
| AUX | edi | e- э- | to be (the copula stem: edi, was, were) | cf06 | uz.cf06.was |
| AUX | ekan | ekan экан | it turns out; (so) it is | cf06 | uz.cf06.right-now |
| VERB | bermoq | bermoq бермоқ | to give | cf05 | uz.cf05.to |
| VERB | olmoq | olmoq олмоқ | to take; to buy, get | cf05 | uz.cf05.from |
| VERB | qilmoq | qilmoq қилмоқ | to do, to make | cf06 | uz.cf06.right-now |
| VERB | bolmoq | boʻlmoq бўлмоқ | to be, become; to happen | cf08 | uz.cf08.become |
| VERB | boshlamoq | boshlamoq бошламоқ | to begin | cf09 | uz.cf09.begin-say |
| VERB | demoq | demoq демоқ | to say | cf09 | uz.cf09.begin-say |
| VERB | qolmoq | qolmoq қолмоқ | to stay, remain | cf09 | uz.cf09.and-then |
| VERB | turmoq | turmoq турмоқ | to get up; to stand | cf11 | uz.cf11.more |
| ADV | ham | ham ҳам | also, too | cf02 | uz.cf02.and-you |
| ADV | mana | mana мана | here is | cf02 | uz.cf02.what-who |
| ADV | qanday | qanday қандай | how; what kind of | cf02 | uz.cf02.and-you |
| ADV | qani | qani қани | where is | cf02 | uz.cf02.where |
| ADV | hozir | hozir ҳозир | now | cf04 | uz.cf04.when-why |
| ADV | keyin | keyin кейин | then, after that; later | cf04 | uz.cf04.when-why |
| ADV | nega | nega нега | why | cf04 | uz.cf04.when-why |
| ADV | qachon | qachon қачон | when | cf04 | uz.cf04.when-why |
| ADV | eng | eng энг | most (eng yaxshi, the best) | cf10 | uz.cf10.bigger |
| ADV | juda | juda жуда | very | cf11 | uz.cf11.more |
| ADV | qancha | qancha қанча | how much, how many | cf11 | uz.cf11.all |
| ADV | yana | yana яна | more, again; else | cf11 | uz.cf11.more |
| ADJ | yoq | yoʻq йўқ | no | cf01 | uz.cf01.are-you |
| ADJ | bor | bor бор | there is; (with a possessive) to have | cf02 | uz.cf02.there-is |
| ADJ | kerak | kerak керак | needed, necessary | cf08 | uz.cf08.must |
| ADJ | lozim | lozim лозим | necessary; must | cf08 | uz.cf08.must |
| ADJ | mumkin | mumkin мумкин | possible; may | cf08 | uz.cf08.must |
| ADJ | beshinchi | beshinchi бешинчи | fifth | cf11 | uz.cf11.first |
| ADJ | birinchi | birinchi биринчи | first | cf11 | uz.cf11.first |
| ADJ | ikkinchi | ikkinchi иккинчи | second | cf11 | uz.cf11.first |
| ADJ | uchinchi | uchinchi учинчи | third | cf11 | uz.cf11.first |
| bound | cop-1pl | miz миз | -miz: we are (suffix on the predicate) | cf01 | uz.cf01.he-we-they |
| bound | cop-1sg | man ман | -man: I am (suffix on the predicate) | cf01 | uz.cf01.i-you |
| bound | cop-2 | siz сиз | -siz: you are (polite; suffix on the predicate) | cf01 | uz.cf01.i-you |
| bound | cop-2sg | san сан | -san: you are (to one person, familiar) | cf01 | uz.cf01.i-you |
| bound | nom | (unwritten) | the nominative: no ending (the subject; an object that is not definite) | cf01 | uz.cf01.i-you |
| bound | loc | da да | -da: in, at, on | cf02 | uz.cf02.there-is |
| bound | gen | ing инг | -(n)ing: of, 's | cf03 | uz.cf03.of |
| bound | pl | lar лар | -lar: plural (-s) | cf03 | uz.cf03.plural |
| bound | poss-1pl | imiz имиз | -(i)miz: our | cf03 | uz.cf03.his-our |
| bound | poss-1sg | m м | -(i)m: my | cf03 | uz.cf03.my-your |
| bound | poss-2 | ingiz ингиз | -(i)ngiz: your (polite) | cf03 | uz.cf03.my-your |
| bound | poss-2sg | ng нг | -(i)ng: your (to one person, familiar) | cf03 | uz.cf03.my-your |
| bound | poss-3 | i и | -(s)i: his, her, its | cf03 | uz.cf03.his-our |
| bound | acc | ni ни | -ni: the (definite object) | cf04 | uz.cf04.the |
| bound | imp.sg | (unwritten) | the imperative to one person you know well: the stem alone (ich! "drink!") | cf04 | uz.cf04.i-you |
| bound | neg | ma ма | -ma: not (on verbs) | cf04 | uz.cf04.not |
| bound | p3pl | lar лар | -lar: they (on a verb) | cf04 | uz.cf04.he-they |
| bound | pres | a а | -a / -y: present-future tense | cf04 | uz.cf04.i-you |
| bound | pres-3sg | di ди | -di: he, she, it (present tense) | cf04 | uz.cf04.he-they |
| bound | abl | dan дан | -dan: from; out of | cf05 | uz.cf05.from |
| bound | dat | ga га | -ga: to, toward; for | cf05 | uz.cf05.to |
| bound | term | gacha гача | -gacha: until, up to, as far as | cf05 | uz.cf05.after-before |
| bound | p3 | (unwritten) | he, she, it: no ending (the past: keldi "came"; edi "was") | cf06 | uz.cf06.i-came |
| bound | past | di ди | -di: past tense (he, she, it did) | cf06 | uz.cf06.i-came |
| bound | past-1pl | k к | -k: we (past tense) | cf06 | uz.cf06.i-came |
| bound | past-1sg | m м | -m: I (past tense) | cf06 | uz.cf06.i-came |
| bound | past-2 | ngiz нгиз | -ngiz: you (past tense, polite) | cf06 | uz.cf06.i-came |
| bound | past-2sg | ng нг | -ng: you (past or if, to one person, familiar) | cf06 | uz.cf06.i-came |
| bound | prog | yap яп | -yap: right now (present continuous) | cf06 | uz.cf06.right-now |
| bound | imp | ing инг | -(i)ng: please do (polite imperative) | cf07 | uz.cf07.come |
| bound | opt-1pl | ylik йлик | -(a)ylik: let us | cf07 | uz.cf07.let |
| bound | opt-3 | sin син | -sin: let him, her, them | cf07 | uz.cf07.let |
| bound | want | moqchi моқчи | -moqchi: want to; be going to | cf07 | uz.cf07.want |
| bound | cvb-a | y й | -a, -y: doing (before ol-, can; ber-, boshla-) | cf08 | uz.cf08.can |
| bound | vn | sh ш | -(i)sh: doing, to do (the verbal noun: borish kerak) | cf08 | uz.cf08.must |
| bound | cond | sa са | -sa: if, when | cf09 | uz.cf09.if |
| bound | cvb-b | b б | -(i)b: and (then), having done | cf09 | uz.cf09.and-then |
| bound | comp | roq роқ | -roq: -er, more (comparative) | cf10 | uz.cf10.bigger |
| bound | pcp | gan ган | -gan: who did, that was done (the participle) | cf10 | uz.cf10.who-came |
| bound | count | ta та | -ta: counting suffix | cf11 | uz.cf11.one-to-ten |
| bound | inf | moq моқ | -moq: the infinitive, how a verb is cited (ichmoq "to drink") | cf11 | uz.cf11.more |
| INTJ | ha | ha ҳа | yes | cf01 | uz.cf01.are-you |

129 closed lexemes.
