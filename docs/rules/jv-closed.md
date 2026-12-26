# Javanese (jv): the closed classes, and the closed-first track that teaches them

- Status: drafted 2026-12-13 for [ADR 0162](../adr/0162-tracks.md) (tracks) with the course
  ([ADR 0174](../adr/0174-javanese.md)) and its speech levels ([ADR 0175](../adr/0175-speech-levels.md)); every line
  REVIEW.
- Sources: Wedhawati et al., *Tata Bahasa Jawa Mutakhir* (2001), for the classes, the voices (pp. 129-140) and the
  affixes; Robson & Wibisono, *Javanese-English Dictionary* (2002), for each word's speech level and its counterparts;
  Robson, *Javanese Grammar for Students* (1992), and Horne, *Beginning Javanese* (1961), for the order a beginner meets
  them in. Facts only (forms, levels, glosses); no example sentence of any book.

## What counts as closed

`packages/katantra/languages/jv/language.yaml`'s `closed` (read by the compiler's `Language.is_closed`):

- every lexeme of the parts of speech ADP, AUX, CCONJ, DET, NUM, PART, PRON and SCONJ: the personal pronouns in every
  level (aku, kula; kowé, sampéyan, panjenengan; dhèwèké, piyambakipun, panjenenganipun), the question words (apa,
  sapa, pira and their krama), the demonstratives (iki, kuwi, kaé; punika), the prepositions (ing, saka, menyang, karo
  and their krama), the aspect and modal words (wis, durung, lagi, isih, arep, bisa, kudu, gelem and theirs), the
  negations (ora, dudu, aja; mboten, sanès, sampun), the numbers and the conjunctions;
- every bound lexeme: the active's nasal prefix (`av`), the passive's di- and dipun-, dak- and kok-, the definite -é
  and -ipun, the possessors -ku and -mu, the commands -a and -en, and the heads of derived words (-i, -aké, -aken,
  -an: each derived word is a lexeme of its own, open, taught in the vocabulary phase);
- 38 words counted with them as in the other closed-first tracks (`also`): the pronominal adverbs of place and manner
  (kéné, kono, kana, ngendi, piyé and their krama), the words of time (saiki, mengko, sésuk, wingi, kapan) and of
  degree and quantity (akèh, banget, mung), ana and wonten (there is), uga, banjur. Each is a word of its own in
  Javanese, where English would say an ending or nothing.

## The track

`courses/jv/course.yaml` `tracks: [closed-first]`: twelve units of its own (`courses/jv/units/cf01.yaml` …
`cf12.yaml`), 51 lessons and 412 sentences, no stories, and 256 gate sentences (ADR 0173). Written by the course's
generator (reference library: `nabu/notes/jv/generator`: `gen.py <repo> closed-first` over `specs/cf01.txt` …
`cf12.txt`, one line a sentence,
written once by its concepts and spelled in each level it is taught in), which asks @nabu/core for every word
(`realise-token`, `spell`) before it writes a unit. Every unit teaches its words in ngoko and krama together: a lesson
that brings in aku brings in kula.

| Unit | What it teaches |
|---|---|
| cf01 | greetings (matur nuwun, sami-sami, mangga, sugeng énjing, sugeng sonten); I (aku, kula), you (kowé, sampéyan, panjenengan), he and she (dhèwèké, piyambakipun, panjenengané, panjenenganipun), we (kita); yes and no (iya, inggih; ora, mboten); a yes-or-no question's apa (punapa) |
| cf02 | this and that (iki, kuwi, kaé; punika); what (apa, punapa), who (sapa, sinten); not, of a noun (dudu, sanès) |
| cf03 | my (-ku; kula after the noun in krama) and your (-mu; sampéyan, panjenengan); the, his, her (-é, -ipun); there is (ana, wonten); how (piyé, pripun) |
| cf04 | in, at (ing); where (ngendi, pundi); here, there, over there (kéné, kono, kana; ngriki, ngriku, ngrika) |
| cf05 | from (saka, saking), to (menyang, dhateng), with (karo, kaliyan); going (lunga, késah; tindak) and coming (teka, dhateng; rawuh) |
| cf06 | the active's nasal prefix (mangan, ngombé); already (wis, sampun), not yet (durung, dèrèng), in the middle of (lagi, saweg), still (isih, taksih) |
| cf07 | the numbers one to ten in ngoko and krama (siji, setunggal; loro, kalih; …; sepuluh, sedasa); how many (pira, pinten); a thousand (sèwu, èwu); many (akèh, kathah), all (kabèh, sedaya), every (saben) |
| cf08 | now (saiki, sapunika), later (mengko, mangké), tomorrow (sésuk, bénjing), yesterday (wingi), when (kapan); coming back (bali, wangsul, kondur) |
| cf09 | will, want to (arep, badhé); can (bisa, saged), must (kudu, kedah), willing (gelem, purun, kersa); don't (aja, sampun) |
| cf10 | the bare active (tuku, tumbas); the passive di- (ngoko) and dipun- (krama); dak-, done by me, and kok-, done by you (ngoko) |
| cf11 | and (lan), but (nanging), or (utawa, utawi), also (uga, ugi); because (amarga, amargi), if (yèn, menawi), then (banjur, lajeng); very (banget, sanget), only (mung, namung); who, which (sing, ingkang); for (kanggo, kangge) |
| cf12 | commands, ngoko only: the active's -a (mangana, tukua) and the passive's -en, -nen (panganen, wacanen, tukunen); krama's mangga with the passive (mangga dipundhahar) |

Then the vocabulary phase (`phase: vocabulary` from `cv01.yaml`): twelve units, 72 lessons, 602 sentences and 193
gate sentences, the main track's lessons, each with the main track's story: cv01 greetings and the family (most of u01's lessons and
u02's, u02's story), cv02 food and drink (u03), cv03 home and town (u04), cv04 the day (u05), cv05 the market (u06), cv06 plans
(u07), cv07 done to it (u08), cv08 asking and telling and a visit (u09's and u10's lessons, u10's story), cv09 what is
around us (u11), cv10 times and the small words (u12), cv11 doing for others, the derived verbs and nouns (u13),
cv12 commands on them (u14).

The open words the closed phase needs (the compiler's `track.open-lexeme` list, 66): greetings and names, people and
things (guru, murid, buku, tas, sekolah, omah and griya, pasar and peken), a few adjectives in both levels (cilik,
alit; gedhé, ageng; apik, saé), and the verbs a closed word needs beside it in every level (lunga, késah, tindak;
teka, rawuh; mangan, nedha, dhahar; turu, tilem, saré; maca, maos; tuku, tumbas; bali, wangsul, kondur; ngundang).

## Not taught yet

- **The irrealis -a** beyond the command, and the suffixes as rules a learner applies to a word never met with them
  (each derived word is a lexeme, taught where a lesson writes it; packages/katantra/languages/jv/notes/rules.md).
- **ka- and -in-**, the literary passive, and the passive with its agent named by déning (dipun- … déning).
- **The reflexive and reciprocal** (dhéwé, piyambak; -an … -an), and the doubled verb with its changed vowel.
- **Krama inggil's pronouns of the third person beside a name** (panjenenganipun Pak Lurah) and the address words
  beyond Pak, Bu, Mas, Mbak and Simbah (Dhik, Ndara).

## Every closed lexeme

| Class | Lexeme | Written | Level | Gloss | Unit | Lesson |
|---|---|---|---|---|---|---|
| PRON | aku | aku ꦲꦏꦸ | ngoko | I, me | cf01 | jv.cf01.i |
| PRON | dheweke | dhèwèké ꦝꦺꦮꦺꦏꦺ | ngoko | he, she | cf01 | jv.cf01.he |
| PRON | kita | kita ꦏꦶꦠ |  | we, us | cf01 | jv.cf01.we |
| PRON | kowe | kowé ꦏꦺꦴꦮꦺ | ngoko | you | cf01 | jv.cf01.you |
| PRON | kula | kula ꦏꦸꦭ | krama | I, me; my (after a noun) | cf01 | jv.cf01.i |
| PRON | panjenengan | panjenengan ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ | krama inggil | you (honouring); your (after a noun) | cf01 | jv.cf01.you |
| PRON | panjenengane | panjenengané ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦤꦺ | krama inggil | he, she (honouring) | cf01 | jv.cf01.he |
| PRON | panjenenganipun | panjenenganipun ꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ꦤꦶꦥꦸꦤ꧀ | krama inggil | he, she (honouring) | cf01 | jv.cf01.he |
| PRON | piyambakipun | piyambakipun ꦥꦶꦪꦩ꧀ꦧꦏ꧀ꦏꦶꦥꦸꦤ꧀ | krama | he, she | cf01 | jv.cf01.he |
| PRON | sampeyan | sampéyan ꦱꦩ꧀ꦥꦺꦪꦤ꧀ | krama | you; your (after a noun) | cf01 | jv.cf01.you |
| PRON | apa | apa ꦲꦥ | ngoko | what | cf02 | jv.cf02.what |
| PRON | punapa | punapa ꦥꦸꦤꦥ | krama | what | cf02 | jv.cf02.what |
| PRON | sapa | sapa ꦱꦥ | ngoko | who | cf02 | jv.cf02.who |
| PRON | sinten | sinten ꦱꦶꦤ꧀ꦠꦼꦤ꧀ | krama | who | cf02 | jv.cf02.who |
| PRON | ingkang | ingkang ꦲꦶꦁꦏꦁ | krama | who, which, that (the one that) | cf11 | jv.cf11.which |
| PRON | sing | sing ꦱꦶꦁ | ngoko | who, which, that (the one that) | cf11 | jv.cf11.which |
| DET | iki | iki ꦲꦶꦏꦶ | ngoko | this | cf02 | jv.cf02.this |
| DET | kae | kaé ꦏꦲꦺ | ngoko | that (over there) | cf02 | jv.cf02.this |
| DET | kuwi | kuwi ꦏꦸꦮꦶ | ngoko | that (near you) | cf02 | jv.cf02.this |
| DET | punika | punika ꦥꦸꦤꦶꦏ | krama | this; that | cf02 | jv.cf02.this |
| DET | kabeh | kabèh ꦏꦧꦺꦃ | ngoko | all, every | cf07 | jv.cf07.many |
| DET | saben | saben ꦱꦧꦼꦤ꧀ |  | every | cf07 | jv.cf07.many |
| DET | sedaya | sedaya ꦱꦼꦢꦪ | krama | all, every | cf07 | jv.cf07.many |
| ADP | ing | ing ꦲꦶꦁ |  | in, at, on | cf04 | jv.cf04.where |
| ADP | dhateng | dhateng ꦝꦠꦼꦁ | krama | to (a place, a person) | cf05 | jv.cf05.to |
| ADP | kaliyan | kaliyan ꦏꦭꦶꦪꦤ꧀ | krama | with; and | cf05 | jv.cf05.with |
| ADP | karo | karo ꦏꦫꦺꦴ | ngoko | with; and | cf05 | jv.cf05.with |
| ADP | menyang | menyang ꦩꦼꦚꦁ | ngoko | to (a place) | cf05 | jv.cf05.to |
| ADP | saka | saka ꦱꦏ | ngoko | from | cf05 | jv.cf05.from |
| ADP | saking | saking ꦱꦏꦶꦁ | krama | from | cf05 | jv.cf05.from |
| ADP | kangge | kanggé ꦏꦁꦒꦺ | krama | for | cf11 | jv.cf11.which |
| ADP | kanggo | kanggo ꦏꦁꦒꦺꦴ | ngoko | for | cf11 | jv.cf11.which |
| AUX | arep | arep ꦲꦉꦥ꧀ | ngoko | will; want to | cf09 | jv.cf09.will |
| AUX | badhe | badhé ꦧꦝꦺ | krama | will; want to | cf09 | jv.cf09.will |
| AUX | bisa | bisa ꦧꦶꦱ | ngoko | can, be able to | cf09 | jv.cf09.can |
| AUX | gelem | gelem ꦒꦼꦊꦩ꧀ | ngoko | be willing to, want to | cf09 | jv.cf09.willing |
| AUX | kedah | kedah ꦏꦼꦢꦃ | krama | must, have to | cf09 | jv.cf09.must |
| AUX | kersa | kersa ꦏꦼꦂꦱ | krama inggil | be willing to, want to (honouring) | cf09 | jv.cf09.willing |
| AUX | kudu | kudu ꦏꦸꦢꦸ | ngoko | must, have to | cf09 | jv.cf09.must |
| AUX | purun | purun ꦥꦸꦫꦸꦤ꧀ | krama | be willing to, want to | cf09 | jv.cf09.willing |
| AUX | saged | saged ꦱꦒꦼꦢ꧀ | krama | can, be able to | cf09 | jv.cf09.can |
| PART | apa.q | apa ꦲꦥ | ngoko | (asks a yes-or-no question) | cf01 | jv.cf01.you |
| PART | mboten | mboten ꦲꦩ꧀ꦧꦺꦴꦠꦼꦤ꧀ | krama | not; no | cf01 | jv.cf01.you |
| PART | ora | ora ꦲꦺꦴꦫ | ngoko | not | cf01 | jv.cf01.you |
| PART | punapa.q | punapa ꦥꦸꦤꦥ | krama | (asks a yes-or-no question) | cf01 | jv.cf01.you |
| PART | dudu | dudu ꦢꦸꦢꦸ | ngoko | not (it is not a ...) | cf02 | jv.cf02.not |
| PART | sanes | sanès ꦱꦤꦺꦱ꧀ | krama | not (it is not a ...) | cf02 | jv.cf02.not |
| PART | aja | aja ꦲꦗ | ngoko | don't | cf09 | jv.cf09.dont |
| PART | sampun.dont | sampun ꦱꦩ꧀ꦥꦸꦤ꧀ | krama | don't (please do not) | cf09 | jv.cf09.dont |
| NUM | enem | enem ꦲꦼꦤꦼꦩ꧀ |  | six | cf07 | jv.cf07.one |
| NUM | ewu | èwu ꦲꦺꦮꦸ |  | thousand | cf07 | jv.cf07.price |
| NUM | gangsal | gangsal ꦒꦁꦱꦭ꧀ | krama | five | cf07 | jv.cf07.one |
| NUM | kalih | kalih ꦏꦭꦶꦃ | krama | two | cf07 | jv.cf07.one |
| NUM | lima | lima ꦭꦶꦩ | ngoko | five | cf07 | jv.cf07.one |
| NUM | loro | loro ꦭꦺꦴꦫꦺꦴ | ngoko | two | cf07 | jv.cf07.one |
| NUM | papat | papat ꦥꦥꦠ꧀ | ngoko | four | cf07 | jv.cf07.one |
| NUM | pinten | pinten ꦥꦶꦤ꧀ꦠꦼꦤ꧀ | krama | how many, how much | cf07 | jv.cf07.count |
| NUM | pira | pira ꦥꦶꦫ | ngoko | how many, how much | cf07 | jv.cf07.count |
| NUM | pitu | pitu ꦥꦶꦠꦸ |  | seven | cf07 | jv.cf07.seven |
| NUM | sanga | sanga ꦱꦔ |  | nine | cf07 | jv.cf07.seven |
| NUM | sedasa | sedasa ꦱꦼꦢꦱ | krama | ten | cf07 | jv.cf07.seven |
| NUM | sekawan | sekawan ꦱꦼꦏꦮꦤ꧀ | krama | four | cf07 | jv.cf07.one |
| NUM | sepuluh | sepuluh ꦱꦼꦥꦸꦭꦸꦃ | ngoko | ten | cf07 | jv.cf07.seven |
| NUM | setunggal | setunggal ꦱꦼꦠꦸꦁꦒꦭ꧀ | krama | one | cf07 | jv.cf07.one |
| NUM | sewu | sèwu ꦱꦺꦮꦸ |  | a thousand | cf07 | jv.cf07.price |
| NUM | siji | siji ꦱꦶꦗꦶ | ngoko | one | cf07 | jv.cf07.one |
| NUM | telu | telu ꦠꦼꦭꦸ | ngoko | three | cf07 | jv.cf07.one |
| NUM | tiga | tiga ꦠꦶꦒ | krama | three | cf07 | jv.cf07.one |
| NUM | wolu | wolu ꦮꦺꦴꦭꦸ |  | eight | cf07 | jv.cf07.seven |
| CCONJ | lan | lan ꦭꦤ꧀ |  | and | cf11 | jv.cf11.and |
| CCONJ | nanging | nanging ꦤꦔꦶꦁ |  | but | cf11 | jv.cf11.and |
| CCONJ | utawa | utawa ꦲꦸꦠꦮ | ngoko | or | cf11 | jv.cf11.and |
| CCONJ | utawi | utawi ꦲꦸꦠꦮꦶ | krama | or | cf11 | jv.cf11.and |
| SCONJ | amarga | amarga ꦲꦩꦂꦒ | ngoko | because | cf11 | jv.cf11.because |
| SCONJ | amargi | amargi ꦲꦩꦂꦒꦶ | krama | because | cf11 | jv.cf11.because |
| SCONJ | menawi | menawi ꦩꦼꦤꦮꦶ | krama | if, when | cf11 | jv.cf11.because |
| SCONJ | yen | yèn ꦪꦺꦤ꧀ | ngoko | if, when | cf11 | jv.cf11.because |
| bound | e |  |  | the; his, her, its (ngoko -é) | cf03 | jv.cf03.the |
| bound | ipun |  |  | the; his, her, its (krama -ipun) | cf03 | jv.cf03.the |
| bound | ku | ku ꦏꦸ |  | my (ngoko) | cf03 | jv.cf03.my |
| bound | mu | mu ꦩꦸ |  | your (ngoko) | cf03 | jv.cf03.your |
| bound | av |  |  | the active voice: the nasal prefix (m-, n-, ny-, ng-) | cf06 | jv.cf06.eat |
| bound | dak |  |  | done by me (ngoko) | cf10 | jv.cf10.byme |
| bound | di |  |  | passive: done (by him, her, them or someone) | cf10 | jv.cf10.passive |
| bound | dipun |  |  | passive, in krama: done (by him, her, them or someone) | cf10 | jv.cf10.passive |
| bound | kok |  |  | done by you (ngoko) | cf10 | jv.cf10.byyou |
| VERB | ana | ana ꦲꦤ | ngoko | there is; be (somewhere) | cf03 | jv.cf03.the |
| ADV | piye | piyé ꦥꦶꦪꦺ | ngoko | how | cf03 | jv.cf03.how |
| ADV | pripun | pripun ꦥꦿꦶꦥꦸꦤ꧀ | krama | how | cf03 | jv.cf03.how |
| VERB | wonten | wonten ꦮꦺꦴꦤ꧀ꦠꦼꦤ꧀ | krama | there is; be (somewhere) | cf03 | jv.cf03.the |
| ADV | kana | kana ꦏꦤ | ngoko | over there | cf04 | jv.cf04.here |
| ADV | kene | kéné ꦏꦺꦤꦺ | ngoko | here | cf04 | jv.cf04.where |
| ADV | kono | kono ꦏꦺꦴꦤꦺꦴ | ngoko | there (near you) | cf04 | jv.cf04.where |
| ADV | ngendi | ngendi ꦔꦼꦤ꧀ꦢꦶ | ngoko | where | cf04 | jv.cf04.where |
| ADV | ngrika | ngrika ꦔꦿꦶꦏ | krama | over there | cf04 | jv.cf04.here |
| ADV | ngriki | ngriki ꦔꦿꦶꦏꦶ | krama | here | cf04 | jv.cf04.where |
| ADV | ngriku | ngriku ꦔꦿꦶꦏꦸ | krama | there (near you) | cf04 | jv.cf04.where |
| ADV | pundi | pundi ꦥꦸꦤ꧀ꦢꦶ | krama | where | cf04 | jv.cf04.where |
| ADV | dereng | dèrèng ꦢꦺꦫꦺꦁ | krama | not yet | cf06 | jv.cf06.eat |
| ADV | durung | durung ꦢꦸꦫꦸꦁ | ngoko | not yet | cf06 | jv.cf06.eat |
| ADV | isih | isih ꦲꦶꦱꦶꦃ | ngoko | still | cf06 | jv.cf06.still |
| ADV | lagi | lagi ꦭꦒꦶ | ngoko | (is) doing now, in the middle of | cf06 | jv.cf06.now |
| ADV | sampun | sampun ꦱꦩ꧀ꦥꦸꦤ꧀ | krama | already; (has) done | cf06 | jv.cf06.eat |
| ADV | saweg | saweg ꦱꦮꦼꦒ꧀ | krama | (is) doing now, in the middle of | cf06 | jv.cf06.now |
| ADV | taksih | taksih ꦠꦏ꧀ꦱꦶꦃ | krama | still | cf06 | jv.cf06.still |
| ADV | wis | wis ꦮꦶꦱ꧀ | ngoko | already; (has) done | cf06 | jv.cf06.eat |
| ADJ | akeh | akèh ꦲꦏꦺꦃ | ngoko | many, a lot | cf07 | jv.cf07.many |
| ADJ | kathah | kathah ꦏꦛꦃ | krama | many, a lot | cf07 | jv.cf07.many |
| ADV | benjing | bénjing ꦧꦺꦤ꧀ꦗꦶꦁ | krama | tomorrow | cf08 | jv.cf08.tomorrow |
| ADV | kapan | kapan ꦏꦥꦤ꧀ |  | when | cf08 | jv.cf08.when |
| ADV | mangke | mangké ꦩꦁꦏꦺ | krama | later | cf08 | jv.cf08.now |
| ADV | mengko | mengko ꦩꦼꦁꦏꦺꦴ | ngoko | later | cf08 | jv.cf08.now |
| ADV | saiki | saiki ꦱꦲꦶꦏꦶ | ngoko | now | cf08 | jv.cf08.now |
| ADV | sapunika | sapunika ꦱꦥꦸꦤꦶꦏ | krama | now | cf08 | jv.cf08.now |
| ADV | sesuk | sésuk ꦱꦺꦱꦸꦏ꧀ | ngoko | tomorrow | cf08 | jv.cf08.tomorrow |
| ADV | wingi | wingi ꦮꦶꦔꦶ |  | yesterday | cf08 | jv.cf08.yesterday |
| ADV | banget | banget ꦧꦔꦼꦠ꧀ | ngoko | very | cf11 | jv.cf11.very |
| ADV | banjur | banjur ꦧꦤ꧀ꦗꦸꦂ | ngoko | then, and then | cf11 | jv.cf11.because |
| ADV | lajeng | lajeng ꦭꦗꦼꦁ | krama | then, and then | cf11 | jv.cf11.because |
| ADV | mung | mung ꦩꦸꦁ | ngoko | only, just | cf11 | jv.cf11.very |
| ADV | namung | namung ꦤꦩꦸꦁ | krama | only, just | cf11 | jv.cf11.very |
| ADV | sanget | sanget ꦱꦔꦼꦠ꧀ | krama | very | cf11 | jv.cf11.very |
| ADV | uga | uga ꦲꦸꦒ | ngoko | also, too | cf11 | jv.cf11.and |
| ADV | ugi | ugi ꦲꦸꦒꦶ | krama | also, too | cf11 | jv.cf11.and |
