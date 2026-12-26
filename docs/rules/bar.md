# Rules in a lexicon: South Tyrolean (bar), stages 1 to 4 as built (2026-11-25)

bar went through the four stages of [rules-design.md](../rules-design.md) in one session. Every rule, class, listed
form and branch is REVIEW, with its source beside it in `packages/katantra/languages/bar/language.yaml` and `lexemes.yaml`: Moser (2015) by
headword or appendix section, or by the library notes' section (`nabu/notes/bar/survey.md`) where the notes give a form
without its headword; Weiß (1998) by page, only where he states it for Bavarian as a whole; the course's own forms
(said so); or Claude's. No token text, spelling, lemma, accept set or clip changed.

## Stage 1: lexical forms and their spelling

- **Every lexeme has a form** (269): its spelling, letter for letter (nouns keep their capital, phrases their space, the
  clitic its apostrophe), but a verb's, which is its stem (43 VERB and AUX: red, kemm, hob, sei, gea, tua, törggel).
  bar's lexical form is its spelling because Moser's spelling is the course's notation: nothing is written that is not
  said, or said that is not written, closely enough for the rules.
- **The notation** names sets only (an alphabet's vowels are letters, so no vowel signs: the coordinator's shared change,
  cherry-picked): L, V, C, N, and the sets the rules read (GE, OBS, SIB, UML).
- **`spell`** in `profiles/bar-Latn.moser.yaml` is the identity (`rules: []`): boundaries dropped. No alternatives: the
  free spellings (-n/-en, ia/ie, ß/ss, -sch/-scht) stay the profile's correspondences, which grading reads; the tie
  check in spell.test.ts is apc's and has nothing of bar's to tie.
- **`form.projection` is at zero**: 269 lemmas checked (a verb's through its citation cell, as the rules give it), two
  allomorphs with nothing to compare (no pinned spellings).

## Stages 2 and 3: the rules, and every token accounted for

**The check covers all 2,071 tokens** (sentences and story lines; one orthography): 1,669 given by the rules, 402 by a
form of the lexeme (397 listed, 5 pinned), none unaccounted. `form.unaccounted` was an error from the first compile and
never fired: each irregular got its listed form before the check ran.

**Realisation rules** (17, in order; branches in brackets):
- `rule:bar-past` [sg, 2sg, 2pl, pl], class `past` (sein): wor, worsch, worn. `rule:bar-subjunctive` [same], class
  `subjunctive` (hobm, tian): hatt, hattsch, hattn; tat, tatsch, tatn. `rule:bar-modal` [same], class `modal` (kinnen,
  miassn, derfn, welln, megn): no -t for he (er konn, er muaß). The three are the old preterite's endings; each is
  gated by its class so that no other verb gets a past or a subjunctive of its own (the dialect has none).
- `rule:bar-present` [1sg, 2sg, 3sg, 2pl, pl]: the bare stem, -sch, -t, -ts, -n (Moser: -sche, es¹).
- `rule:bar-imperative` [2sg, 2pl]: the bare stem; -ts to several (Moser: kemmts).
- `rule:bar-infinitive` [inf]: -n. The infinitive is a cell the rules give, since the verb's form is its stem (below).
- `rule:bar-participle-modal` [inf]: a modal's participle is its infinitive (Weiß 50–54: the substitute infinitive;
  Moser: hat megn). `rule:bar-participle-strong` [ge, n], class `strong`: g- … -n (gessn, gfohrn, kemmen).
  `rule:bar-participle` [ge, t]: g- … -t (gmocht, gredt, kaft).
- Nouns (Weiß 44–48: the noun marks no case, only the plural): `rule:bar-plural-er` [pl, sg] (Kinder; Heiser),
  `-plural-n` [pl, sg] (Tattn, Keschtn), `-plural-zero` [pl, sg] (Hund, Knedl, Johr), `-plural-only` [pl] (Leit),
  then `rule:bar-noun` and `rule:bar-name` [sg] for every other noun and name: the singular as it is, no plural.
- `rule:bar-adjective` [m, m-acc, f, n]: -er, -n, -e, -s (Claude's, from the course's own: a guater, an groaßn, a
  liabe, a schians).
- `rule:bar-ein` [m-acc, n-dat, nom, acc], class `ein` (a, koan, mei, dei, sei, ihr): -n for him and to or for him or
  it (Moser: an); the rest bare.

**Rewrites** (18, in order): `bar-e-i` (the stem's first e is i in the singular and the command: kimm, iss, gib, class
`e-i`); `bar-umlaut` [au, ua, vowel] (Heiser, Briader, Epfl, Teg; class `umlaut`, plural only); `bar-ge` [plosive, ver]
(no g- before b d g k p t z: Moser's ge-; none before ver-: Claude's); `bar-nasal` (-en after a nasal, verbs: kemmen,
lernen, singen); `bar-assimilation` (-n is -m after b: Moser, Fachausdrücke: hobm); `bar-epenthesis` [t, nasal]
(orbatet, koschtet, regnet; not lernt, wohnt); `bar-scht` (st is scht before a vowel: koschtet beside kostn);
`bar-sibilant` [sz, ss, sch] (-sch takes in the stem's s: Moser's muasch, from muaß-; ss and sch are Claude's by the
same fusion, as Moser has the 2sg in -sch throughout and has no 2sg in -st or -t: *du isch* for essn, #187); `bar-adjective-e`
(groaßes, frisches); `bar-plural-e` (Tatte, Tattn); `bar-poss-n` (mei, dei, sei take their n back before an ending's vowel:
meine, meiner, as before -n in mein; Claude's, #252: the rules gave meie); `bar-degemination` (koan for him; Keschtn).

**Classes** (14, declared in language.yaml, stored on 56 lexemes): strong 21, pl-zero 13, umlaut 8, ein 6, modal 5,
e-i 5, ablaut-iii 5, pl-n 4, pl-er 3, ian 3, subjunctive 2, plural-only 1, plural-det 1, past 1. A noun has a plural
class only where its plural is attested (the course's tokens, its own lexicon notes, Moser) or follows one of Moser's
patterns (#188: Biacher, Gertn, Stubn, each as a pattern of his tally gives it): 21 of 97 nouns, and Bua's listed Buabm.
The rest have no plural the rules give, rather than a guess (Moser's tally, fem -n, masc none, neut -er, is a default
with many exceptions; the owner may want it).

**Listed** (51, each with its statement and source): whole forms 34 (bin, bisch, isch, seids; hon; gian ×2 and tian ×2
for the infinitive and the plural; kimp, gip; geton; Buabm; the article's six; the pronouns' mi, mir, di, dir, ins ×2,
eam ×2, sie, iar, eana, Eana; ar; koane ×2), stems 17 (ho, hatt, wor, wes, tat, gong, holf, trunk, broch, fund, sung,
verstond, siach, konn, muaß, will, mog: a stem the regular endings go on, ADR 0145's tuv-).

**Pinned with a form:** none since 2026-12-05. hoaßn's 2sg is *hoasch* by the rule, as Moser's *muasch*, *géasch*
(Moser has no entry for heißen; his -sche gives the 2sg): u01's two sentences now write it, and their clips were made
again. törggelen's infinitive is listed: Moser's headword is *tọ̈rggelen*, *tẹrggelen*, -en after the l where the
rules give *törggeln*.

**Joins** (apc's clitics as the model): `der` has an allomorph *n* written onto the word before it in its token (afn,
mitn: Moser's aufn, mitn); `es.it` an allomorph *'s* (geat's, gip's, isch's, regnet's, schneibt's). The allomorph is
chosen by what it follows; the article's cell is not read there (the engine chooses allomorphs by context only).

**Prune.** `nabu forms prune ../packages/katantra/languages/bar` removed 260 of the 263 pinned spelling-only copies. It kept three: der's
accusative and dative masculine (`[in, n]`), whose *in* the listed form gives and whose *n* is the allomorph (a cell's
realisation cannot see a token's join), removed by hand; and hoaßn's 2sg, merged into its pinned form. lexemes.yaml went
from 69.6 to 53.2 KB.

## Stage 4: what the bundle carries

- **Cells:** VERB Inf and Part; AUX Part; NOUN its six (Nom, Acc, Dat by number); PROPN its three singulars; DET seven.
  157 lexemes carry a paradigm, 23 a `regularised` form. The lexicon file went from 133.6 to 146.0 KB (7.9 to 9.5 KB
  gzipped). `form.spelling-script` never fires (Latin, no carrier).
- **No present and no adjective cells ship.** paradigms.py lists a cell only where each of its values is taught (a node
  introduces it, or the category's citation or bare cell has it, or the course introduces no value of that feature).
  bar's nodes introduce Person=2, Number=Plur, Mood=Imp and Sub, Tense=Past, but never the unmarked Ind, Pres, Sing,
  Fin, Person 1 or 3; and ADJ has no citation cell. So every finite cell and every adjective cell is dropped. The rules
  give them all (the vectors pin them); shipping them needs the course to introduce those values (a change to what
  lessons present) or paradigms.py to read the unmarked values otherwise: for the owner.
- **Principal parts:** VERB the participle (REVIEW: German dictionaries cite a strong verb so; Moser cites the perfect,
  megn ⟨hat megn⟩). Every verb has one; a modal's is its infinitive, so megn and welln show theirs twice. AUX is left
  out (hobm / ghobt, sein / gwesn would help; the AUX modals would show doubles).
- **Regularised** forms (blocking off: listed forms and classes passed over) are a learner's plausible errors: kemmt,
  gsecht, gesst, gseit (gwesn), bringt (brocht), versteaht. Three are not errors: gian's *gean* and tian's *tuan* are
  Moser's own variants of the infinitive; Leit's singular cells come out as *Leit* (its class passed over). Stage 6
  would label them regularised: for the owner.
- **Grading:** every alternative of the course's accept sets (546) grades as before. Of 8,571 constructed slips
  (a letter dropped or n, t, e added to each word), 62 change label, none verdict (all stay WRONG): 38 now
  `grammatical` where they were `phonemic` or `lexical` and rightly so (*mein Oma* for *mei Oma*, *sein Mamme* for
  *sei Mamme*, *I zohlt* for *I zohl*); 24 are a homograph's: *sei* typed for the verb *sein* is now "another form", because *sein* is also the
  paradigm's possessive *sei* for him (Acc M). The grader keys forms by spelling; the expected token's lexeme is not
  asked.

## Engine changes

- **`stemmed`** (language.schema.json; one optional key): the categories whose string forms are stems. `realise`
  skips the citation shortcut for them, so the citation cell goes through the rules like any other
  (packages/core/src/lexicon/realise.ts, three lines); the lemma check (`nabu.forms.check`) realises such a lexeme's
  citation cell through core, as it does a radical form's (pipeline/src/nabu/forms.py); the Data page names the key's
  kind (lexicon-data.ts). A language without the key realises exactly as before. Vectors on zz, an invented language:
  conformance/realise-stemmed.json (6); a pytest on bar's lexicon: pipeline/tests/test_stems.py.
- Nothing else: classes, rewrites with `when`, comma values and listed stems said the rest.

## Vectors

conformance/realise-bar.json (87): a vector per branch of every rule and rewrite, the listed and pinned forms, and the
two-lexeme tokens, each from a form the course writes (the note names it), else Moser's or Claude's, said so.
conformance/spell-bar.json (8): the identity, case and punctuation as the profile keys a word, å read as o, no
alternatives. Both harnesses pass over every file of conformance/ (1,344 TS tests, 1,345 Python).

## What the course disagrees with, for the owner

- *hoasch* (2sg), which the course wrote *hoaßt* until 2026-12-05 (changed to the rule, as Moser's *muasch*).
- *koane* for her (Acc F) where Moser writes *koa Folge*; Moser's *koane* is the plural.
- *konn*, *konnsch* where Moser has *kunn*, *kannsch*; *mogsch* where he has *maggsch*; *ins* where he has *uns*
  (the dative and, since #186, the accusative);
  *tat* where he has *tetn* (Deutschn.). The course's forms are listed as written.
- *törggelen*: -en after l, as Moser's headword (listed).

## What waits for the owner

- Every branch and class (REVIEW), above all Claude's: the adjective endings, the possessives' -n (*mein*, *dein*),
  the past's and the subjunctive's 2pl, *du ratsch* by the sibilant rule, the participles of
  verbs the course never writes in it (gfundn, gsungen, verstondn, geton, the AUX modals' infinitive), *siach* for the
  command.
- Whether the course should introduce the unmarked values (present cells would ship) or paradigms.py should treat them
  as taught.
- Moser's noun-plural defaults by gender, for nouns with no class.
- The 24 *sei*/*sein* labels: a grading question (which lexeme the expected token is), not a rule's.
- *gean*, *tuan* as free variants rather than regularised forms.

## bar merges lexemes (ADR 0158; 2026-11-29)

bar is the fifth course language in the merge model, after apc, chg, uz and fa. Its tokens chose every value on their
base (a verb's tense and person, a noun's case and number, an article's and an adjective's case, gender and number);
now lexemes merged with the base bring them, and the realisation rules above are gone: each branch is an affix
lexeme's allomorph, chosen by the base's class or part of speech and the word's values as the rule chose its branch.
The rewrites stay and run over the merged word. Every line is REVIEW (the owner was asleep; these are the session's
choices).

- **What a word requires** (language.yaml `requires`): a verb or an auxiliary a form (VerbForm); a tense or a mood
  then a person (`pres`, `past`, `sub` require Person and Number); a noun, a name or an article a number and a case.
  An adjective requires nothing: a predicative adjective is its lemma (the course's tokens of one choose nothing). A
  pronoun required nothing too (a pronoun that never changes is its own: wos, nix) until issue #17: it requires its
  case now (below).
- **Verbs**: `pres` ∅ (the present), `past` ∅ (sein's wor, class `past`), `sub` ∅ (hatt, tat, class `subjunctive`),
  each a zero with no form after a verb of another class, so no other verb gets a past or a subjunctive of its own (as
  the rules' classes kept it); then the person: `1sg` ∅, `2sg` -sch, `3sg` -t (∅ after a past or a subjunctive, the old
  preterite's, and in the modals: er konn), `1pl` and `3pl` -n, `2pl` -ts. The command is a lexeme of its own,
  `imp.sg` ∅ and `imp.pl` -ts (it brings the person itself). `inf` -n. `ptcp` is a circumfix: g- … -t, g- … -n after
  a strong verb, -n alone after a modal (its infinitive); the g- is the allomorph's `prefix` (the engine's, below),
  and the rewrites drop it before b d g k p t z and ver- as they did.
- **Nouns and names**: `sg` ∅ (none after Leit: an allomorph that is `none`, so its singular cannot be made), `pl` by
  class (-er, -n, ∅; a noun of no class has no allomorph, so no plural the rules give, as before). The cases are
  zeros, `nom`, `acc`, `dat` (Weiß 44–48: the noun marks no case, the article does), written after the number on
  nouns, names, adjectives and articles (they `needs: [Number]`, so they stand outside it, whatever order the lexemes
  are added in: ADR 0158, amended 2026-12-01), and onto pronouns, whose listed forms hold them (mi, mir, Eana).
- **Adjectives and articles**: their gender and number are a lexeme (the owner, ADR 0158 §1: an adjective is
  underspecified for gender): `ms` (-er for the subject and -n otherwise on an adjective, -e for the subject after
  der; -n for him and to him on a, koan, mei; ∅ on an article for the subject), `fs` (-e on an adjective, -n in the
  dative; ∅ on a, koan, mei, and -er to or for her: koaner, meiner, ihrer, beside a's listed ar; #252,
  Claude's), `ns` (-s on an adjective, -es after an s-sound by the rewrite, -e after 's, -n in the
  dative; -n to or for it on a, koan, mei), and `pl` (an article's plural, its listed di and koane, -e on
  koan and the possessives: meine, ihre; an adjective's -n
  after di and -e elsewhere). der's forms are listed and hold the lexemes whose values they have (a form stored for
  the merged word).
- **Strong and weak** (#179): the article brings its definiteness onto its noun's phrase (language.yaml `phrase`,
  DET `brings: [Definite]`; a noun's phrase is `Ind` by `default`, with koan, a possessive or no article), and an
  adjective agrees in it, through a zero of its own: `def` after der, di, 's (the weak endings), `ind` elsewhere (the
  strong). Weiß (1998, p. 84) states it for Bavarian as a whole (roude Haisa, de roudn Haisa); Moser (2015) has di
  hålbe Årbit, in eigenen Såck, di gånzn Lehrer. UD gives Definite to Scandinavian adjectives so; the zeros are
  Claude's (REVIEW). docs/rules/bar-phrases.md tables every cell. No sentence writes an adjective after der yet.
- **olle** has a class of its own, `plural-det` (a determiner said only of several): `pl` is ∅ after it and `ms`
  none, so its singular cells give nothing (the masculine's zero would have given olle).
- **The tokens**: a converter listed the lexemes that bring each value set on 1,445 tokens (NOUN 330, AUX 276, PRON
  273, VERB 226, DET 216, PROPN 104, ADJ 20); the compiler folds them back into the base's values, so every unit of the
  bundle is byte-identical. The token check gives the same report as before, line for line but the affixes' own
  (which have allomorphs only): **2,071 tokens, 1,669 given exactly, 402 by a listed or pinned form, 0 unaccounted**.
  Every token is complete, and every token's lexemes, picked in any order, merge back as written
  (packages/core/test/merge-order-bar.test.ts).
- **Still choosing values** (REVIEW): what a fused token writes onto its base, a word of its own with no `on`: the
  clitic 's (es.it, Case=Nom: geat's, gip's, isch's, regnet's, schneibt's; 23 tokens) and the article's n (der:
  afn, mitn, with its case, gender and number; 16). A token has one base, and they are not it. Since 2026-12-15
  (issue #17) they merge too: a bound lexeme the base's word cannot take merges onto the word of its own it is written
  beside (core `realiseToken`, `tokenHosts`), so geat's lists `es.it` + `nom` and afn `der` + `ms` + `dat`|`acc`. A
  pronoun requires its case (`PRON: [Case]`): des, wer, eppes take `nom`, wos and nix `acc` (61 tokens).
  Issue #106 checked each token's clause: des, wer and eppes are every time the subject or the predicate of isch,
  bin, koschtet or tat … gfolln (nominative); wos and nix are every time the object (Wos trinksch du?, Sie hot nix
  gsogt), Nix answering Wos mochsch du? as its object (accusative). The forms say nothing of it: Bavarian keeps the
  nominative, the dative and the accusative, and the neuter's nominative and accusative are one form (Weiß 1998,
  pp. 46-47), so the case is the clause's, as a noun's is.
- **What ships**: the units are byte-identical; the lexicon changed. NOUN lost its accusative and dative singular
  cells and PROPN all its cells: a cell that only zeros stand in says nothing (core's strict paradigm, as apc's), and
  a bar noun's case is a zero (the paradigm is its number now: Kind, Kinder). DET gained the dative feminine and the
  three plurals: der's der and di, a's ar, koan's koane, olle's olle (a listed form that holds a lexeme which writes
  letters elsewhere is an inflected cell). olle gained a paradigm (its plurals) and a regularised olle for the
  masculine singular (its class passed over); Leit lost its regularised singulars. No verb's paradigm changed.
- **Engine** (acbbcb8b, its own commit): an allomorph's `prefix` (a circumfix's part before the base), an allomorph
  that is `none` (a defective paradigm), and `own` read by an allomorph's condition (for sk); an affix whose every
  allomorph is chosen by its context (bar's plural) starts with no first guess. Vectors:
  conformance/realise-allomorphs.json, on an invented language, in both harnesses.
- **conformance/realise-bar.json** lists the lexemes so: every expected form and status is unchanged; the steps are
  the rewrites' alone (merging a lexeme is no rule).

### For the owner

1. The person endings are one set for the present, sein's past and the subjunctive (3sg ∅ after a past, as the old
   preterite had it), each tense and mood a zero; the alternative is an ending per tense (apc's perf-1sg).
2. The command as lexemes of their own (`imp.sg` ∅, `imp.pl` -ts), not a mood zero with the person endings (2sg ∅
   after it, -sch elsewhere).
3. The participle as one circumfix lexeme (g- … -t), not two lexemes, one of which would bring nothing.
4. The noun's case as zeros (the case a token chooses is its phrase's): the noun's paradigm no longer lists its
   singular cases. Whether a noun should merge a case at all, or its tokens stop choosing one (a change to the units).
5. `ms`, `fs`, `ns`: an adjective's and an article's gender and number as one lexeme each, the case a zero after it;
   the alternative is a portmanteau per case (an article's an is ms + acc there).
6. olle's class `plural-det`, and its regularised masculine singular.
7. The clitic 's and the article's n in fused tokens merge their values onto themselves, within the token (#17).
   The cases of des, wer, eppes (nom), wos and nix (acc) were checked clause by clause in #106 (Weiß pp. 46-47).

## Irregulars to a minimum (2026-12-08)

400 listed tokens to 377 (each orthography counted; 47 listed forms to 37). Four patterns became rules, every one
REVIEW:

- **Class `ablaut-iii`** (trinkn, findn, singen, schwimmen, helfn): the participle's stem vowel is u where the stem has i before a
  nasal, o where it has e before l or r (`rule:bar-ablaut|u`, `|o`), as German's third ablaut series. The course has trunkn
  and gholfn; gfundn, gsungen, gschwummen and gstorbm (sterbm, 2026-12-25) are Claude's.
- **Class `ian`** (gian, tian): ea and ua are said ia before the -n of the infinitive and the plural's we and they
  (`rule:bar-ian|ea`, `|ua`; Moser: gian [gian¹], gian mer; tian), but i gea, er geat, er tuat.
- **The third person's fusion** in class `e-i` (`rule:bar-third-fusion|b`, `|m`): gib+t is gip, kimm+t is kimp
  (Moser: gip, kimp). The 2pl keeps its b (gebts).
- **`pl` after class `ein`** takes -e where the determiner is a negative or a possessive (koane, meine; Moser: koane
  Taschn [Pfoat]); *a* has no plural.

The floor (377 tokens) is suppletive: sein (bin, bisch, isch, seids, wor, gwesn), the definite article (di, der, 's,
in), hobm (hon, ho-, hatt), the pronouns' cases (mi, mir, di, dir, ins, Eana, sie), the modals' singular (konn, mog,
muaß, will), gian's and versteahn's participles (gongen, verstondn), bringen's brocht, tian's tat and geton, sechn's
siach, Bua's Buabm, a's ar, koan's feminine koane (Moser: koa Folge: for the owner) and törggelen's infinitive.
Since the pronouns merged their case (2026-12-08), sie's accusative is the case lexeme's, not listed: 376 tokens.

## Phrases as tuples (2026-12-15, issue #18)

ADR 0170's amendment: eight of the nine phrases that stored a whole form are tuples of their words' lexemes, each with
its spelling stored beside it: a bissl [a, bissl], griaß di [griaßen, du], griaß enk [griaßen, es], griaß Gott
[griaßen, gott], pfiat di [pfiat, du], pfiat enk [pfiat, es], guate Nocht [guat, nocht], guatn Morgn [guat,
morgn.noun]. New lexemes (REVIEW): bissl (PRON, PronType=Ind, as German UD tags ein bisschen's), griaßen, gott,
morgn.noun (morgn stays the adverb, tomorrow), and pfiat, a frozen command (behüte) that never inflects (`requires:
[]`): Moser writes pfíati as one word and lists no verb pfiatn. griaß stands as its stem, its form unsaid (an
imperative, by Moser's gríaßt enk, or the old optative: left to the owner). es (2pl) lists enk as its accusative and
dative (Moser: enk), so di and enk are du and es + acc, and es's nominative is now heard (s.u03.15 Hobts es Kinder?
lists nom as a part). guate and guatn list fs or ms + acc. Left whole: vergelts Gott, whose verb and 's are one
token written without the apostrophe the clitic's allomorph has (its tuple would be [vergeltn, es.it, gott]).

Issue #107 (the owner: names that can be tuples should be) leaves it whole for now, for a reason of the engine. As
[vergeltn, es.it, gott], its token Vergelts listing es.it (surface s) and acc as geat's does, the token check passes
(word 0 is vergelt's, and the profile reads the apostrophe as punctuation), but the token realised whole is no form:
two of the phrase's words could take the 's (vergelt's, Gott's), and a token cannot say which word of its phrase it
writes, nor write two of them. Once one can, it is that tuple, with a new verb vergeltn (to repay) standing as its
stem, its form unsaid, as griaß does.

Done (issue #120, 2026-12-15): a word of a phrase that a token lists itself is written fused onto its neighbour in
the phrase, as an affix joins its host (`phraseWords`: the word before it, or the one after where it merges before its
host), and that neighbour is the word the token writes. So vergelts-gott is [vergeltn, es.it, gott], its token
Vergelts `[vergelts-gott (surface Vergelt), es.it (surface s), acc]` (vergelt's, the apostrophe left out), Gott the
phrase's last word; realised whole it is vergelt's Gott. New verb vergeltn (to repay), its form unsaid as griaß's (REVIEW:
Claude's; Moser gives the phrase).

## Sources

Moser, *Wörterbuch der Südtiroler Mundarten* (2015), by headword and appendix (Buchstaben und Lauten; Fachausdrücke:
Assimilation; ge-), through the library notes `nabu/notes/bar/survey.md`; Weiß, *Syntax des Bairischen* (1998), pp.
44–48 (case on the article, the dative's -n), 50–54 (the substitute infinitive), 101 (clitic 's). The course's own
forms where neither has a form; the rest Claude's.

## Gate hosts (2026-12-18, issue #188)

Twelve gate targets had no word the lessons leave to a gate (ADR 0173: a gate tests an atom on a word its track's
lessons never write with it). Each now has one, every choice REVIEW:

- **Plural classes on taught nouns** (no new sentence): *Buach* pl-er and umlaut (Biacher: -er and ua to ia, as Moser's
  Jecher [Joch] and Fias [Fuas]), *Gortn* pl-zero and umlaut (Gertn, as his Falbedn [Falbodn]), *Stube* pl-n (Stubn,
  as his Achn [Ache]). Their plurals are Claude's by those patterns. Lessons write them singular; gates ask the plural:
  pl-er, umlaut|ua and |vowel, pl-n, plural-e|drop. With a third word for umlaut|ua and plural-e|drop, main's lessons
  write two (ADR 0172's ruling of 2026-12-16): u03 now writes Briader and u05 Stubn, so main's umlaut|ua gates moved
  from Briader to Biacher, and Schelln stays plural-e|drop's gate.
- **New verbs**, taught in forms without the atom on both tracks: *betn* (Moser: betn; er betet, epenthesis|t),
  *segnen* (Moser: auf|segnan; er segnet, epenthesis|nasal), *schwimmen* (Claude's; gschwummen, ablaut|u), and on
  closed-first *wischn* (Moser: wịschn; du wisch, sibilant|sch) and *lossn* (Moser's låssn; du losch, sibilant|ss).
  Moser's own plosive-and-n and i-and-nasal verbs (zwognen, tiftnen, schịntn, aug|singen) are too rare for A1.
- **Left to gates on closed-first, as on main** (option 2): umlaut|au (Meis) and third-fusion|m (nimp). Moser attests
  no au noun with an umlaut plural the course could take (Sei would spell the possessive sei; Bam and Tram have no au),
  and only kemmen and nemmen fuse mm and -t. cv04's mice and cv09's innkeeper were reworded to forms without them.
- Moser's *gebeitet* [beitn, to lend; not *betn*] keeps the participle's g- before b, against `rule:bar-ge|plosive`.
  Ruled by Moser (#222; the owner defers to him, 2026-12-20): his ge- entry says the g- fuses with a following plosive
  or affricate only in some dialects, varying by region, so *gebeitet* is a dialect keeping it, not an exception. The
  course writes the fusing dialects throughout (kemmen, brocht, kaft), so the rule stands and *betn*'s participle is
  *betet*. Weiß (1998), the library's other Bavarian source, is a syntax and has nothing on ge-.
