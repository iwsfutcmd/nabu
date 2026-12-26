# Rules in a lexicon: Spanish (es), stages 1 to 4 as built (2026-11-25)

es went through docs/rules-design.md's stages 1 to 4 as apc did, and its section 7 item 6 (6a and the listed
forms and pruning of 6b): lexical forms and their spelling, the verbs' and the nominals' rules, every token of
the course accounted for, the pinned copies pruned, the bundle's paradigms. Not done: the label `regularised`
(stage 6b) and the built-word card (stage 5). Every rule, class and listed form is REVIEW (`llm:` statements,
status draft) until the owner signs it off.

## Counts

- **Tokens checked: 11,152** (every token of every part of speech, sentences and story lines): 9,863 given by
  the rules (2,095 through a rule's steps, 7,768 in their citation cell or a cell no exponent changes), 1,261 by
  a listed form of the lexeme (1,155 whole forms, 106 stems), 28 by a pinned form (the phrase tener que); **none
  unaccounted.** The compile is clean: 0 errors, 0 warnings, one `form.rule-debt` info (7 pinned forms on 2
  lexemes). `form.projection` is at zero (724 spellings checked: 721 lemmas, 3 allomorphs).
- **Lexical forms: 721,** every lexeme's: its spelling (the notation is the orthography), but a reflexive verb's
  (21), which stores its citation's se after a boundary (`levantar+se`).
- **Listed: 190** forms on 28 lexemes: 111 whole forms (ser, ir, irse, estar, haber, dar, saber's sé, hay's
  había and habrá, don's doña, decir's di, poder's pudiendo, ir's yendo) and 79 stems (the
  strong pasts, the short futures, the irregular participles, the suppletive subjunctives vay-, se-, sep-, hay-,
  ver's ve-).
- **Pinned: 0.** palma-real went on 2026-12-05: a listed item whose form is its parts', `form: {parts: [palma, real],
  inflects: palma, agrees: [real]}`, real a new adjective (royal) that no token writes alone, palma-real feminine
  (`feats`, as palma). Each token is one word of it and lists its number: palmas is palma-real + pl, reales
  palma-real + pl. A part that `agrees` (a new key of ListedParts, general) takes the phrase's own values for what its
  category requires (real: palma's feminine), and in a cell the inflecting part's (palmas reales, never palmas real). tener-que's six pinned cells went on 2026-12-04 (the owner): tener que is a listed item whose form
  is its parts' (ADR 0145), `form: {parts: [tener, que], inflects: tener}`. Its meaning (must) is listed, not its
  parts'; its forms are tener's own (tienes que, tuvo que by tener's listed stem tuv-). A token is one word of it,
  as before (tienes: tener-que + pres + 2sg; que: tener-que alone): core's `realiseToken` takes the word's part in
  the phrase's place, merged with the token's other lexemes where it is the part that inflects
  (conformance/realise-es.json, `tener-que/*`). hay que and darse cuenta can follow it.
- **Pruned: 813** of the 835 pinned forms (`nabu forms prune ../packages/katantra/languages/es`); 4 became listed (el's three, don's
  doña; el's three are rules since 2026-12-03, below); 7 were given a `form` (the phrases); 11 were removed by hand with the course change below (each pinned,
  as a cell's spelling, what a token wrote with its pronoun: cómelos as comer's tú command, écha as echar's).
- **Classes: 11** (`classes` in language.yaml, 71 memberships): e-ie 11, o-ue 16, u-ue 1, e-i 4, hiatus 1, go 10,
  zco 5, strong 12, short-imperative 5 (verbs); short-masculine 4, article 2 (DET); comparative 3 (ADJ); stressed-a 4
  (NOUN).
- **The article** (the owner, 2026-12-03): el is short-masculine, its stem l- before its gender's ending (the
  allomorph `before: {startsIn: '[ao]'}`): la, los, las are rules, not listed forms (631 tokens). Before a
  feminine singular noun of the class stressed-a (agua, alma, ave, hambre) the feminine has no ending after el and
  un (class article): el agua, un alma, and those tokens are Fem, as UD has them. REVIEW.
- **Vectors:** conformance/realise-es.json, 198, one per branch of every rule (146 from a token of the course,
  its form spelled as the course writes it; 52 from a paradigm cell where no token takes the branch, each
  spelling written by hand and noted so); conformance/realise-es-engine.json, 8 on zz (the engine changes);
  conformance/spell-es.json, 12. Both harnesses pass (TS 1,475).

## Lexical forms and spelling (stage 1)

- `notation` names no vowel signs (an alphabet's vowels are letters; the shared schema change), only sets: C a
  consonant letter (y with them, as the plural counts it), NGQ one other than g and q (after which u is no
  vowel), V the vowel of an ending after a stressed stem (a e o), U an unaccented vowel, AV any vowel.
- es-Latn/standard's `spell` is the identity, boundaries dropped, with two word-whole rules: agro and tele, the
  clipped words the course writes for agromercado and televisión (`spelled: [agromercado, agro]`), are free
  spellings of the lemma (`alternatives`, id `clipped`; read only by the compiler). REVIEW: a clipping is a word of
  its own, arguably a lexeme or a listed form; no form can say "this cell, another spelling" today.
- A reflexive verb's form is `levantar+se`: spelled `levantarse` (its lemma); the rules read `levantar` (engine
  change 1) and `rule:es-reflexive` drops `+se` before an ending or a joined pronoun (me levanto; mudarme).

## Rules named, on two words (#47, 2026-12-18)

Every rewrite has a branch (es-reflexive `apart`, es-stem `drop`, es-oy `oy`, es-short-imperative `drop`,
es-final-vowel `gender`, es-zco `zc`; 151 steps of conformance/realise-es.json say so), and language.yaml `rules[]`
names all 17 and their branches for the gate's feedback (core `gateNames`). REVIEW, every name.

Atoms on fewer than two lesson words went from 19 to 6 on main and from 21 to 6 on closed-first (`nabu parity`). 51 lesson
lines (`llm:claude@es-atoms-v1`, draft) write a second host. Five lexemes are new: recoger (recojo, g → j), seguir
(sigo, gu → g), incluir (incluye, y), enviar (envío, class hiatus) and reírse (se rio, two i's are one). Closed-first
also teaches nine of main's words in its vocabulary units: ají, sacar, decir, leer, vez, dormirse, pedir, traer, caerse.
The six left are each one verb by nature: estar's -oy, -á and -é (dar's doy and dé are listed forms), jugar's ue,
hacer's haz, and oír's y (oyes) on main or ver's monosyllable on closed-first. The class-chosen atoms (18 and 24) are
untouched: most are cells the course never writes (1sg and 3sg in the imperfect, where it writes `sg.verb`) or hay's
persons.

## A second word for every atom (#213, 2026-12-19)

The owner's ruling: an atom written on one lesson word by nature gets a second word where the language has one. Atoms
on fewer than two lesson words went from 2 (and 12 class-chosen) to 2 (and 0) on main and from 2 (and 18) to 1 (and 0)
on closed-first (`nabu parity`). About 70 lesson lines (`llm:claude@es-gates-v1`, draft) write them.

- **oy**: dar joins estar's class (`classes: [oy]`), and its listed doy is gone (#213's option 2, chosen over a new
  verb: it lists one form less, as "Irregulars to a minimum" asks). voy stays listed (ir's stem is not its
  infinitive's), and so does dé (its accent is diacritic, not end stress).
- **monosyllable**: criar's crie and crio (the Ortografía 2010) take the rule's new é branch beside í and ó
  (conformance/realise-es.json `monosyllable-ie`, `-io`).
- New lexemes, each a second host: caer, criar, deshacer (haz's short imperative, beside hacer: deshaz), distinguir,
  ducharse, escoger, imagen, maní, servir, sonreír, traducir (zco beside conocer). Closed-first also teaches pensar,
  secar, morir, enviar and conocer, and writes hacer's haz ("Haz la maleta.").
- The class-chosen cells no lesson wrote (the imperfect subjunctive's 1pl, 2sg and 3pl; on closed-first the
  imperfect's and future's 3pl and 1pl) have lines of their own. 1sg and 3sg lose the allomorphs no word can take:
  where I and he or she are said alike (imperfect, conditional, both subjunctives but 3sg's present, which Dios te
  bendiga writes) the verb takes `sg.verb`.

What stays its lexeme's own, asked by the gate on that word as fa's budan is: estar's end stress (`|a`, `|e`; closed,
no other verb stresses its endings so), jugar's u → ue (the only u-stem verb), and oír's y (oyes: on main no other -oír
verb is taught; desoír is not a learner's word). REVIEW, each.

## Irregulars to a minimum (2026-12-08)

Listed tokens (each orthography counted) 877 to **702**, none unaccounted; four classes, each REVIEW:

- **fut-dr** (tener, venir, poner, salir, valer): the infinitive's e or i is d before the future's and the
  conditional's endings (`rule:es-future-stem|dr`: tendré, vendría, saldrán); **fut-syncope** (poder, querer,
  saber, haber): its e drops (`|syncope`: podré, querría, sabrá, habrá). These are the NGLE's two kinds of short
  future; hacer and decir (haré, diré) stay listed: no rule gives them. Their listed stems (18 lines) are gone.
- **oy** (estar): the present's -o for I is -oy (`rule:es-oy`: estoy; dar's doy since #213). voy and soy are still
  listed: their stems are not their infinitives'.
- **end-stress** (estar): the present, the subjunctive and the commands stress the ending, so an ending of one vowel,
  alone or before s or n, is written with its accent (`rule:es-end-stress|a`, `|e`: estás, está, están, esté, estés,
  estén; estamos and estemos as any -ar verb). estar's twelve listed forms are gone; its listed tú negative (estés)
  with them, so its command cells follow the rule.

What stays listed is the floor (702 tokens): ser (378: soy, eres, es, somos, son, era, fue, sea: suppletive), ir and
irse (121: voy, va, iba, fue, vaya), haber's present (51: he, has, ha, hemos, han), don's doña (24), the strong pasts
and their subjunctives (hice, vino, dijo, supe, pudo, tuvo, quise, puso, dio: the stems are the words' own), hacer's
and decir's futures (5), the participles hecho, dicho, visto, vuelto (13), saber's sé (11), ver's veo, veíamos (9),
hay's había and habrá (14). A class for one verb would only list it under another name.

## The rules (stages 2 and 3)

Realisation rules, in order (the first whose `when` holds):

- `rule:es-participle` (VerbForm=Part, every verb): fem-sg -a, fem-pl -as, masc-pl -os, masc-sg -o. The -ad-, -id-
  is a rewrite of the infinitive's -ar, -er, -ir (below), so an irregular participle is a listed stem the same
  endings stand on (hech-o, hech-os) and blocking off gives a learner's hacido.
- `rule:es-strong-preterite` (class strong, Ind Past): 1sg -e, 2sg -iste, 3sg -o, 1pl -imos, 2pl -isteis, 3pl
  -ieron, on the listed stem (tuv-, estuv-, pud-, pus-, quis-, sup-, vin-, hiz-, dij-, traj-, anduv-, hub-).
- `rule:es-strong-subjunctive` (class strong, Sub Imp): sg -iera, 2sg -ieras, 1pl -iéramos, 2pl -ierais, 3pl -ieran:
  -iera whatever the infinitive (estuviera, anduviera), so -ar strong verbs need no listed forms here.
- `rule:es-ar`, `rule:es-er`, `rule:es-ir` (by the infinitive's ending, `ends`/`endsIn`; VerbForm Fin or Ger), one
  block each: pres-1sg…3pl, impf-sg (the course leaves the person out: era, hablaba), impf-2sg…3pl, pret-1sg…3pl,
  fut-1sg…3pl and cond-sg…3pl (on the whole infinitive), subj-sg, subj-2sg…3pl, subj-impf-sg…3pl, imp-2sg, imp-neg-2sg,
  imp-3sg, imp-3pl, imp-1pl, imp-neg (usted, where the course leaves the person out: no abra), ger. A cell with a
  value left out takes the exponent for the values it has (hablaría: cond-sg).
- `rule:es-impersonal` (a VERB no conjugation takes: hay): pres-3sg, the form itself; hay's other tenses are listed.
- Nominals (every cell but the citation's names a number): `rule:es-short-masculine` (class: este, ese, un: fem -a,
  neut -o, masc-pl -o, then pl -s), `rule:es-comparative` (class: mayor, mejor, peor: pl only), `rule:es-o` (fem -a,
  pl -s: bueno, hermano, lo, uno), `rule:es-or` (fem -a, pl -s: trabajadora, doctora), `rule:es-nominal` (the rest:
  pl -s; no feminine exponent, so a token's feminine is the word itself and a paradigm lists none for grande, mi,
  nosotros).

Rewrites, in order, each once over the whole form (`phonology`):

- `rule:es-reflexive`: `+se+` → `+`.
- `rule:es-participle|id`, `|ad`: the infinitive's -er/-ir/-ír → -id-, -ar → -ad- (id first: -ad- would leave
  esperar's er+ for it).
- `rule:es-stem`: the infinitive's ending goes before an ending in the finite cells but the future and conditional
  (Ind/Sub Pres, Past, Imp; the commands; the gerund); `|future`: oír's í loses its accent there (oiré).
- `rule:es-short-imperative` (class): the tú command drops its -e (ten, pon, ven, sal); `|z`: a final c is z (haz).
- `rule:es-go` (class), in the present and the commands, before an ending in a or o: `|g` after l or n (tengo,
  salgo), `|c` in place of c (hago, digo), `|ig` after a vowel (traigo, caigo, oigo). Not in the past (vino).
- `rule:es-stem-change` on a stressed stem (its last vowel before one to three consonants and a one-syllable
  ending, or a pronoun joined after one): `|e-ie`, `|o-ue`, `|u-ue`, `|e-i` (also a stem ending in its vowel: fríe;
  and gu: consigue), `|hiatus` (a stressed i or u written í ú: reúne).
- `rule:es-raising` (-ir verbs; e-i always): `|e-i`, `|o-u` before an unstressed a, ie, ié, ió (pidió, sintamos,
  durmiendo, consiguiéramos).
- `rule:es-zco` (class): c → zc before a or o (conozco, agradezca).
- `rule:es-plural` (cells with Number=Plur): `|same` (an unstressed last syllable in s or x: los jueves),
  `|es` (after d l j n r s x y z ch: ciudades, reyes; another consonant takes -s: shoppings), `|ies` (after a
  stressed í or ú: ajíes), `|accent-gain` (jóvenes, exámenes), `|accent-loss` (canciones, ingleses; países keeps it).
- `rule:es-final-vowel` (cells with a gender): a word's last vowel gives way to its ending (buena, esta, la).
- `rule:es-spelling`: `|c-qu` (-car: busqué), `|g-gu` (-gar: llegué, juegue), `|g-j` (-ger, -gir: cojo),
  `|gu-g` (-guir: consigo), `|z-c` (hice, felices, realicé).
- `rule:es-y`: `|uir` (construyo), `|oir` (oyes), `|i-y` (an unstressed i between vowels: leyó, cayó, oyendo,
  construyó).
- `rule:es-merge`: `|ii` (frió, frieron, friendo), `|j` (strong: dijeron, trajera, dijéramos).
- `rule:es-accent`: `|hiatus` (leímos, oído, freímos; fríe), `|monosyllable` (vi, vio, frio, crie: the Ortografía
  2010), `|enclitic` (a command's stressed vowel where a pronoun is joined: échale, díganme).

Listed (the language has no rule): ser, ir and irse (the same forms: irse is its own lexeme), haber's present,
dar (its past, dé, des; doy by `rule:es-oy` since #213), saber's sé, hay's había and habrá, the strong stems and hacer's and decir's futures
(har-, dir-; the other short futures are two classes since 2026-12-08, below), the
irregular participles (abiert-, dich-, escrit-, hech-, muert-, puest-, rot-, vist-, vuelt-, devuelt-, revuelt-),
decir's di, poder's pudiendo, ir's yendo, don's doña. Where a listed tú command (di, ve, sé,
está) or a listed usted negative (dé, esté: `{Mood: Imp, Number: Sing, Polarity: Neg}`) would also block the tú
negative (its cell has their values), the tú negative is listed too, though regular (dig-, vay-, se-; estés, des):
blocking reads only the values a cell has, and nothing says "not negative".

Paradigm audit (by hand, every verb in 47 cells, every noun's plural, every adjective's and determiner's four):
standard Spanish throughout; haber's commands (habe, haba) are nonsense but no AUX command cell ships.

## Engine and compiler changes (own commits, additive)

1. **A stored boundary ends what a rule's `ends`, `starts` and `endsIn` read** (realise.ts `conditionHolds`):
   `levantar+se` takes rule:es-ar. No lexicon stored a boundary before.
2. **A token's other words realised in their values** (realise.ts `realiseToken`): a lexeme beside the base that
   the token gives values, with no allomorph to choose, is realised in them (buscarlos: lo in the plural;
   agradecerles), its steps after the base's. No apc token gives such values. Vectors for both:
   conformance/realise-es-engine.json.
3. **The next word an allomorph reads is the one only a space stands before** (build.py `_token_sites`; forms.py
   `Site.following`): punctuation ends the phrase, so "Bueno, primo" has no buen. apc's bundle is byte for byte the
   same with 1-3 (built and compared).
4. conformance/spell.json's two error vectors that took es as the language with no notation now take en.

Picked from the coordinator's branch: fe8f0dd (a notation with no vowel signs, `rules: []`), a7ea75a (`unmarked`)
and, so that a7ea75a applies, cfc8b80 (`stemmed`), which es does not use: Spanish's conjugation is read off the
infinitive (`ends`), so its form stays the infinitive and rewrites drop the ending. a7ea75a's test is kept, the uz
test beside it in that file (from a commit not picked) left out. packages/core/test/lexicon-data.test.ts now takes
"a lexeme with a pinned form" as one with a form whose status is pinned (es's forms are listed now).

## Course changes (the owner should see these)

Twelve imperative tokens wrote a pronoun their annotation did not name (the course's échale and échalo do, as
courses/es/README.md says a token that writes several lexemes must). Each now lists its verb (`base: true`, the
surface it writes of it) and the pronoun; text, accept sets, readings and clips are untouched; each pronoun is
introduced earlier (lexeme:me and te by es.u01.me-llamo, le by es.u11.el-mensaje, lo by es.u13.la-maquina).
Their `n` and `head` (which count a form's lexemes) are renumbered after the added lexeme. Two also had the wrong
number (an ustedes command, -n, annotated Sing): set to Plur.

| file:line | item | before | after |
|---|---|---|---|
| u14-la-cocina-cubana.yaml:412 | s.u14.34 | cómelos: comer | comer (cóme) + lo `{Number: Plur}` (los) |
| u21-los-consejos.yaml:439 | s.u21.36 | Cuídate: cuidarse; pórtate: portarse | cuidarse (Cuída) + te; portarse (pórta) + te |
| u21-los-consejos.yaml:638 | es.story.u21 | the same two | the same two |
| u23-refranes.yaml:304 | s.u23.25 | Dime: decir | decir (Di) + me |
| u23-refranes.yaml:340 | s.u23.28 | Pásame: pasar | pasar (Pása) + me |
| u23-refranes.yaml:420 | s.u23.34 | tírame: tirar | tirar (tíra) + me |
| u28-si-pudiera.yaml:75 | s.u28.5 | llámenme: llamar `{Imp, Sing, 3}` | llamar (llámen) `{Imp, Plur, 3}` + me |
| u28-si-pudiera.yaml:474 | es.story.u28 | Díganme: decir `{Imp, Sing, 3}` | decir (Dígan) `{Imp, Plur, 3}` + me |
| u29-quien-soy.yaml:434 | es.story.u29 | Dale: dar | dar (Da) + le |
| u29-quien-soy.yaml:487 | es.story.u29 | Espérate: esperar | esperar (Espéra) + te |

What a learner sees of them: a tap glosses the pronoun too; the sentences' parts gain the pronoun (already
taught); the two plurals' feature value is Number=Plur (the label, "command, usted or ustedes", is the same).

## What the course disagrees with, and questions for the owner

- **hay** is a lexeme of its own (haber's impersonal), cited in the present's third person singular, its tokens `pres`
  + `3sg` since issue #106 (it was annotated `{VerbForm: Inf}`); its other tenses (había, habrá) are listed forms of
  hay. Whether it should be haber's impersonal cells instead stays open.
  Since #368 (the owner, 2026-12-20: a defective paradigm) it states the cells it has (`cells`, lexicon schema; core
  `realise` refuses a word in any other cell as no-rule, complete or not): the third person singular, and the cells its
  stored forms stand in (había). So the empty endings 1sg, 2sg, 2pl, 1pl, 3pl and sg.verb had after a bare VERB (hay's
  alone) wrote no word and are gone; only 3sg's stays. REVIEW.
- **el alma, el ave**: annotated Fem since 2026-12-03 (the article, above), as UD has them.
- **agro, tele** (above): clippings as free spellings, or lexemes, or listed forms?
- **freír's participle** is the regular freído; frito (the commoner) is not listed. **ajíes** (-es after a stressed
  í or ú, as the lexeme's note has it; the RAE also takes ajís, and menú takes only -s). **shoppings,
  espanglishs**: a loan's consonant takes -s.
- **gran, buen, primer** are allomorphs before a noun (`before: {pos: NOUN}`): the rule reads the next word, not
  the noun phrase (a predicate or a vocative noun after a comma is no context: compiler change 3).
- **Regularised forms** (blocking off) ship for 64 lexemes: penso, tenió, hacido, abrido, conoco, dormo, mayora,
  estes, unes are a learner's over-regularisations; the suppletive verbs' are nonsense and collide with
  other words (ir's are bare endings: o, es, a, en; ser: so, se; ver: va, vas; el: eles). Nothing reads them yet;
  stage 6 should decide what a suppletive verb's regularised form is (none, probably) before the label is produced.
- **The negative command** is Mood=Imp + Polarity=Neg in the course (UD has Mood=Sub): a listed affirmative blocks
  it, hence the listed negatives above.
- **Every class membership and listed form**, and the stress contexts of the boot verbs (a one-syllable ending),
  are drafts: the course's own forms agree with all of them.

## Paradigms (stage 4)

The compiler writes them (paradigms.py), format 5 as apc's; no `principalParts` (Spanish dictionaries cite the
infinitive alone). The course introduces the marked values only (Mood Cnd, Imp, Sub; VerbForm Ger, Part;
Number Plur), so a cell is listed only with es's `unmarked: {Mood: [Ind], VerbForm: [Fin], Number: [Sing]}`
(language.yaml; the shared key of a7ea75a): without it VERB listed 4 cells (the infinitive, the gerund, two
participles), with it **41**, and AUX 16 (every indicative and every finite cell of a verb).

- **Cells:** VERB 41, AUX 16, ADJ 4, DET 4, NOUN 2, NUM 2, PRON 2. A cell no exponent of a category's rule names
  is null (strict): a word in -e or a consonant has no feminine cell (grande, mi), a pronoun cited in one cell
  (nosotros, ellos, nos, ustedes) no other, hay only its present 3sg and the cells of its two listed tenses.
- **Shipped:** 551 lexemes with a paradigm (316 nouns, 161 verbs, 50 adjectives, 12 determiners, 7 pronouns,
  3 auxiliaries, 2 numerals), **7,494 spellings,** 53 null cells (hay 27, the rest the feminines above), none
  refused (`form.spelling-script`: every spelling is in the Latin script). `regularised` on 64 lexemes.
- **The lexicon file:** 480 to 641 KB (25 to 52 KB gzipped). The design's estimate was 100 KB beside 480; the
  rest is `regularised` (every cell where blocking off differs, for 64 lexemes) and the plurals of 316 nouns.

## es merges lexemes (ADR 0158, 0159; 2026-12-01)

es is the ninth course language in the merge model, after apc, chg, uz, fa, hbo, bar, sk and grc, and the last that
inflects. Its tokens chose every value on their base; now lexemes merged with the base bring them, and the twelve
realisation rules are gone: each rule's exponents are the allomorphs of the affixes that bring those values, written
from the rules by a converter, rule by rule in the order they were tried, each allomorph with its rule's condition (a
class, the lemma's -ar, -er or -ir as the allomorph's `base`, the part of speech) and the tense or mood it stands after
(the word's values, as the rule's exponents read them), the most specific first, as a rule chose its exponent. A rule
that held and had no exponent for a cell is an allomorph that is `none`; rows that the rules gave alike for -er and -ir
verbs, or for all three, are one row on the lemma's ending (`endsIn: '[eií]r'`, `'[aeií]r'`). The rewrites stay and
run over the merged word, as before. Every line is REVIEW.

- **What a word requires** (language.yaml `requires`): a verb or an auxiliary its form (VerbForm); a noun its number;
  an adjective and a determiner a gender and a number. A tense or mood requires a number, and the present, the
  preterite and the future a person too (the imperfect, the conditional and the subjunctives leave it out where I and
  he or she are said alike: era, sería, que sea, si fuera, as the course always did). A name, a pronoun and a numeral
  require nothing; cada never changes (`requires: []`: it has neither a feminine nor a plural). Since issue #17
  (2026-12-15) every lexeme of a token is held to what its word requires (`form.incomplete`): hora lists `sg`, los and
  les are lo and le + `pl`. Issue #106 (2026-12-15) settled the rest by the grammar as Claude knows it (the RAE's NGLE,
  2009, not checked against a page: no Spanish grammar is in the library): mucho and cuánto with a verb or asking an
  amount (trabajo mucho, me gusta mucho, ¿cuánto cuesta?, ¿cuánto es?) are adverbs, which agree with nothing, so they
  are lexemes of their own, `mucho.adv` and `cuánto.adv` (ADV, closed class), requiring nothing (55 tokens: 40 and 15);
  the determiners keep their agreement where a noun is there or understood (mucho calor, cuánto comino, ¡no eches
  mucho! of comino, por mucho madrugar of the infinitive, a masculine noun). hay is haber's impersonal present, third
  person singular, never an infinitive (its infinitive is haber: va a haber), so its present tokens list `pres` + `3sg`
  as habrá lists `fut` + `3sg` (50 tokens), and the lexeme is cited in that cell (`citation`); `inf` is introduced
  where the course first writes an infinitive (es.u04.cafecito). A phrase is asked as a whole: a compound noun's number
  on its head (olla de presión, fin de semana, fruta bomba, ropa vieja + `sg`, 17 tokens: ollas de presión, fines de
  semana), a formula of a category that requires nothing (por favor, mucho gusto, sin embargo) not at all.
- **Verbs**: a tense or mood, a zero (`pres`, `impf`, `pret`, `fut`, `cond`, `subj`, `subj.impf`, `imp`), then the
  person's ending (`1sg` … `3pl`, or `sg.verb` where the course leaves the person out), whose allomorphs are what the
  old rules wrote for that person in that tense: a strong past's first (class strong: tuv-e, quis-iera), then by the
  infinitive's ending (habl-o, habl-aba, habl-é, hablar-é, hablar-ía, habl-e, habl-ara), then hay's nothing (3sg's alone). `neg`
  (a zero, after `imp`) gives the negative command the subjunctive's ending (no hables, no abra); `inf` is a zero (the
  lexical form is the infinitive); `ger` -ando, -iendo; `part` -o, the -ad-, -id- being the rewrites' from the
  infinitive, as before; where the participle agrees, its gender writes the vowel instead (agradecid-a, hech-o-s).
- **Gender and number**: `masc`, `fem`, `neut`, then `sg`, `pl`, on adjectives, determiners, numerals, an agreeing
  participle, the nouns that choose their gender (tío, tía; mijo, mija) and lo and le. `fem` is -a after a participle,
  a short masculine (esta, una), a lemma in -o (buena: its -o gives way, rule:es-final-vowel) or -or (trabajadora),
  nothing after a comparative or any other word (grande, feliz, mi); `masc` is -o after a participle and in a short
  masculine's plural (estos, unos), else nothing; `neut` is -o after este and ese (esto, eso), and `none` after any
  other word (no other determiner has a neuter, and un's -o would be uno). `pl` is -s, the -es and the accents the
  plural's rewrites, as before.
- **hay** had a listed imperfect and future (había, habrá) whose values named no number: a form stored for the merged
  word covers the lexemes whose values it names, so both name theirs now (had `{Mood: Ind, Tense: Imp}`, now with
  `Number: Sing`; habrá with `Person: '3'` too).
- **Pronouns**: ella, ellos, nos, nosotros and ustedes were cited in one cell (`citation`); in a merging language a
  word's own values are its `feats` (as grc's ἡμεῖς and sk's ja), so their number (and ella's gender) is theirs now,
  and no lexeme brings it again; nor does a gender merge onto ellos or nos: the number stands outside the gender (`sg`,
  `pl`: `outside: [Gender]`), and a base's own values are innermost (ADR 0158, amended 2026-12-01). lo and le take
  the gender and number lexemes standing alone (la: lo + fem + sg; les: le + pl); beside a verb in one token
  (buscarlos, cómelos, agradecerles) they still choose their values, which the engine realises through the lexemes that
  bring them, as a word of its own: a lexeme merges onto the token's base only. The other pronouns still choose values (92 tokens in all, most their own).
- **Personal pronouns merge their case** (the owner, 2026-12-08: strong pronouns per person, clitics apart; UD
  Spanish's values): mí, ti, conmigo and contigo were lexemes of their own; they are yo's and tú's forms now, listed
  (`{PrepCase: Pre}` mí, ti, UD Spanish's only value for them; `{Case: Com}` conmigo, contigo), brought by two case lexemes with no form of
  their own, `prep` and `com`, which merge only onto a pronoun that stores such a form (`on.stored: true`): yo and tú.
  yo and tú are cited in the nominative (`citation: {Case: Nom}`) and stand alone there; the other pronouns keep one
  form after a preposition (para él, con usted) and take no case lexeme. me, te and nos stay lexemes of their own:
  clitics (below). The
  closed-first track introduces `prep` at cf03 and `com` at cf06; the main track `prep` at u11. u11's story asks
  ¿Para mí? with ti as its one distractor (él has no form after a preposition of its own to show). REVIEW.
- **Clitics** (ADR 0166, 2026-12-08; amended 2026-12-09): me, te, nos, se, lo and le are words of their own that merge
  onto the verb they are joined to (`pos: PRON` and `on`, as apc's pronoun suffixes): an infinitive, a gerund or a
  command, the verb complete (`on: {complete: true, has: {VerbForm: Inf}, or: […Ger, Mood: Imp]}`; the RAE's
  *Ortografía*, 2010). Before a finite verb each stays a word apart (me llaman; llaman+me is refused, `attach`). They
  join with `+`, never `clitic: true`: `rule:es-accent|enclitic` reads the boundary (llámenme, cómelos). lo and le keep
  the number their token chooses (buscarlos), realised as a word of their own and joined; core's `realise` takes a
  lexeme with both `pos` and `on` as a base where it stands first.
  They bring no value onto the verb (the owner, 2026-12-09): me, te, nos and se are one form whether the object (Llámame),
  the indirect object (Dime) or a reflexive (Cuídate), so the role is meaning, not grammar, and nothing records it. lo
  and le differ in their form, so their case is their own (lo `Case: Acc`, le `Case: Dat`, stored; UD Spanish's). With
  nothing brought, a second clitic of one role is not `twice`: no token has two. conformance/realise-es.json
  `realise/es/clitic/*`.
- **The tokens**: a converter listed the lexemes that bring each value set on 6,369 tokens (NOUN 2,249, VERB 1,687,
  DET 1,583, AUX 513, ADJ 308, PRON 22, NUM 7); every one checks as before: **11,152 tokens, 9,863 given exactly,
  1,289 by a pinned or listed form, 0 unaccounted**. Seventeen differ in the report only: the tener que and palma
  real tokens are checked word by word, which their merged lexemes ask (the forms pinned for the phrase are the same),
  and cosechadas and hechos are cosech+ad+a+s, hech+o+s (the gender and the number are two lexemes).
- **What is learned**: lexemes only (ADR 0159). Each feature value a lesson introduced became the lexemes that bring it,
  at the first lesson at or after it whose sentences use them (the tense's: pret where Tense=Past was, impf, fut, cond,
  imp, ger and part where theirs were; subj and subj.impf where Mood=Sub was, subj at its first use, u21); the persons,
  the singular, the masculine, the infinitive and the negative command, whose values no lesson introduced, at their
  first use. aliases.yaml maps the old ids to them.
- **What ships**: the units' parts are lexemes; the lexicon gains the 24 affixes and their `merges`, and its paradigms
  gain the cells the course now teaches through them: every verb's masculine plural participle (hechos, dichos,
  abiertos), estar's, haber's and ser's present, este's and ese's neuter, and the feminine of 22 adjectives that do
  not change (amable, azul: their feminine is a zero beside the -a it writes elsewhere). ella has no plural cell
  (ellas was its plural by rule; no token writes it so).

## Phrases as tuples (2026-12-15, issue #18)

ADR 0170's amendment: the fifteen phrases that still stored a whole form and are no names are tuples of their words'
lexemes, each with its spelling stored beside it (as tener que and palma real). New lexemes, for words the lexicon
lacked (REVIEW): pesar, tarde.noun (tarde stays the adverb, though its gloss and the course's por la tarde use it as the
noun: for the owner), caja, chino, fruta, bomba, gusto, naranja, agrio, olla, fin, embargo, tanto, bolá (a particle
said only in qué bolá, as Wiktionary has it), bendecir (decir's classes, its preterite stem bendij: REVIEW) and lo.art,
the neuter article (lo que, por lo tanto), which never agrees (`requires: []`): the clitic lo is another lexeme, and
el has no neuter. Tokens of the words that inflect list their lexemes: Buenos (masc + pl), días (pl), Buenas (fem +
pl), tardes (pl), china and agria (fem + sg), bendiga (subj + 3sg); caja china and naranja agria now ship a paradigm.
bolá, lo.art and tanto are closed-class words said only in their phrases: the closed-first track's `except`. The
names left whole then are tuples too since issue #107 (below).

## Names as tuples (2026-12-15, issue #107)

The owner, on the names left whole: "if those multi-word lexemes *can* consist of a tuple of lexemes, they should.
this allows them to inflect in parts". So the twelve are tuples of their words' lexemes, their spelling stored as the
other phrases': benny-moré [benny, moré], bodeguita-del-medio [bodeguita, del, medio.noun], buena-vista [bueno, vista,
social, club], calle-ocho [calle, ocho], cayo-hueso [cayo, hueso], celia-cruz [celia, cruz], compay-segundo [compay,
segundo], edad-de-oro [edad, de, oro], nueva-york [nuevo, york], pequeña-habana [pequeño, habana], pinar-del-río
[pinar, del, río] and ropa-vieja [ropa, viejo]. del is the course's del (de + el written as one word, one token), not
de and el. New lexemes (REVIEW): the name parts benny (Masc), moré, celia (Fem), cruz and york (PROPN); bodeguita,
medio.noun (the middle: medio stays the adjective, half), vista, club (Masc), cayo, hueso, compay (Masc: eastern
Cuba's compadre), edad, oro, pinar (Masc) as nouns; social, segundo (NumType=Ord, as primero) and pequeño as
adjectives. Their tokens list what their words bring, as buenas tardes' do: a noun its number (Calle + sg), an
adjective its gender and number by its agreement (Buena, Nueva, Pequeña: fem + sg; Social, agreeing with Club, and
Segundo: masc + sg; vieja: fem + sg); a name, a numeral and del nothing. ropa vieja now ships a paradigm (ropas
viejas), as caja china does; the names (PROPN) have no cells. la Pequeña Habana stores its gender, the feminine its
words agree in, since a name has no default and each of its tokens takes the phrase's. Nueva York stores none (the
city is said in both genders; stored, the phrase's feminine on nuevo also keeps the rules explorer from writing
Nueva), and Buena Vista Social Club is a name of two nouns in two genders: both are written in two (choice-asks).

## A phrase's own values (2026-12-15, issue #120)

A phrase's own values (a noun's gender) are its one word of its part of speech's, derived (core `composeAll`), never a
default read off its spelling: the bundle had fin de semana feminine by semana's -a. palma real, la Pequeña Habana and
caja china take their gender from palma, habana and caja (palma-real's and pequeña-habana's stored Gender taken out:
`lexeme.derivable`). A phrase with two words of its part of speech (fin de semana, fruta bomba, olla de presión) has no
one word to take them from, so it stores its gender, its first noun's (REVIEW: a phrase's head is not yet data). A
value its word gives is no part of the phrase (`Language.parts`): palma real and la Pequeña Habana lose theirs; a
stored one is (fin de semana, fruta bomba and olla de presión gain theirs, always given).

## Sources

The standard paradigms and spelling rules of the RAE and ASALE (Nueva gramática de la lengua española, 2009;
Ortografía de la lengua española, 2010, chapter 3 for the accents and the plural). No Spanish grammar is in the
reference library (`nabu refs find`: only Lloyd, 1987, a historical phonology), so no page is cited; the course's
own forms where it writes them.
