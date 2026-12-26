# Cuban Spanish (courses/es)

Notes for this language only; the root CLAUDE.md applies too. Its lexicon is packages/katantra/languages/es, its rules in notes/ there (docs/rules/es-closed.md: the closed-first track).

## The course (see docs/adr/0076–0077)
- courses/es: thirty units A1–B2 for heritage speakers; courses/es/README.md is the brief, syllabus and conventions.
  Cuban forms are canonical (guagua, ¿Qué tú quieres?); pan-Hispanic ones are accepted, never the reverse.
- A verb's tense or mood and its person are lexemes merged with it (Merging lexemes notes: tengo is `{lexeme: tener,
  base: true}, {lexeme: pres}, {lexeme: 1sg}`), never `feats` on the verb; `iPlusOne: 2`. The node that first teaches a
  tense introduces its lexeme (`lexeme:pret`), and packages/katantra/languages/es/language.yaml's `labels` name the forms ("past tense
  (preterite): I (yo)").
- A noun's gender is its lexeme's (ADR 0132 amendment): stored in packages/katantra/languages/es/lexemes.yaml (`feats: {Gender: Fem}`)
  only where language.yaml's `defaults` do not give it (mano, Cuba, Marisol; casa and agua are feminine by their -a), or
  brought on its tokens by `masc` or `fem` where its entry says `chooses: [Gender]` (tío, tía). A noun's token lists its
  number's lexeme (casa + `sg`); every agreeing adjective, determiner and numeral lists a gender and a number by its
  agreement in the line (mi casa: mi + `fem` + `sg`), never by its ending alone; a new sentence's tokens need them.
  Pronouns store theirs (él, ella, ellos, nosotros a gender and a number; ustedes and nos a number, no gender); lo and le standing
  alone list theirs (la: lo + `fem` + `sg`; les: le + `pl`), and beside a verb too (buscarlos: buscar + `inf` + lo +
  `pl`, the `pl` merging onto lo: a token's word that cannot take a lexeme leaves it to another, core `tokenHosts`).
- es-Latn/standard: accents are required marks (ADR 0148): a missing one is WRONG_WORD, never CORRECT_MARKS; one that
  spells another word of the course is lexical too (`marks.distinguishes`, the grader's lexicon). ñ is a letter, not a mark.
- Two voices clone Cuban recordings (`nabu audio cast --recording`; a man's CC BY, a woman's CC0); clips are CC-BY-NC-4.0
  (OmniVoice weights) and credit the recording. Cut a reference on whole words, no breath at either end.

## Closed-first track
- es's closed-first track: units/cf01-cf13 and cv01-cv08, first written by a generator never kept in the library
  (`nabu/notes/es/closed` holds only a note): the YAML is the source (#106, #107, 2026-12-15); edit it directly.
  docs/rules/es-closed.md lists every closed lexeme (no grammar in the library: uncited). 2pl (vosotros) is `except`.

## Merging
- es merges (2026-12-01, packages/katantra/languages/es/notes/rules.md): its twelve realisation rules are affixes' allomorphs, written from them in
  the rules' order. A verb takes a tense or mood, a zero (`pres`, `impf`, `pret`, `fut`, `cond`, `subj`, `subj.impf`,
  `imp`; `neg` after `imp`: no hables), then its person's ending (`1sg` … `3pl`, or `sg.verb` where the course leaves
  the person out: era, sería), by a strong past's class, then the lemma's -ar, -er or -ir (allomorph `base`), then hay's
  nothing; or `inf`, `ger`, `part` (-o; where it agrees, its gender writes the vowel). An adjective, a determiner, a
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
