# Cuban Spanish (courses/es)

Notes for this language only; the root CLAUDE.md applies too. Its lexicon is packages/katantra/languages/es, its rules in notes/ there (docs/rules/es-closed.md: the closed-first track).

## The course (see docs/adr/0076–0077)
- courses/es: thirty units A1–B2 for heritage speakers; courses/es/README.md is the brief, syllabus and conventions.
  Cuban forms are canonical (guagua, ¿Qué tú quieres?); pan-Hispanic ones are accepted, never the reverse.
- A verb's tense or mood and its person are lexemes merged with it (Merging lexemes notes: tienes is `{lexeme: tener,
  base: true}, {lexeme: pres}, {lexeme: 2sg}`), one where they are one sound (tengo: `pres.1sg`; ADR 0167), never `feats` on the verb; `iPlusOne: 2`. The node that first teaches a
  tense introduces its lexeme (`lexeme:pret.1sg`), and packages/katantra/languages/es/language.yaml's `labels` name the forms ("past tense
  (preterite): I (yo)").
- A noun's gender is its lexeme's (ADR 0132 amendment): stored in packages/katantra/languages/es/lexemes.yaml (`feats: {Gender: Fem}`)
  only where language.yaml's `defaults` do not give it (mano, Cuba, Marisol; casa and agua are feminine by their -a), or
  brought on its tokens by `masc` or `fem` where its entry says `chooses: [Gender]` (tío, tía). A noun's token lists its
  number's lexeme (casa + `sg`); every agreeing adjective, determiner and numeral lists a gender and a number by its
  agreement in the line (mi casa: mi + `fem` + `sg`), never by its ending alone; a new sentence's tokens need them.
  Pronouns store theirs (él, ella, ellos, ellas, nosotros, nosotras a gender and a number; ustedes and nos a number, no gender); lo and le standing
  alone list theirs (la: lo + `fem` + `sg`; les: le + `pl`), and beside a verb too (buscarlos: buscar + `inf` + lo +
  `pl`, the `pl` merging onto lo: a token's word that cannot take a lexeme leaves it to another, core `tokenHosts`).
- es-Latn/standard: accents are required marks (ADR 0148): a missing one is WRONG_WORD, never CORRECT_MARKS; one that
  spells another word of the course is lexical too (`marks.distinguishes`, the grader's lexicon). ñ is a letter, not a mark.
- Two voices clone Cuban recordings with Qwen3-TTS (ADR 0201; `nabu audio cast --recording`): `coral1-m`, an actor's (CC BY),
  and `zapata-f`, a woman's (CC0), both chosen by the owner's ear (#820); clips are Apache-2.0 and credit the recording. Cut a
  reference on whole words, no breath at either end, and clean it (DeepFilterNet) first: a clone copies noise and acting too.
  A clip takes half a minute on a CPU: split a big run with `--shard` (pipeline/kaggle/audio_gpu.py), then `nabu audio retake`.

## Closed-first track
- es's closed-first track: units/cf01-cf13 and cv01-cv08, first written by a generator never kept in the library
  (`nabu/notes/es/closed` holds only a note): the YAML is the source (#106, #107, 2026-12-15); edit it directly.
  docs/rules/es-closed.md lists every closed lexeme (no grammar in the library: uncited). 2pl (vosotros) is `except`.
- *We* and *they* with nothing to say their gender take both (#667): (Nosotros|Nosotras), (Ellos|Ellas), by hand in every
  new `reverse`; where a word agrees, a whole line for each (Ellos son cubanos, Ellas son cubanas). *Brothers*, *sisters*
  or a `speaker` tag decides, and then only one is right.

## Merging
- es merges (2026-12-01, packages/katantra/languages/es/notes/rules.md): no ending is chosen by its neighbour since 2026-12-28 (ADR 0167,
  katantra#9). A verb takes a tense or mood, which writes the vowel its class gives (`pres` a, e, i; `impf` aba, ía; `fut`
  á; `cond` ía; `subj` e, a; `subj.impf`), then its person's ending (`2sg` -s, `3sg` none, `1pl` -mos, `3pl` -n, or
  `sg.verb`, none, where the form leaves the person out: era, sería); or one lexeme for both where they are one sound:
  `pres.1sg` -o, `pret.1sg` … `pret.3pl`, `fut.1sg` -é, `fut.1pl` -emos, `imp.2sg`. Every other command, and every
  negative one, is `subj` and the person (hable, no hables). Or `inf`, `ger`, `part` (-ado, -ido, as a masculine lemma
  carries its -o; fem makes it -a). A combo is only what no sound explains (the owner, 2026-12-22). An adjective, a determiner, a
  numeral, a noun that chooses its gender and lo and le take `masc`, `fem` or `neut` (`none` but after este, ese), then
  `sg` or `pl`; a noun `sg` or `pl`. The pronouns but lo and le choose only values of their own (stored or in `chooses`);
  yo and tú merge their case (`prep`: mí, ti; `com`: conmigo, contigo; listed forms), the other pronouns none.
  me, te, nos, se, lo and le merge onto an infinitive, a gerund or a command (ADR 0166), joined with `+` (the accent
  rule reads it), bringing nothing: a role their form does not show is meaning, not grammar (the owner, 2026-12-09);
  lo `Case: Acc` and le `Case: Dat` are their own. Before a finite verb, words apart.
  A new es token lists its lexemes, never `feats` on its base (but a pronoun's own values).
- Phrases (packages/katantra/languages/es/notes/phrases.md, REVIEW): a preposition states `case` onto its noun (#560); al and del store Masc,
  Sing. An adjective or a noun
  said of the subject states `xcomp` onto its copula, also in a subordinate clause, and takes its subject's gender and number (#465: yo soy
  cubana, él es cubano); a noun that names someone by sex has `semantic: [sexed]`. What is said of it beside another verb (de niña, juntos)
  states `advcl`, which no role takes, so the line is not composed. A reflexive nos, me, te or se beside its subject states `expl:pv` onto its verb, so the line is not composed
  (a swap would leave the pronoun behind: ellos me levantan). A conjunction before a subject set against the one before it states `cc` onto that pronoun (y ella
  construyó una familia), which is then never left out. `nabu compose ../courses/es` ends with the lines passed over.
- Bare nouns (#588, REVIEW): a singular noun with no determiner is swapped only for one of its semantic class (`name`,
  `mass`, `language`, `weekday`; language.yaml `bare`). A new person's name takes `semantic: [name]`, a new substance
  `[mass]`; a noun bare only in a set phrase or as an address (hambre, señora, tía) takes none.

## Gates (#50, 2026-12-19)
- Both tracks' gate pools (`gate: true`, author llm:claude@es-gates-v1) were built by `nabu gates build` from specs in
  the library's `nabu/notes/es/gates` (its README says how). The YAML is the source now. The phrase lexemes tener-que,
  lo-que and a-pesar-de cannot be completed by the builder, so their gate lines were edited by hand.
- hay states the cells it has (`cells: [{Number: Sing, Person: '3'}]`, #368: a defective paradigm, REVIEW), so the
  other persons' empty endings are no cell of it and no gate target. Main's raising o-u is asked on morirse (#365, the owner 2026-12-20:
  a lexeme of its own, as dormirse is): main's lessons write it only as muero and morirse, its gates se murió, se murieron.
