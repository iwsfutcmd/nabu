# Slovak (sk): the closed classes, and the closed-first track that teaches them

- Status: drafted 2026-12-01 for [ADR 0162](../adr/0162-tracks.md) (tracks); every line REVIEW.
- Sources: Mistrík (1988), *A Grammar of Contemporary Slovak*, and Naughton (2012), *Colloquial Slovak*, cited by the
  pages and units the reference notes (`nabu/notes/sk/references.md`) give for each topic, not checked again page by
  page. Facts only; no example sentence of theirs. Every sentence is drafted by an LLM and awaits a native reader.

## What counts as closed

`packages/katantra/languages/sk/language.yaml`'s `closed` (read by the compiler's `Language.is_closed`):

- every lexeme of the parts of speech ADP, AUX, CCONJ, DET, NUM, PART, PRON and SCONJ;
- every bound lexeme (the case and number endings, gender and animacy, the tenses, persons, the -l forms, the
  commands, the conditional, the passive, the comparative and superlative, ne-);
- the words counted with them as the other courses' are: mať and the modals (chcieť, môcť, musieť, vedieť), treba,
  the pronominal adverbs (kde, kam, kedy, ako, prečo, odkiaľ, koľko, tu, tam, sem, tak, preto) and the words of time,
  degree and focus (teraz, potom, už, ešte, tiež, veľmi, veľa, málo, trochu, viac, vždy, niekedy, nikdy, nikde, všade,
  možno, dnes, včera, zajtra).

## The track

`courses/sk/course.yaml` `tracks: [closed-first]`: twelve units of its own (`courses/sk/units/cf01.yaml` … `cf12.yaml`),
55 lessons and 277 sentences, no stories. First written by a generator never kept in the reference library: the units
are the source (#121, 2026-12-15), edited directly. Its generator (`gen.py` and one spec per unit) asked @nabu/core for
every token's lexical form and its spelling. Its tokens list their lexemes with no surfaces, as the main track's do; a
pronoun chose its case and number (`ja@Dat,Sing`; since 2026-12-08 its case is a merged lexeme, `dat`, and the units
were converted: the generator is STALE there), `!` takes its short form (mi beside mne), `s=so` a spelled variant the
lexicon lists without a form, and the next word is passed so a preposition can take its form.

| Unit | What it teaches | Mistrík pp. |
|---|---|---|
| cf01 | the personal pronouns; byť's present; a, nie, áno | 55, 85 |
| cf02 | ten, tento; kto, čo; kde, tu, tam; aký, ako, prečo; ale, alebo | 58-59, 94-97, 101-106 |
| cf03 | môj, tvoj, jeho, jej, náš, váš, ich; mať; ne- on a verb; the accusative; ani | 57, 85 |
| cf04 | the present and its persons; ísť, kam; čo as an object; tiež, ešte, už | 78-85 |
| cf05 | chcieť, môcť, musieť, vedieť with the infinitive; treba | 73, 85 |
| cf06 | v, na, o, po, pri with the locative; do, z, od, u, bez, vedľa, okolo with the genitive; k; cez, pre; kde, kam, odkiaľ | 99-105 |
| cf07 | the pronouns' cases, short and long; the dative; s, pred, za, nad, pod, medzi with the instrumental | 55-56, 99-105 |
| cf08 | the past: the -l form with byť (bol som, čítala si); ne-; včera | 73, 85 |
| cf09 | the future (budem, pôjdem); the commands; the conditional (by); že, lebo, pretože, ak, keď, aby, keby | 73, 88, 91, 101-106 |
| cf10 | the comparative and superlative with než; veľmi, veľa, málo, trochu, viac; tak, preto, len, iba, aj | 49-50, 97, 101-106 |
| cf11 | the numbers and the genitive plural after päť; koľko; každý, všetok, nikto, nič, niečo, nikdy, nikde, ktorý, iný; sa | 56, 58-60, 61-70 |
| cf12 | dnes, teraz, potom, kedy, vždy, niekedy, sem, možno; čí; veď, že, i; si; the passive participle; the plural's other cases; šesť to deväť and the tens | 56, 59, 61-70, 81, 97, 106 |

Then the vocabulary phase (`phase: vocabulary` from `cv01.yaml`): eight units, 24 lessons and 128 sentences over the
main track's words and people (greetings and where people are from; the flat; the family and a birthday; the koliba;
the day and the week; the market; the town and the way to the station; the Tatras and the weather), each with a short
drafted story.

The open words the closed phase needs (the compiler's `track.open-lexeme` list): brat, sestra, kniha, dom, mesto,
auto, izba, stôl, škola, práca, park, lampa, dedina, káva, Žilina; dobrý, veľký, malý, rád; čítať, písať, robiť,
hovoriť, vidieť, ísť, učiť sa, dať si, napísať, poď; doma, domov, večer.

## Changes to the lexicon it needed

- 15 new lexemes: prečo, tak, nikdy, nikde, všade, preto, možno, viac (adverbs); iba (a particle); lebo, pretože, ak,
  keď (conjunctions); medzi (a preposition); iný (declined as pekný).

## Not taught yet, and what the lexicon does not give

- **Forms the lexicon lacked** (listed since, 2026-12-01, REVIEW): kto's and čo's other cases (koho, komu, kom,
  kým; čoho, čomu, čom, čím), môj's animate accusative and its genitive and dative (môjho, môjmu), jeden's
  feminine and masculine accusatives (jednu, jedného), ku (k's spelled variant: ku mne). cf07 and cf11 end with a
  sentence for each.
- **Not taught**: svoj (the reflexive possessive; the sentences avoid the subject's own thing), niekto, žiadny, sám,
  the numbers above twenty but the tens, the ordinals as closed words, the verbal aspect as a system (each partner is
  a lexeme of its own), the vocative remnants.

## Every closed lexeme

| Class | Lexeme | Written | Gloss | Unit | Lesson |
|---|---|---|---|---|---|
| PRON | ja | ja | I; me | cf01 | sk.cf01.i-you |
| PRON | my | my | we; us | cf01 | sk.cf01.we-they |
| PRON | on | on | he; it (masculine) | cf01 | sk.cf01.he-she |
| PRON | ona | ona | she; it (feminine) | cf01 | sk.cf01.he-she |
| PRON | ono | ono | it (neuter) | cf01 | sk.cf01.he-she |
| PRON | ty | ty | you (one person you know well) | cf01 | sk.cf01.i-you |
| PRON | vy | vy | you (several people, or one person politely) | cf01 | sk.cf01.we-they |
| PRON | kto | kto | who | cf02 | sk.cf02.who-what |
| PRON | čo | čo | what | cf02 | sk.cf02.who-what |
| PRON | niečo | niečo | something, anything | cf11 | sk.cf11.nobody |
| PRON | nikto | nikto | nobody, no one | cf11 | sk.cf11.nobody |
| PRON | nič | nič | nothing, not anything | cf11 | sk.cf11.nobody |
| PRON | sa | sa | oneself (the reflexive clitic of a verb) | cf11 | sk.cf11.which |
| PRON | si.refl | si | (for) oneself (the reflexive clitic, dative) | cf12 | sk.cf12.si |
| DET | aký | aký | what (kind of), what … like; what a | cf02 | sk.cf02.what-kind |
| DET | ten | ten | that, this; the one (to: that, it) | cf02 | sk.cf02.this |
| DET | tento | tento | this | cf02 | sk.cf02.this |
| DET | ich.poss | ich | their; theirs | cf03 | sk.cf03.his-her |
| DET | jeho.poss | jeho | his; its | cf03 | sk.cf03.his-her |
| DET | jej.poss | jej | her; hers | cf03 | sk.cf03.his-her |
| DET | môj | môj | my; mine | cf03 | sk.cf03.my-your |
| DET | náš | náš | our; ours | cf03 | sk.cf03.his-her |
| DET | tvoj | tvoj | your (ty); yours | cf03 | sk.cf03.my-your |
| DET | váš | váš | your (vy); yours | cf03 | sk.cf03.his-her |
| DET | iný | iný | other, another, different | cf11 | sk.cf11.every |
| DET | každý | každý | every, each; everyone | cf11 | sk.cf11.every |
| DET | ktorý | ktorý | which; who, that (in a relative clause) | cf11 | sk.cf11.which |
| DET | všetok | všetok | all; všetko: everything; všetci: everyone | cf11 | sk.cf11.every |
| DET | čí | čí | whose | cf12 | sk.cf12.here |
| ADP | bez | bez | without | cf06 | sk.cf06.without |
| ADP | cez | cez | through; across; during | cf06 | sk.cf06.without |
| ADP | do | do | to, into; until | cf06 | sk.cf06.to |
| ADP | k | k | to, towards (a person) | cf06 | sk.cf06.to |
| ADP | na | na | on; to; at; for | cf06 | sk.cf06.in-on |
| ADP | o | o | at (a time); about | cf06 | sk.cf06.about |
| ADP | od | od | from (someone); since | cf06 | sk.cf06.from |
| ADP | okolo | okolo | around; past | cf06 | sk.cf06.without |
| ADP | po | po | after; around; in (a language) | cf06 | sk.cf06.about |
| ADP | pre | pre | for | cf06 | sk.cf06.without |
| ADP | pri | pri | by, near, at | cf06 | sk.cf06.about |
| ADP | u | u | at (someone's place); by | cf06 | sk.cf06.from |
| ADP | v | v | in; at; on (a day) | cf06 | sk.cf06.in-on |
| ADP | vedľa | vedľa | next to, beside | cf06 | sk.cf06.without |
| ADP | z | z | from; out of | cf06 | sk.cf06.from |
| ADP | medzi | medzi | between, among (where: with the instrumental) | cf07 | sk.cf07.before-behind |
| ADP | nad | nad | above, over | cf07 | sk.cf07.before-behind |
| ADP | pod | pod | under, below | cf07 | sk.cf07.with |
| ADP | pred | pred | in front of; before; ago | cf07 | sk.cf07.before-behind |
| ADP | s | s | with | cf07 | sk.cf07.with |
| ADP | za | za | behind; for; in (a time) | cf07 | sk.cf07.before-behind |
| CCONJ | a | a | and | cf01 | sk.cf01.we-they |
| CCONJ | ale | ale | but | cf02 | sk.cf02.but |
| CCONJ | alebo | alebo | or | cf02 | sk.cf02.what-kind |
| SCONJ | aby | aby | so that, (in order) to; (want someone) to | cf09 | sk.cf09.so-that |
| SCONJ | ak | ak | if (a real condition: ak prídeš, if you come) | cf09 | sk.cf09.that-because |
| SCONJ | keby | keby | if (would; what is not so, or may not be) | cf09 | sk.cf09.would |
| SCONJ | keď | keď | when; if | cf09 | sk.cf09.that-because |
| SCONJ | lebo | lebo | because | cf09 | sk.cf09.that-because |
| SCONJ | pretože | pretože | because (a comma before it) | cf09 | sk.cf09.that-because |
| SCONJ | že | že | that | cf09 | sk.cf09.that-because |
| SCONJ | než | než | than | cf10 | sk.cf10.bigger |
| PART | nie | nie | no; not | cf01 | sk.cf01.i-you |
| PART | áno | áno | yes | cf01 | sk.cf01.i-you |
| PART | ani | ani | not even; neither, nor | cf03 | sk.cf03.not-have |
| PART | aj | aj | also, too; even | cf10 | sk.cf10.so-only |
| PART | iba | iba | only | cf10 | sk.cf10.so-only |
| PART | len | len | only, just | cf10 | sk.cf10.so-only |
| PART | i | i | too, also; and (in tales: pôjdem i ja, I'll go too) | cf12 | sk.cf12.si |
| PART | veď | veď | after all, but surely, why | cf12 | sk.cf12.here |
| PART | že.part | že | (emphasis, in questions: a ty že kde? and you, where are you going?) | cf12 | sk.cf12.si |
| NUM | desať | desať | ten | cf11 | sk.cf11.five |
| NUM | dva | dva | two | cf11 | sk.cf11.one-two |
| NUM | dvadsať | dvadsať | twenty | cf11 | sk.cf11.five |
| NUM | jeden | jeden | one; a, a certain | cf11 | sk.cf11.one-two |
| NUM | päť | päť | five | cf11 | sk.cf11.five |
| NUM | sto | sto | a hundred, one hundred | cf11 | sk.cf11.five |
| NUM | tri | tri | three | cf11 | sk.cf11.one-two |
| NUM | štyri | štyri | four | cf11 | sk.cf11.one-two |
| NUM | deväť | deväť | nine | cf12 | sk.cf12.numbers |
| NUM | osem | osem | eight | cf12 | sk.cf12.numbers |
| NUM | päťdesiat | päťdesiat | fifty | cf12 | sk.cf12.numbers |
| NUM | sedem | sedem | seven | cf12 | sk.cf12.numbers |
| NUM | sedemdesiat | sedemdesiat | seventy | cf12 | sk.cf12.numbers |
| NUM | tridsať | tridsať | thirty | cf12 | sk.cf12.numbers |
| NUM | šesť | šesť | six | cf12 | sk.cf12.numbers |
| AUX | byť | byť | to be | cf01 | sk.cf01.i-you |
| AUX | by | by | would (with the -l form: the conditional) | cf09 | sk.cf09.would |
| VERB | mať | mať | to have | cf03 | sk.cf03.have |
| VERB | chcieť | chcieť | to want | cf05 | sk.cf05.want |
| VERB | musieť | musieť | must, to have to | cf05 | sk.cf05.must |
| VERB | môcť | môcť | can, to be able to; may | cf05 | sk.cf05.can |
| VERB | vedieť | vedieť | to know (a fact); to know how to | cf05 | sk.cf05.know-how |
| ADV | tam | tam | there | cf01 | sk.cf01.he-she |
| ADV | tu | tu | here | cf01 | sk.cf01.he-she |
| ADV | ako | ako | how; like, as | cf02 | sk.cf02.what-kind |
| ADV | kde | kde | where | cf02 | sk.cf02.where |
| ADV | prečo | prečo | why | cf02 | sk.cf02.what-kind |
| ADV | ešte | ešte | still; yet; more | cf04 | sk.cf04.not |
| ADV | kam | kam | where (to) | cf04 | sk.cf04.go |
| ADV | tiež | tiež | also, too | cf04 | sk.cf04.not |
| ADV | už | už | already; (not) any more | cf04 | sk.cf04.go |
| ADV | treba | treba | it is necessary; one must, one should | cf05 | sk.cf05.must |
| ADV | odkiaľ | odkiaľ | where from | cf06 | sk.cf06.from |
| ADV | včera | včera | yesterday | cf08 | sk.cf08.i-read |
| ADV | zajtra | zajtra | tomorrow | cf09 | sk.cf09.will |
| ADV | málo | málo | few, little, not much | cf10 | sk.cf10.very |
| ADV | preto | preto | so, therefore, that is why | cf10 | sk.cf10.so-only |
| ADV | tak | tak | so, thus; then | cf10 | sk.cf10.so-only |
| ADV | trochu | trochu | a little, a bit | cf10 | sk.cf10.very |
| ADV | veľa | veľa | many, much, a lot (of) | cf10 | sk.cf10.very |
| ADV | veľmi | veľmi | very; very much | cf10 | sk.cf10.very |
| ADV | viac | viac | more | cf10 | sk.cf10.very |
| ADV | koľko | koľko | how much, how many | cf11 | sk.cf11.five |
| ADV | nikde | nikde | nowhere (with ne- on the verb) | cf11 | sk.cf11.nobody |
| ADV | nikdy | nikdy | never (with ne- on the verb: nikdy nejem) | cf11 | sk.cf11.nobody |
| ADV | všade | všade | everywhere | cf11 | sk.cf11.which |
| ADV | dnes | dnes | today | cf12 | sk.cf12.when |
| ADV | kedy | kedy | when | cf12 | sk.cf12.when |
| ADV | možno | možno | maybe, perhaps | cf12 | sk.cf12.here |
| ADV | niekedy | niekedy | sometimes | cf12 | sk.cf12.when |
| ADV | potom | potom | then, afterwards | cf12 | sk.cf12.when |
| ADV | sem | sem | here (where to) | cf12 | sk.cf12.here |
| ADV | teraz | teraz | now | cf12 | sk.cf12.when |
| ADV | vždy | vždy | always | cf12 | sk.cf12.when |
| bound | 1pl | (unwritten) | we: the present's (and the future's) ending | cf01 | sk.cf01.we-they |
| bound | 1sg | (unwritten) | I: the present's (and the future's) ending | cf01 | sk.cf01.i-you |
| bound | 2pl | (unwritten) | you (vy): the present's (and the future's) ending | cf01 | sk.cf01.we-they |
| bound | 2sg | (unwritten) | you (ty): the present's (and the future's) ending | cf01 | sk.cf01.i-you |
| bound | 3pl | (unwritten) | they: the present's (and the future's) ending | cf01 | sk.cf01.we-they |
| bound | 3sg | (unwritten) | he, she, it: the present's (and the future's) ending | cf01 | sk.cf01.he-she |
| bound | nom.sg | (unwritten) | the subject (nominative), one: its ending | cf01 | sk.cf01.i-you |
| bound | pres | (unwritten) | the present: no ending of its own (robím, robíš) | cf01 | sk.cf01.i-you |
| bound | fem | (unwritten) | feminine: no ending of its own (pekná žena) | cf02 | sk.cf02.this |
| bound | inan | (unwritten) | of a masculine thing: no ending of its own (dobrý dom) | cf02 | sk.cf02.this |
| bound | masc | (unwritten) | masculine: no ending of its own (pekný dom) | cf02 | sk.cf02.this |
| bound | neut | (unwritten) | neuter: no ending of its own (pekné mesto) | cf02 | sk.cf02.this |
| bound | acc.sg | (unwritten) | the object (accusative), one: its ending | cf03 | sk.cf03.have |
| bound | anim | (unwritten) | of a man or a male animal: no ending of its own (dobrého brata) | cf03 | sk.cf03.my-your |
| bound | neg | (unwritten) | ne-: not (nerobím) | cf03 | sk.cf03.not-have |
| bound | inf | (unwritten) | the infinitive: to … (robiť), as the verb is cited | cf05 | sk.cf05.want |
| bound | dat.sg | (unwritten) | to, for (dative), one: its ending | cf06 | sk.cf06.to |
| bound | gen.sg | (unwritten) | of (genitive), one: its ending | cf06 | sk.cf06.to |
| bound | loc.sg | (unwritten) | after v, na, o, po, pri (locative), one: its ending | cf06 | sk.cf06.in-on |
| bound | ins.sg | (unwritten) | with, by (instrumental), one: its ending | cf07 | sk.cf07.with |
| bound | pst.f | (unwritten) | the past (a woman, or a feminine word: -la) | cf08 | sk.cf08.i-was |
| bound | pst.m | (unwritten) | the past (a man, or a masculine word: -l) | cf08 | sk.cf08.i-was |
| bound | pst.n | (unwritten) | the past (a neuter word: -lo) | cf08 | sk.cf08.he-was |
| bound | pst.pl | (unwritten) | the past (several: -li) | cf08 | sk.cf08.i-was |
| bound | cnd | (unwritten) | would (the conditional): by | cf09 | sk.cf09.would |
| bound | fut | (unwritten) | will (the future of byť and ísť): budem, pôjdem | cf09 | sk.cf09.will |
| bound | imp.1pl | (unwritten) | let's | cf09 | sk.cf09.commands |
| bound | imp.2pl | (unwritten) | a command to several, or politely (vy) | cf09 | sk.cf09.commands |
| bound | imp.2sg | (unwritten) | a command to one person (ty) | cf09 | sk.cf09.commands |
| bound | cmp | (unwritten) | -ší, -ejší: more, -er (the comparative) | cf10 | sk.cf10.bigger |
| bound | sup | (unwritten) | naj- … -ší: most, -est (the superlative) | cf10 | sk.cf10.best |
| bound | acc.pl | (unwritten) | the object (accusative), more than one: its ending | cf11 | sk.cf11.one-two |
| bound | gen.pl | (unwritten) | of (genitive), more than one: its ending | cf11 | sk.cf11.five |
| bound | nom.pl | (unwritten) | the subject (nominative), more than one: its ending | cf11 | sk.cf11.one-two |
| bound | dat.pl | (unwritten) | to, for (dative), more than one: its ending | cf12 | sk.cf12.plural |
| bound | ins.pl | (unwritten) | with, by (instrumental), more than one: its ending | cf12 | sk.cf12.plural |
| bound | loc.pl | (unwritten) | after v, na, o, po, pri (locative), more than one: its ending | cf12 | sk.cf12.plural |
| bound | pass | (unwritten) | -ný: the passive participle (napísaný) | cf12 | sk.cf12.si |

162 closed lexemes.
