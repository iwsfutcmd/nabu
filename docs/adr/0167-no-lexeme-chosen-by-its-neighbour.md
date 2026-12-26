# 0167. No lexeme's form is chosen by its neighbour

- Status: Accepted (the owner, 2026-12-22,
  [#552](https://github.com/iwsfutcmd/nabu/issues/552#issuecomment-7967359776): "Accept … 0167 …"; "Accept, but make
  sure that if endings change strictly due to phonology or phonotactics, they still belong to the same lexeme.")
- Date: 2026-12-02
- Builds on [0158](0158-morphology-is-merging-lexemes.md) (morphology is merging lexemes; the citation form is a
  named merge) and [0159](0159-learning-merged-lexemes.md) (lexemes only, each by contrast; a zero credited only
  beside an audible competitor). Amends, once accepted: packages/katantra/languages/es/notes/rules.md, arb.md and hbo.md (what each language's
  affixes are), and the lexicons they describe. Built: apc (2026-12-02, 271faa99, with the engine's `vowelDefaults`)
  and chg (2026-12-03: its fleeting vowel, n and y, no dative or genitive chosen by the word before, its plural
  person endings split; §8, "chg built"); the decisions for es, arb, hbo and uz are recorded in §8 and not built.
- The owner, 2026-12-01, on es *tengo*: "why is tengo tener + PRES + 1sg? seems like it could easily also be
  tener + PRES.1sg … wouldn't a learner effectively have to learn PRES.1sg, IMPF.1sg, etc. individually anyway?"
  Then: "1sg and 3sg should stay as always-0. we don't want to override person/number, we want to underspecify
  it", and the rule "should apply to every language. this is a generalized ask". On principal parts: "'shared by
  two or more cells, or listed' is good because it demonstrates the practical reality of how learners can
  generalize". 2026-12-02, on arb: "anything constructable should be constructable"; on hbo: "yes phonology! we love
  phonology".
- Worked through on three explainer pages (artifacts, not in the repo): *Cutting Spanish verbs*, *Cutting Arabic
  words*, *Cutting Hebrew words*. Each cuts real paradigms from the engine several ways and counts, per cut, the
  units, their written pieces, and the lexemes whose piece changes with the rest of the word.

## Context

ADR 0158 makes a word the lexemes merged into it, and ADR 0159 makes those lexemes what a learner learns. Neither
says where one lexeme ends and the next begins. The lexicons were converted (2026-11-28 to 12-01) by moving each
old realisation rule into affixes' allomorphs, so each kept its old rule's conditions. Where a rule read the whole
cell, the allomorph now reads its neighbours. es's `1sg` has 17 allomorphs: -o after `pres`, -aba after `impf`, -é
after `pret`, and so on. Its tense lexemes are all zeros. A learner who types *hablo* for *hablaba* is told the
tense is wrong, a zero. But the sound that changed sits inside `1sg`, which both words share.

The same dependence hides in different places, depending on how each lexicon was built (counts on main,
2026-12-01):

| Lexicon | Allomorph by a neighbour's values or lexemes | `selects` | Stem templates by values | Stored stems picked by the next lexeme | Allomorphs by the host's ending |
|---|---|---|---|---|---|
| grc | 256 | 0 | 0 | 0 | 0 |
| sk | 169 | 0 | 0 | 0 | 115 |
| es | 120 | 0 | 0 | 0 | 0 |
| arb | 51 | 21 | 190 | 0 | 35 |
| hbo | 3 | 25 | 75 | 157 | 26 |
| apc | 1 | 18 | 2 | 0 | 6 |
| fa | 3 | 0 | 0 | 0 | 23 |
| uz | 0 | 0 | 0 | 0 | 18 |
| chg | 0 | 0 | 0 | 0 | 49 |
| bar | 10 | 0 | 0 | 0 | 2 |

yue, lzh and tok have none. apc and hbo look clean in the first column only because their dependence moved
elsewhere: into `selects`, stem templates and stored stems. hbo's nouns store a stem for each suffix that follows
(יָמֶי before ךָ), and `pl`, `cons` and `du` are empty, so the engine writes דְּבָרִימִי for "my words". The last
column is mostly sound (vowel harmony, soft stems) and is allowed below. Each language's should still be read.

## Decision (proposed)

### 1. The rule

No lexeme's written form may depend on another lexeme in the same word: on its presence, its values or its form.
A lexeme's form may depend on:

- **its base's own properties**: the base lexeme's class, its stored features, its citation form (es -ar/-er/-ir,
  hbo -îm/-ôṯ by class, grc a declension read off the lemma);
- **sound and position**: what stands next to it as sound, the word's edge, stress. This is phonology, a rewrite
  or an allomorph whose condition names only sounds and boundaries (hbo's pronoun -ēnû after a consonant, -nû after
  a vowel).

A stem a neighbour selects is allowed only as a principal part (§4).

### 2. Four moves, tried in order

Where a piece's form changes from cell to cell, ask in order:

1. **Is it sound or position? Phonology.** Turkic archiphonemes (uz -Di devoiced after a voiceless consonant, chg's
   harmony); arb closed-syllable shortening and the ta-marbuta; hbo vowel reduction,
   spirantization, wə/û, the ê that falls off after -ôṯ at the end of a word, a pronoun's two shapes; es *hablábamos*'s
   accent.
2. **Is it the base's own class or a feature it stores? An allomorph by class.** es -ar/-er/-ir and the strong
   preterite's unstressed -e, -o; hbo -îm/-ôṯ, -â/-aṯ.
3. **Is it unpredictable, per lexeme? An annotation or a principal part** under the lexeme (§4).
4. **None of these? A combo.** The lexemes whose forms depend on each other fuse into one lexeme for that cell:
   es `pret.1sg` -é, `pres.1sg` -o, `fut.1sg` -ré; arb `du.nom.free` -āni and the five verbs' mood with their
   suffix; hbo `impf-3fp`, `pl.cons+1cs` -ay.

Each move absorbs more than it looks like it will. The combos left at the end are small closed sets: 3 in hbo's
nouns, 1 in its verbs, 12 in arb's verbs, 8 in its nouns.

### 3. Zeros underspecify; they never override

A zero lexeme leaves a value unmarked. It is never a lexeme whose form is "nothing here, something there". es
`1sg` and `3sg` are ∅ in every cell where they stand, and *hablaba* doesn't say whose it is: the sentence does.
arb's case after -āt is `obl`, one lexeme for accusative and genitive together, not a genitive standing in for the
accusative. A fix that would make a lexeme mean "X, except here Y" is a zero or a combo instead.

### 4. Bases, annotations and principal parts

- **The base is the form the most can be built from**, not the citation form. Information flows one way, and the
  base sits where it starts: from the arb imperfect stem (*ktub*, with its vowel) to the perfect (*katab*), from hbo
  /malk/ and /ʿayn/ to *meleḵ* and *ʿayin*. The citation form stays what learners look up and what the Headword
  shows (كَتَبَ – يَكْتُبُ, מֶלֶךְ): a named merge (ADR 0158).
- **A default where one exists, an annotation where it fails.** The arb perfect vowel is *a* after an imperfect in
  *u* or *i*, and *i* after one in *a*, or *a* beside a guttural second or third radical: 23 of the lexicon's 24
  Form I verbs. Only *kabura–yakburu* writes its own. An hbo plural is -îm for a masculine and -ôṯ for a feminine:
  15 of 18, with gôrāl, ṣāḇāʾ and ʾiššâ annotated.
- **The stem test.** A stem the rules can't make is a principal part, a memory under its lexeme
  (`banah|stem:wayy`), if two or more cells share it. A shape only one cell has is a listed form. The arb broken
  plural (*kutub*), the hbo wayyiqtol short stem (*yíḇen*), the es yo stem (*teng-*) and strong preterite stem
  (*tuv-*) pass. Vowel changes that stress explains are not stems at all (move 1).

### 5. Telling phonology from morphology: the minimal pair

To settle whether a condition is sound or morphology, find a host with the same sound and the other morphology. If
it behaves the same, it's phonology:

- hbo's pronoun is -ḵā, -nû, -hem after the plural's -ê. The singular construct ʾăḇî- "father of" ends in a vowel
  and takes the same shapes (ʾāḇîḵā, ʾāḇînû, ʾăḇîhem), so the choice follows sound, not number.
- hbo's -ê after -ôṯ can't misfire on the singular ʾāḥôṯ "sister", because a singular construct has no -ê.
- es *hablaré* against *hablará*: both end the word after a zero person, yet the vowels differ. So -ré can't be
  phonology, and `fut.1sg` is a combo.

### 6. What learners see

The cuts mostly land on the traditional grammar's groupings: the arb five verbs and the bāb, the hbo construct and
Lambdin's *malk, the es preterite as a row of endings, its yo stem and the subjunctive built from it. Those
groupings check whether a learner will recognise a cut. They don't bind it: hbo's plural possessives are the
construct plus the pronoun with three combos, not the textbooks' ten Type 2 suffixes. The payoff is in feedback.
When no form is chosen by a neighbour, a wrong answer differs from the right one in exactly the lexemes whose sounds
differ, and ADR 0159's comparison (`lexemeSwaps`) can name each with its form.

### 7. Checks

- **A lint across every place** a dependence can hide (`form.neighbour`, a warning per language until each is
  converted): an allomorph conditioned on a neighbour's values or on a lexeme the word writes; a stored form with
  `before`; a `selects` whose target only one cell uses; a stored form the rules can make. Counts are printed like
  `form.rule-debt`.
- **Whole paradigms in conformance.** One model lexeme per class gets every cell pinned, as arb's
  realise-arb.json already does. The token check verifies only what a course writes. Making whole paradigms found
  14 wrong hbo verb cells (תִּבְנֶהנָה for תִּבְנֶינָה, קְוָמְתֶם for קַמְתֶּם), nearly every hbo noun cell
  wrong, and no 2fp or 3fp pronoun suffix.

### 8. Decided so far, language by language

- **es** (2026-12-01): the preterite has no lexeme of its own (`pret.1sg` -é/-í/-e, `pret.2sg` -aste/-iste,
  `pret.3sg` -ó/-ió/-o, `pret.1pl` -amos/-imos, `pret.3pl` -aron/-ieron); `pres.1sg` -o; `fut.1sg` -ré and
  `fut.1pl` -remos, `fut` -rá- elsewhere. `1sg` and `3sg` are ∅ everywhere. The theme vowel is the verb's class.
  The *irse* question is diachronic and stays out of scope.
  2026-12-02: `neg` goes (a zero that switched its neighbours to the subjunctive's endings). A negative command is
  *no* and the present subjunctive, and so are the usted and ustedes commands (¡no hables!, ¡hable!): their tokens
  list `subj` and the person. `imp` is left for the affirmative tú command, one combo `imp.2sg` -a/-e (habla, come);
  the short ones (ten, pon, haz) are listed forms. The participle is an adjective's shape: `part` is -ado/-ido in
  every cell, as the lemma *bueno* carries its -o; `masc` is ∅ and `fem` turns a final -o into -a, as the lexicon
  already does for adjectives. *he hablado* is the verb and `part` with nothing merged, claiming no gender (no `invar`,
  no override, no combo); irregular participles are a principal part (`escribir|stem:escrito`). -ir verbs' e→i and
  o→u (*pidió*, *durmamos*, against *pedimos*, *dormimos*) are phonology within the class: an unstressed e or o in an
  -ir stem-changer rises unless the next syllable's vowel is a full i (a glide doesn't count: -ió, -ie-, -iendo). It
  predicts every cell of pedir, sentir and dormir. The class is a default (an -ir verb with e or o in its last stem
  syllable changes), with annotations for what stress does (siento, duermo against pido) and for the exceptions
  (sumergir; discernir diphthongs but never rises).
- **arb** (2026-12-02): verbs as built, with mood fused into the five verbs' suffix (`du.ind` -āni, `mpl.sub` -ū,
  `fpl` -na). The template stays with the verb, its base the imperfect stem, the perfect's vowel annotated only
  where it isn't the default. Nouns: the dual and the sound masculine plural fuse with case and state (four lexemes
  each). The sound feminine plural is -āt plus its case, nom or `obl`. No "not construct" lexeme. The broken plural
  is a principal part.
- **hbo** (2026-12-02): verbs as built, with `impf-3fp` t- of its own; the wayyiqtol short stem is a principal part.
  Nouns: vowel changes are phonology (one base and a class per noun); number and state fuse (`pl.abs` -îm,
  `pl.cons` -ê, `du.abs` -ayim, `du.cons` -ê, `sg.cons` ∅ or -aṯ); the pronoun is its own lexeme after the
  construct, singular or plural; `pl.cons+1cs` -ay, `+2fs` -ayiḵ and `+3ms` -āyw are combos; the ê after -ôṯ falls
  off at the end of a word (phonology). This needs Tiberian reduction rules the engine doesn't have.
- **apc** (2026-12-02; built the same day, packages/katantra/languages/apc/notes/rules.md): the first person's alef is the seat of a word's
  first vowel, unwritten after b- by a sound rule (`rule:apc-prefix-vowel|b`), so `impf-1sg` has one allomorph. The
  perfect's stems follow the ending's first sound (a consonant: the short stem), the verb's class giving their shape;
  the course's split in the weak verbs (mshit beside mashayna, Kline's) is still chosen by `selects`, for the owner to
  rule on. The base is the imperfect stem with its vowel; the past vowel is a default from the present (u or i: a; a:
  i; the language's `vowelDefaults`, a new key), written by 13 of the 42 Form I verbs; the bundle was byte-identical
  without the 29 others. A feminine's ة is t inside a word by rule, so no noun stores that stem. Plurals: a broken one
  is a principal part (`pl.noun` ∅ over a stored form); a regular one is `pl.sound` by the noun's class (`plural-at`
  -at, its vowel the singular's last; `plural-in` -in: Kline p. 18-19), given only to nouns whose plural is attested
  until the feminines that take a broken one are listed. Duals are productive (`dual` -en, the t back after a
  feminine). Open: whether the n of -en and -in stays before a possessive (the engine keeps it), and the weak verbs'
  split.
- **uz and chg** (2026-12-02, in progress): Turkic archiphonemes realised by sound are phonology (move 1), conditions
  on the next piece's sound included: uz -yapti is the third person's -Di devoiced after a voiceless consonant (built
  today as an allomorph reading -yap); chg's past is u before a word-final K (kälduq, S 6.3.2) and rounds after a
  rounded stem before a word-final m (tuttum, as the possessive's künüm; tuttiŋ, künimiz), built today as the past's
  allomorphs. Harmony is phonology throughout. uz's dative and terminative are -Ga and -Gacha, k or q after k or q
  (the terminative one lexeme: historically -GA + -čA, but one case in the slot, its meaning not the sum, taught
  whole). An initial i that drops after a vowel is an archiphoneme I in seven uz affixes (the possessives -Im, -Ing,
  -Imiz, -Ingiz; the command -Ing; the converb -Ib; the verbal noun -Ish), one rule in place of seven allomorph pairs.
  The past's and the conditional's person endings then have the possessives' forms (keldim, uyim: -Im; -Ing; -Ingiz;
  not 1pl -k against -Imiz, nor 3 ∅ against -(s)I), but stay lexemes of their own (the owner, 2026-12-02: "they're so
  different, semantically. Essentially their similarity is diachronic"); chg likewise. So the person sets are two
  series by what they merge onto (the possessive type onto -di and -sa, the predicative onto the present and a
  predicate), an ordinary `on`, not a neighbour's choice. Left for a ruling: the pronouns' oblique stems (uz un-, bun-,
  and perhaps shu, oʻsha; chg ma-, sa-, a-/an-, mun-, perhaps šu): one n-oblique class or principal parts; the stems
  singli- and suy-. chg's narrative past (bar-ip-tur-män: the -p converb, the auxiliary tur-, the person) is one lexeme, as its meaning is
  its own (the owner, 2026-12-02: option 1), its form written with archiphonemes (-Ip+Dur) so that one form and the
  converb's harmony and D's devoicing replace its 16 allomorphs. A stem vowel that drops before a vowel (uz shahar, shahrim;
  singil, singlim; oʻgʻil, oʻgʻli; chg köŋül, köŋli; oǧul, oǧli) is a fleeting vowel marked in the stem's own form,
  not a class (the owner, 2026-12-02): one sound rule drops it where the consonant after it can begin the next
  syllable (shahrim, but shaharda, shahar), the same device as the suffixes' I. It replaces uz's `vowel-drop` class,
  its class-conditioned rewrite and the stored stems (singl-, oʻgʻl-; chg's köŋl-, oǧl-). A stable vowel (kelin,
  kelini) is the default and needs no mark; a final cluster that never breaks (fasl, ism, rasm) has no fleeting vowel.
  A class is for what predicts several things at once (es -ar, -er, -ir), never a single segment's behaviour.
  A consonant can be fleeting too (the owner, 2026-12-02): uz u(n), bu(n), shu(n), oʻsha(n), whose n surfaces only
  before an obstruent (unga, unda, undan, ungacha) and drops at a word's end and before n or l (u, uning, uni, ular).
  It replaces the principal parts un-, bun-, and gives shu and oʻsha their oblique (shunga, oʻshanga) the lexicon
  lacked. A stable n is the default (non, nonni, nonlar). men and sen keep their own condition (mening, meni: one n
  before the genitive and the accusative). chg likewise, checked against Schluessel (2018), who calls it an
  epenthetic n (S 10.13, p. 85-86, and his note on ul's declension: "aniŋ, aŋa, anda, andin"): ul's oblique a(n)- and
  bu's mu(n)- (mundin, munčä), with n + Ğ giving ŋ (aŋa; muŋa predicted, unattested). The nominative ul (also u) and
  bu stay their own: the oblique stem is a principal part. män and sän are listed where their vowel changes: maŋa,
  saŋa, meni, meniŋ, seni, seniŋ (S 10.13); the engine's männi, mäniŋ, aǧa are wrong. uz's ŋ, written ng as is n + g
  across a boundary (mening, unga: the profile notes the spelling cannot tell them apart), takes a sign of its own in
  the lexical forms, so that a rule reading n or g never reads half of it.
- **chg built** (2026-12-03): -sizlAr harmonises (S p. 52, qilasizlar; was -sizlär everywhere). The fleeting vowel
  (oǧŭl, köŋü̆l), the fleeting n (ul's aṉ-, bu's muṉ-, the pronouns' meṉ-, maṉ-: ani, aŋa, anča, muni, muŋa, meniŋ,
  maŋa) and a fleeting y (suẏ: su, suǧa, suyi, suyum; the owner, 2026-12-03) are sound rules over a sign in the form.
  šu has no n (šuda, so šuǧa: the owner). män and sän list their accusative, genitive and dative stems; mändä is the
  lemma's. Gone: the dative's ŋA and the genitive's iŋ chosen by the word before them (a neighbour's choice, and
  wrong for su: suŋa), the stored köŋl-, oǧl-, a-, an-, mun-, ma-, sa-, suy-. The course's aǧa, mäniŋ and säniŋ are
  corrected. Still allomorphs: the narrative past (-Ip+Dur not yet one form), the
  past's u before K and m (to become rewrites), näččän-.
- **chg's plural person endings split** (2026-12-03, the owner: "split up those endings"): -sizlar is -siz + -lAr and
  -durlar -dur + -lAr, as the verb's baradurlar already was; p2pl, cop.2pl and cop.3pl are gone. The -lAr is two
  lexemes, by what it brings: on a verb the verb's Number (`p3pl`, after the third person or -siz), after a copula
  the subject's (`cop.pl`, Number[subj]), the copulas bringing their person under [subj] (ADR 0166's layered
  features), since the predicate keeps a number of its own (inilar·durlar). Then -ŋlar (`pp2s` -ŋ + `p3pl`) and
  -iŋizlar (`poss2` + `poss.pl`, the possessor's Number[psor]); pp2pl and poss2pl are gone. That -lAr's harmony is
  the suffix's before it, as Schluessel writes it (-sizlär, -ŋlar, -ŋizlar whatever the stem): an allomorph chosen
  by the lexeme it follows in the same word (`with`). It is the ending's own sound after that suffix, not a form one
  lexeme picks for another's sake (REVIEW).
- **Still to go through:** sk, grc, bar, fa. The expectation, to be checked: most of grc's and sk's
  conditions are declension class (move 2), and the rest are an agreeing word's ending chosen by its own gender
  lexeme, which would fuse into gender.case.number combos.

## Consequences

- Each language's conversion is its own change: its lexicon's affixes, its tokens' `lexemes`, its rules note, and
  vectors in both harnesses. Bundles change wherever a token's merged lexemes do, so card keys and credit move with
  them. The `upgrade` path and aliases.yaml must carry old memories across (a `1sg` memory becomes the combos'),
  through the same mechanism the lexical-model switch used.
- Combos are more lexemes (es 19 units under the rule, against 16 for the fewest-units cut; arb's verbs 12 combos), but none is a form chosen by a
  neighbour, and each is a thing a textbook names.
- hbo needs phonology the engine lacks: Tiberian reduction by noun class (Joüon–Muraoka §96) and the verbs' III-he
  and hollow plural cells.
- The grader gains a label for a right lexeme in the wrong class (es *comaba*, *vivemos*; ADR 0153's `regularised`
  was meant for its kin), since class is now where a verb's shape lives.

## The owner's condition (2026-12-22)

"Make sure that if endings change strictly due to phonology or phonotactics, they still belong to the same lexeme."
This is §2's first move made a condition of the acceptance: no combo is made of a change that sound or position
explains. A conversion says of each combo it makes why sound does not explain it (§5's minimal pair). The conversions
are [#595](https://github.com/iwsfutcmd/nabu/issues/595). Two questions of §8's apc entry are still unanswered: the weak verbs' split, and the n of -en and -in
before a possessive.
