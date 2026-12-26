# Cuban Spanish (es): the closed classes, and the closed-first track that teaches them

- Status: drafted 2026-12-01 for [ADR 0162](../adr/0162-tracks.md) (tracks); every line REVIEW.
- Sources: none cited. The reference library holds no grammar of present-day Spanish (only Lloyd's historical one), so
  the inventory follows the course's own lexicon and packages/katantra/languages/es/notes/rules.md, and the units follow the main track's
  conventions (courses/es/README.md: Cuban forms canonical, pan-Hispanic ones accepted). A grammar to check it against
  (Butt & Benjamin's, for one) would be welcome. Every sentence is drafted by an LLM and awaits a native reader.

## What counts as closed

`packages/katantra/languages/es/language.yaml`'s `closed` (read by the compiler's `Language.is_closed`):

- every lexeme of the parts of speech ADP, AUX, CCONJ, DET, NUM, PART, PRON and SCONJ;
- every bound lexeme (gender and number, the tenses and moods, the persons, the infinitive, gerund and participle, the
  command and its negative) but 2pl, Spain's vosotros ending, which a Cuban course does not teach (`except`);
- the words counted with them as the other courses' are: tener and the verbs that take an infinitive (ir a, poder,
  querer, saber, deber, tener que), hay, gustar, hacer, the pronominal adverbs (dónde, donde, cuándo, cómo, aquí, ahí,
  allá, así, cerca, lejos) and the words of time, degree and focus (ahora, antes, después, entonces, hoy, mañana, ayer,
  anoche, pronto, temprano, tarde, siempre, nunca, ya, todavía, también, tampoco, no, muy, más, menos, tan, bien, mal).

## The track

`courses/es/course.yaml` `tracks: [closed-first]`: thirteen units of its own (`courses/es/units/cf01.yaml` …
`cf13.yaml`), 53 lessons and 298 sentences, no stories. First written by a generator (`gen.py` and one spec per
unit, asking @nabu/core for every token's lexical form and its spelling), which was never kept in the reference library
(`nabu/notes/es/closed` holds only a note): the units are the source since 2026-12-15 (#106, #107), edited directly.
Its tokens list their lexemes with no surfaces, as the main track's do; a pronoun chooses its values
(`ustedes@Plur`), `^N` marks a token as word N of a phrase lexeme (`por-favor^0 por-favor^1`), `~` keeps a capital
inside a sentence (`~el*+fem+sg habana`: La Habana), and ¿ and ¡ join the word after them.

| Unit | What it teaches |
|---|---|
| cf01 | the subject pronouns; ser's present; y, no |
| cf02 | el, la, los, las; un, una, unos; este, ese, esto, eso; qué, quién; dónde, aquí, ahí, allá; estar; hay |
| cf03 | mi, tu, su, nuestro; de, del; tener; con, sin, para; mí, ti |
| cf04 | the present of -ar, -er and -ir verbs in every person; también, tampoco, pero, o, ni; en |
| cf05 | querer, poder, saber, deber, tener que, ir a with the infinitive; bien, mal, muy, mucho, poco, más, menos, tan |
| cf06 | ir, venir; a, al, a dónde; de, desde, hasta; en, sobre, entre, hacia; por, durante; cerca, lejos |
| cf07 | me, te, lo, la, los, las, le, les, nos; se with llamarse; gustar; conmigo, contigo; cómo |
| cf08 | cuándo, cuánto, cuál, por qué; porque, que, si, cuando, mientras, aunque; que after a comparative, como, lo que, quien, donde, el cual |
| cf09 | the preterite; fui, fue, tuve, hice; ayer, anoche, ya, todavía; nada |
| cf10 | the imperfect, the future and the conditional (era, sería: the person left out); antes, siempre, nunca, después, ahora, pronto, temprano, tarde, hoy, entonces |
| cf11 | the command and its negative; the present subjunctive (que venga, ojalá); the past subjunctive after si; estar with the gerund; haber with the participle |
| cf12 | algo, alguien, nadie; alguno, ninguno; cada, todo, otro, mismo; sino, pues, así; se for people in general; a pesar de |
| cf13 | the numbers |

Then the vocabulary phase (`phase: vocabulary` from `cv01.yaml`): eight units, 25 lessons and 130 sentences over the
main track's words and family (greetings and the family; Marisol's flat; Sunday lunch at Abuela's; the neighbourhood
and the bus; a day in the week; shopping for Abuela's birthday; Abuelo at the clinic; Daniel's trip to Havana), each
with a short drafted story.

The open words the closed phase needs (the compiler's `track.open-lexeme` list): cubano, hermano, casa, libro, nuevo,
agua, café, leche, arroz, abuelo, Marisol, Pepe, español, inglés, Cuba, Miami, hablar, comer, vivir, estudiar,
trabajar, caminar, llamar, ver, dar, escribir, llamarse, costar, creer, llegar, ayudar, llover, viajar, parque,
playa, mesa, lunes, viernes, noche, día, semana, familia, hambre, dinero, hombre, hijo, niño, fiesta, calor, amigo,
primo, hora, año, dólar, peso; alto, bueno, mejor; por favor, gracias, sí, ojalá.

## Changes to the lexicon it needed

- 17 new lexemes: algo, alguien, nadie (pronouns); conmigo, contigo (pronouns: with me, with you); alguno and
  ninguno (determiners, with algún and ningún before a noun as bueno's buen), cada, mismo; tampoco (an adverb); sino
  (a conjunction), pues; sobre, entre, hacia, durante (prepositions); Holguín (a name, Yasiel's city).

## Not taught yet

- Spain's vosotros and its ending (2pl), on purpose; mío, tuyo (the long possessives: Esos libros son míos); aquel;
  the -ísimo superlative; the future perfect and the pluperfect; a clitic joined to an infinitive or a command
  (dámelo, ayudarme: the sentences put the clitic before the verb, me podrías ayudar).

## The inventory

| Class | Lexeme | Written | Gloss | Unit | Lesson |
|---|---|---|---|---|---|
| PRON | ella | ella | she; her | cf01 | es.cf01.he-she |
| PRON | ellas | ellas | they (all women) | cf01 | es.cf01.nosotras |
| PRON | ellos | ellos | they | cf01 | es.cf01.we-they |
| PRON | nosotras | nosotras | we (all women) | cf01 | es.cf01.nosotras |
| PRON | nosotros | nosotros | we | cf01 | es.cf01.we-they |
| PRON | tú | tú | you (familiar) | cf01 | es.cf01.i-you |
| PRON | usted | usted | you (polite) | cf01 | es.cf01.he-she |
| PRON | ustedes | ustedes | you (plural) | cf01 | es.cf01.we-they |
| PRON | yo | yo | I | cf01 | es.cf01.i-you |
| PRON | él | él | he; him | cf01 | es.cf01.he-she |
| PRON | quién | quién | who | cf02 | es.cf02.who-where |
| PRON | qué | qué | what; how (¡qué…!) | cf02 | es.cf02.this-that |
| PRON | mí | mí | me (after a preposition: para mí, a mí) | cf03 | es.cf03.with-for |
| PRON | ti | ti | you (after a preposition: para ti, a ti) | cf03 | es.cf03.with-for |
| PRON | poco | poco | little; a little, a bit (un poco) | cf05 | es.cf05.very |
| PRON | conmigo | conmigo | with me | cf06 | es.cf06.go-to |
| PRON | contigo | contigo | with you (tú) | cf07 | es.cf07.self-with |
| PRON | le | le | (to) him; (to) her; (to) you (usted); les: (to) them, (to) you all | cf07 | es.cf07.to-him |
| PRON | lo | lo | him; it (la: her, it; los, las: them) | cf07 | es.cf07.him-her |
| PRON | me | me | me; myself | cf07 | es.cf07.me-you |
| PRON | nos | nos | us; ourselves; each other | cf07 | es.cf07.me-you |
| PRON | se | se | himself, herself, yourself (usted), themselves | cf07 | es.cf07.self-with |
| PRON | te | te | you; yourself (tú) | cf07 | es.cf07.me-you |
| PRON | cual | cual | which; who (relative: el cual, la cual) | cf08 | es.cf08.who-which |
| PRON | cuál | cuál | which; what (¿cuál es…?) | cf08 | es.cf08.when-how |
| PRON | lo-que | lo que | what; the thing that (lo que quiero: what I want) | cf08 | es.cf08.who-which |
| PRON | quien | quien | who; whom (relative: la tía con quien vivo) | cf08 | es.cf08.who-which |
| PRON | nada | nada | nothing; (not) anything | cf09 | es.cf09.had-did |
| PRON | algo | algo | something; anything (in questions) | cf12 | es.cf12.some |
| PRON | alguien | alguien | someone; anyone (in questions) | cf12 | es.cf12.some |
| PRON | nadie | nadie | nobody; no one; (not) anyone | cf12 | es.cf12.some |
| PRON | se.impersonal | se | one; you (impersonal se: se pica, you chop) | cf12 | es.cf12.but-so |
| DET | mi | mi | my | cf01 | es.cf01.he-she |
| DET | el | el | the | cf02 | es.cf02.the-a |
| DET | ese | ese | that | cf02 | es.cf02.this-that |
| DET | este | este | this | cf02 | es.cf02.this-that |
| DET | un | un | a; an; some | cf02 | es.cf02.the-a |
| DET | nuestro | nuestro | our | cf03 | es.cf03.my-your |
| DET | su | su | his; her; its; their; your (usted, ustedes) | cf03 | es.cf03.my-your |
| DET | tu | tu | your (tú) | cf03 | es.cf03.my-your |
| DET | mucho | mucho | a lot; much; many | cf05 | es.cf05.very |
| DET | cuánto | cuánto | how much; how many | cf08 | es.cf08.when-how |
| DET | alguno | alguno | some; any | cf12 | es.cf12.any |
| DET | cada | cada | each; every | cf12 | es.cf12.every |
| DET | mismo | mismo | same; (my)self | cf12 | es.cf12.every |
| DET | ninguno | ninguno | no; none; (not) any | cf12 | es.cf12.any |
| DET | otro | otro | other; another | cf12 | es.cf12.every |
| DET | todo | todo | all; every; everything; everyone (todos) | cf12 | es.cf12.every |
| ADP | con | con | with | cf03 | es.cf03.with-for |
| ADP | de | de | of; from | cf03 | es.cf03.of |
| ADP | del | del | of the; from the (de + el) | cf03 | es.cf03.of |
| ADP | para | para | for; to, in order to | cf03 | es.cf03.with-for |
| ADP | sin | sin | without | cf03 | es.cf03.with-for |
| ADP | en | en | in; on; at | cf04 | es.cf04.eat-live |
| ADP | a | a | to; at | cf05 | es.cf05.must |
| ADP | al | al | to the; at the (a + el) | cf06 | es.cf06.go-to |
| ADP | desde | desde | from; since | cf06 | es.cf06.from-to |
| ADP | durante | durante | during; for (a time) | cf06 | es.cf06.by-for |
| ADP | entre | entre | between; among | cf06 | es.cf06.where |
| ADP | hacia | hacia | toward; towards | cf06 | es.cf06.where |
| ADP | hasta | hasta | until; as far as; up to; even | cf06 | es.cf06.from-to |
| ADP | por | por | by; through; for (por la mañana: in the morning) | cf06 | es.cf06.by-for |
| ADP | sobre | sobre | on; about | cf06 | es.cf06.where |
| ADP | a-pesar-de | a pesar de | despite; in spite of (a pesar de que: even though) | cf12 | es.cf12.but-so |
| CCONJ | y | y | and | cf01 | es.cf01.we-they |
| CCONJ | ni | ni | neither; nor; not even (ni… ni…: neither… nor…) | cf04 | es.cf04.also |
| CCONJ | o | o | or | cf04 | es.cf04.also |
| CCONJ | pero | pero | but | cf04 | es.cf04.also |
| CCONJ | sino | sino | but (rather) | cf12 | es.cf12.but-so |
| SCONJ | aunque | aunque | although; even though; even if | cf08 | es.cf08.that-if |
| SCONJ | como.like | como | like; as | cf08 | es.cf08.who-which |
| SCONJ | cuando | cuando | when (not asking) | cf08 | es.cf08.that-if |
| SCONJ | mientras | mientras | while | cf08 | es.cf08.that-if |
| SCONJ | porque | porque | because | cf08 | es.cf08.why |
| SCONJ | que | que | that; which; who | cf08 | es.cf08.that-if |
| SCONJ | que.than | que | than (más… que) | cf08 | es.cf08.who-which |
| SCONJ | si | si | if | cf08 | es.cf08.that-if |
| SCONJ | pues | pues | well; then; so | cf12 | es.cf12.but-so |
| NUM | cien | cien | a hundred; one hundred | cf13 | es.cf13.hundreds |
| NUM | cinco | cinco | five | cf13 | es.cf13.one-ten |
| NUM | cincuenta | cincuenta | fifty | cf13 | es.cf13.tens |
| NUM | cuatro | cuatro | four | cf13 | es.cf13.one-ten |
| NUM | diecinueve | diecinueve | nineteen | cf13 | es.cf13.teens |
| NUM | diez | diez | ten | cf13 | es.cf13.one-ten |
| NUM | doce | doce | twelve | cf13 | es.cf13.teens |
| NUM | dos | dos | two | cf13 | es.cf13.one-ten |
| NUM | mil | mil | thousand | cf13 | es.cf13.hundreds |
| NUM | noventa | noventa | ninety | cf13 | es.cf13.tens |
| NUM | nueve | nueve | nine | cf13 | es.cf13.one-ten |
| NUM | ochenta | ochenta | eighty | cf13 | es.cf13.tens |
| NUM | ocho | ocho | eight | cf13 | es.cf13.one-ten |
| NUM | quince | quince | fifteen | cf13 | es.cf13.teens |
| NUM | seis | seis | six | cf13 | es.cf13.one-ten |
| NUM | sesenta | sesenta | sixty; los (años) sesenta: the sixties | cf13 | es.cf13.tens |
| NUM | setenta | setenta | seventy | cf13 | es.cf13.tens |
| NUM | siete | siete | seven | cf13 | es.cf13.one-ten |
| NUM | treinta | treinta | thirty | cf13 | es.cf13.tens |
| NUM | tres | tres | three | cf13 | es.cf13.one-ten |
| NUM | uno | uno | one | cf13 | es.cf13.one-ten |
| NUM | veinte | veinte | twenty | cf13 | es.cf13.teens |
| NUM | veinticuatro | veinticuatro | twenty-four | cf13 | es.cf13.teens |
| AUX | ser | ser | to be (who or what): soy Daniel | cf01 | es.cf01.i-you |
| AUX | estar | estar | to be (how or where): estoy bien | cf02 | es.cf02.who-where |
| AUX | haber | haber | to have (helper verb: he comido); there to be (va a haber) | cf11 | es.cf11.doing |
| VERB | hay | hay | there is; there are | cf02 | es.cf02.there-is |
| VERB | tener | tener | to have; tener … años: to be … years old | cf03 | es.cf03.have |
| VERB | deber | deber | should; must; to owe | cf05 | es.cf05.must |
| VERB | hacer | hacer | to do; to make | cf05 | es.cf05.must |
| VERB | ir | ir | to go | cf05 | es.cf05.must |
| VERB | poder | poder | can; to be able to | cf05 | es.cf05.can |
| VERB | querer | querer | to want; to love | cf05 | es.cf05.want |
| VERB | saber | saber | to know (a fact); to know how to | cf05 | es.cf05.can |
| VERB | tener-que | tener que | to have to (tener que + infinitive) | cf05 | es.cf05.must |
| VERB | gustar | gustar | to like (me gusta: I like) | cf07 | es.cf07.like |
| ADV | no | no | no; not | cf01 | es.cf01.not |
| ADV | ahí | ahí | there; over there | cf02 | es.cf02.who-where |
| ADV | allá | allá | there; over there | cf02 | es.cf02.who-where |
| ADV | aquí | aquí | here | cf02 | es.cf02.who-where |
| ADV | dónde | dónde | where | cf02 | es.cf02.who-where |
| ADV | también | también | also; too; as well | cf04 | es.cf04.also |
| ADV | tampoco | tampoco | not … either; neither | cf04 | es.cf04.also |
| ADV | bien | bien | well; good; fine | cf05 | es.cf05.very |
| ADV | mal | mal | badly; ill; unwell | cf05 | es.cf05.very |
| ADV | menos | menos | less; fewer; least | cf05 | es.cf05.very |
| ADV | muy | muy | very | cf05 | es.cf05.very |
| ADV | más | más | more; most; plus | cf05 | es.cf05.very |
| ADV | tan | tan | as; so | cf05 | es.cf05.very |
| ADV | cerca | cerca | near; close; nearby | cf06 | es.cf06.where |
| ADV | lejos | lejos | far; far away | cf06 | es.cf06.where |
| ADV | cómo | cómo | how | cf07 | es.cf07.self-with |
| ADV | mañana | mañana | morning; tomorrow | cf07 | es.cf07.me-you |
| ADV | cuándo | cuándo | when | cf08 | es.cf08.when-how |
| ADV | donde | donde | where (not asking): la casa donde vivo | cf08 | es.cf08.who-which |
| ADV | anoche | anoche | last night | cf09 | es.cf09.went |
| ADV | ayer | ayer | yesterday | cf09 | es.cf09.yesterday |
| ADV | todavía | todavía | still; todavía no: not yet | cf09 | es.cf09.already |
| ADV | ya | ya | already; now; ya no: not anymore | cf09 | es.cf09.already |
| ADV | ahora | ahora | now | cf10 | es.cf10.will |
| ADV | antes | antes | before; in the old days | cf10 | es.cf10.used-to |
| ADV | después | después | after; afterwards; then; later | cf10 | es.cf10.will |
| ADV | entonces | entonces | then; so | cf10 | es.cf10.would |
| ADV | hoy | hoy | today | cf10 | es.cf10.would |
| ADV | nunca | nunca | never | cf10 | es.cf10.used-to |
| ADV | pronto | pronto | soon | cf10 | es.cf10.will |
| ADV | siempre | siempre | always | cf10 | es.cf10.used-to |
| ADV | tarde | tarde | afternoon; evening; late | cf10 | es.cf10.would |
| ADV | temprano | temprano | early | cf10 | es.cf10.will |
| ADV | así | así | like this; like that; so | cf12 | es.cf12.but-so |
| bound | 1pl | (unwritten) | we (nosotros): the verb's ending | cf01 | es.cf01.we-they |
| bound | 1sg | (unwritten) | I (yo): the verb's ending | cf01 | es.cf01.i-you |
| bound | 2sg | (unwritten) | you (tú): the verb's ending | cf01 | es.cf01.i-you |
| bound | 3pl | (unwritten) | they, you all (ellos, ustedes): the verb's ending | cf01 | es.cf01.we-they |
| bound | 3sg | (unwritten) | he, she, it, you (usted): the verb's ending | cf01 | es.cf01.he-she |
| bound | fem | (unwritten) | feminine: -a (buena, la, una, cubana) | cf01 | es.cf01.i-you |
| bound | masc | (unwritten) | masculine: no ending of its own (bueno, el, un, cubano) | cf01 | es.cf01.i-you |
| bound | pl | (unwritten) | plural: -s, -es (casas, mujeres, cubanos) | cf01 | es.cf01.we-they |
| bound | pres | (unwritten) | the present: no ending of its own (hablo, hablas) | cf01 | es.cf01.i-you |
| bound | sg | (unwritten) | singular: one (casa, buena) | cf01 | es.cf01.i-you |
| bound | neut | (unwritten) | neuter: esto, eso (no noun: this, that) | cf02 | es.cf02.this-that |
| bound | inf | (unwritten) | the infinitive: to … (hablar), as the verb is cited | cf05 | es.cf05.want |
| bound | pret | (unwritten) | the past (preterite): hablé, comí | cf09 | es.cf09.yesterday |
| bound | cond | (unwritten) | the conditional: would (hablaría, podría) | cf10 | es.cf10.would |
| bound | fut | (unwritten) | the future: will (hablaré, comerá) | cf10 | es.cf10.will |
| bound | impf | (unwritten) | the imperfect: was …ing, used to (hablaba, comía) | cf10 | es.cf10.used-to |
| bound | sg.verb | (unwritten) | one person, I or he, she or you (usted): the verb's ending | cf10 | es.cf10.used-to |
| bound | ger | (unwritten) | the gerund: -ando, -iendo (estoy trabajando) | cf11 | es.cf11.doing |
| bound | imp | (unwritten) | a command (¡habla!, ¡hable!) | cf11 | es.cf11.commands |
| bound | neg | (unwritten) | a command not to (¡no hables!): the subjunctive's ending | cf11 | es.cf11.commands |
| bound | part | (unwritten) | the past participle: -ado, -ido (hablado, comido) | cf11 | es.cf11.doing |
| bound | subj | (unwritten) | the present subjunctive (que hable, que coma) | cf11 | es.cf11.wish |
| bound | subj.impf | (unwritten) | the imperfect subjunctive (si hablara, si tuviera) | cf11 | es.cf11.if |

169 closed lexemes.
