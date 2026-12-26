# Slovak: rules in a lexicon, as built (2026-11-25)

Stages 1 to 4 of docs/rules-design.md for courses/sk, as apc had them. Every rule, branch, class, listed form and the
profile's `spell` is REVIEW: drafted, not signed off. The sources are cited by page in packages/katantra/languages/sk/language.yaml.

## Counts

- **Lexemes:** 459, each with a lexical form; `form.projection` 0 of 459 mismatched.
- **Tokens:** 2,873 checked (one orthography): 2,140 given by the rules, 733 by a listed form or stem, 0 unaccounted.
  `nabu forms ../courses/sk` takes about 9 s. sk compiles with 0 errors and 0 warnings.
- **Rules:** 38 realisation rules with 340 branches; 71 rewrites in 17 rules; 25 classes.
- **Listed:** 238 forms and stems on 58 lexemes (statement `llm:` draft). **Pinned:** none. `nabu forms prune` took
  all 530 pinned copies the generator had written; it kept none.
- **Paradigms:** 326 lexemes. Cells: NOUN 12, PROPN 10, ADJ 24, DET 9, ADV 1, VERB 23, AUX 10. 4,695 cells spelled and
  406 null. `regularised` on 107 lexemes. `principalParts`: VERB, the 1sg and the 3pl present (robím, robia), as KSSJ
  cites a verb. No `form.spelling-script`.
- **Lexicon file:** 284 to 390 KB (17 to 35 KB gzipped).
- **Vectors:** conformance/realise-sk.json has 377 Slovak vectors, at least one a branch, and 9 for the engine on an
  invented language. conformance/spell-sk.json has 14. Both harnesses pass (1,657 TS, 1,658 Python).
- **apc unchanged:** its bundle manifest is byte for byte the same, and its check is still 5,470 / 5,391 / 79 / 0.

## Lexical forms and spelling

- A form is the lemma's spelling with a boundary before the ending the lemma is cited in: žen+a, pekn+ý, mest+o,
  vysvedčen+ie, centr+um, dobr+e. A verb has a boundary before its theme and before -ť: vol+a+ť, rob+i+ť, vid+ie+ť,
  stretn+ú+ť, nies+ť, pi+ť. Phrases keep their space (vol+a+ť sa). Names keep their capital.
- ď, ť, ň and ľ are written with the caron wherever an alternation shows them soft: choď+i+ť, viď+ie+ť, treť+í,
  korčuľ+e, kaviareň. sk-Latn/standard's `spell` (`from: lexical`) is the identity, except one rule: the caron is
  dropped before e, i and í (Mistrík p. 14). d t n l that stay hard before e or i (teraz, ten) are written without a
  caron in the form.
- The notation is in language.yaml: Slovak's vowels are letters, and its sets (V, SV, LV, LS, C, SOFT, VEL, TH …) are
  named there. This uses fe8f0dd (`notation` with no vowel signs).
- The ending the lemma is cited in gives way to the cell's ending (rule:sk-ending: žen+a+y becomes žen+y). The
  infinitive's theme and -ť give way to the present's and the imperative's endings (rule:sk-infinitive|theme,
  |ending). sk declares no `stemmed`. bar's `stemmed` (cfc8b80, cherry-picked here because a7ea75a needs it) would
  make a string form a stem; here a form is the whole lemma, and its ending yields at the boundary.

## Rules and branches

Branches are named by cell (nom-pl, acc-m-anim, 1sg, imp-2sg …) or by what they do.

- **Nouns** (Mistrík p. 27–45). The rule is chosen by the lexeme's own gender and animacy (`own`, below) and its
  lemma's ending: sk-noun-chlap (a masculine person), -animal (chlap's singular, dub's plural), -dub, -stroj (a thing
  ending in a soft consonant), -zena, -ulica (after a soft consonant or i), -dlan (a feminine ending in a consonant),
  -kost (a class), -mesto (and -um loans), -srdce, -vysvedcenie, -dievca. Proper names: -name-adjectival (Tajovský)
  and -name-adjectival-f (Tóthová), and the ordinary noun rules otherwise. sk-plural-only gives no singular.
- **Noun rewrites.** sk-noun-chlap: nom-pl-ovia (given names, nouns in -o, the class pl-ovia), nom-pl-ia (-an, -teľ,
  the class pl-ia), nom-pl-c (k to c, ch to s), ins-pl-ami. sk-noun-dub: ins-pl-ami (stems in m, fleeting vowels),
  gen-u, loc-u (after k, g, h), loc-i, stroj. sk-fleeting (otca, lístka, dňa), sk-shortening (stola, chleba, rada).
  sk-genitive-plural: zero, ce, i, lengthen (síl, rúk, žien, jabĺk), insert-e (vajec), insert-o (látok), insert-ie
  (matiek, sestier, okien, izieb). sk-soft: ia, j (televíziám, stoja).
- **Adjectives** (p. 49–53): sk-adjective (pekný), sk-adjective-soft (cudzí), sk-adjective-short (rád, the
  nominative only), sk-comparative (cmp, sup, and its declension: naj-, -ší, -ejší), sk-no-degree. Rewrites:
  sk-comparative|k (sladší), |ejsi (after a cluster or a long syllable, and the class ejsi).
- **Adverbs** (p. 96–97): sk-adverb-comparative (-šie, naj-). Irregular ones are listed.
- **Verbs** (p. 77–94). The present and the imperative are chosen by class first, then by the infinitive's ending:
  athematic, e, cesat, zut, niest, triet, vidiet, kricat (classes), then pracovat (-ovať), chudnut (-núť after a
  consonant), rozumiet (-ieť), robit (-iť), chytat (-ať). Each has branches 1sg … 3pl, imp-2sg, imp-2pl and imp-1pl.
  Also sk-past (the -l form: m, f, n, pl), sk-passive (-ný, declined as pekný; class passive-ny), sk-future (byť,
  ísť), and sk-no-imperative. Rewrites: sk-present-pracovat|uj, -cesat|alternation, -niest|root, -chytat|soft
  (vraciam); sk-past|nu (stretol), |iel (išiel), |ol (niesol, mohol), |ie-e (videl); sk-imperative|i (zapni, pošli).
- **Across categories:** sk-rhythmic|long and |diphthong (krásna, čítam, píšu; not the genitive plural's -í or the
  3pl -ia, p. 35–38, 83, 92), and sk-negative (ne- written with the verb, p. 106).
- **Rules that give nothing:** sk-no-degree, sk-plural-only and sk-no-imperative have a single exponent that no
  wanted cell has. So the strict paradigm gives null for prvý's comparative, Vianoce's singular and musieť's command.

## Classes (lexemes.yaml `classes`)

Classes are used only where gender and ending do not settle the paradigm. Each has REVIEW and a page in language.yaml.

- Nouns: animal (kapor, rak), fleeting (14 nouns), shortening (chlieb, rád, stôl), gen-u (28 masculine things: dom,
  čas, čaj …; Mistrík gives no precise rule, p. 31), loc-i (hotel), stroj (the months in -r and -l, peniaze), pl-ia
  (brat), pl-ovia (otec), kost (jar), plural-only (Košice, narodeniny, peniaze, Tatry, Vianoce).
- Adjectives: short (rád), no-degree (13: ordinals and relational adjectives), ejsi (unavený).
- Determiners and numerals (2026-12-08): ten (ten), pronominal-soft (môj, tvoj, náš, váš), pronominal-hard (jeden,
  všetok), dva (dva), tri (tri, štyri).
- Verbs: athematic (jesť, vedieť, povedať), e-present (11), cesat (písať and two compounds), zut (piť, žiť), niest
  (niesť, viezť, riecť), triet (pozrieť), vidiet (vidieť, sedieť, musieť), kricat (ležať, pršať, spať, stáť), ist
  (ísť and three compounds), no-imperative (musieť, môcť, chutiť, pršať, snežiť), future (byť, ísť), passive-ny
  (napísať, zapísať, vydať).

## Listed and pinned

- **Listed (238):** forms the rules do not make. Personal pronouns ja, ty, on, ona, ono, my, vy have full tables with
  their free variants (mňa/ma, jemu/mu, …). Also čo, nikto, niečo, nič, kto (by citation). Determiners môj, tvoj,
  náš, váš, ten, tento, všetok fill every DET cell the bundle ships; the rest are listed where the course writes them.
  Numerals: jeden, dva, tri, štyri (dvaja, dvoch …). Nouns: človek (ľudia), dieťa (deti), deň (dni, dní), peniaze
  (peňazí), pani, večera (declined as ulica). Verb stems: byť (present whole; bud-, bo-, buď), ísť (id-, jd- after
  ne-, pôjd-, choď, iš-, š- after ne-), prísť, odísť, prejsť, jesť, vedieť, povedať, chcieť, môcť, pomôcť, dostať,
  pristať, pozvať, stáť, riecť; poď (poďte, poďme). Comparative stems: lep-, hor-, väč-, men-, kraj-, vyš-;
  adverbs lepšie, krajšie, bližšie, viac/najviac, menej/najmenej, ďalej/najďalej.
- **Citation cells (18):** pluralia tantum and halušky, korčule in Nom Plur; the pronouns in Nom; by in Mood=Cnd; poď in
  the 2sg imperative.
- **Pinned:** none. No rule is owed.

## Unmarked values (a7ea75a)

`unmarked: {Animacy: [Inan], Case: [Nom], Gender: [Masc], Mood: [Ind], Number: [Sing], Tense: [Pres]}`. No node
introduces any of these values. The cells they add, against a build without them:

- VERB 4 to 23: the whole present (1sg to 3pl, with the negative singulars), the 1sg future, the singular -l forms
  (m, f, n and the negatives), the 2sg command and its negative, and the nominative passive participles. Without
  them the principal parts would not ship either: their cells were dropped.
- AUX 2 to 10: byť's future (budem, budeš, bude, budeme) and its singular -l forms.
- ADJ 19 to 24: the masculine inanimate nominative and accusative singular, the nominative and genitive plural, and
  the nominative comparative.
- DET 7 to 9: the masculine inanimate nominative and accusative singular.

byť's present (som … sú) ships in no cell: it is listed whole, and paradigms.py drops a cell that no rule gives to any
lexeme of its category.

## Engine, schema and compiler changes

- **268819f feat(rules)** (schemas/language.schema.json, generated schema.ts and models.py, packages/core/src/
  lexicon/realise.ts, pipeline/src/nabu/paradigms.py, forms.py):
  - `Condition.own`: a lexeme's own values, stored in its entry or given by its language's defaults. Slovak picks a
    noun's paradigm by its gender and animacy, which no cell carries; `pos` and `class` could not say it.
  - `Realisation.free`: the other free forms of a cell, where blocking took one of several (ADR 0145; the
    pronouns' mňa/ma).
  - A phrase's word is realised alone (`word: k`): volať sa writes volám. paradigms.py counts `own` rules toward a
    category's cells.
- **2f55cc5 feat(pipeline)** (forms.py):
  - The token check accepts a lexeme's other spellings in its own form, where no rule was taken (vo, zo, so, ku
    beside v, z, s, k).
  - The pinned check compares a phrase word by word, counts a cell's free forms, and compares spellings case folded.
- **Cherry-picked:** fe8f0dd (notation with no vowel signs), cfc8b80 (`stemmed`, needed only by a7ea75a), a7ea75a
  (`unmarked`).
- Engine vectors (zz): realise/own/* (5), realise/free/both, realise/word/* (3).

## Where the rules and the course's generator differ

The course agrees with the rules on every token. Over the generator's full tables (in the library, 8,133 cells) the
rules give 7,430 cells the same. The rest:

- **338 cells:** the 13 reflexive verbs. A phrase gets no paradigm.
- **311 cells:** pronoun, determiner and numeral cells that are not listed (only what the course writes, or what the
  bundle ships).
- **54 cells where the rules follow Mistrík or the standard:**
  - Given names and nouns in -o take -ovia and -ami: Dominikovia, Rudovia, Rudami, dedkovia.
  - čašníci, v hoteli, kaviarňam, lotériám, svieť.
  - nešiel (the generator has neišiel).
  - The fleeting-vowel instrumental: otcami, lístkami, piatkami, filmami.
  - pani's panej, and večera as ulica.
  - Írska as a plural.
  - kapry against the generator's kapre: a question for the owner.

## For the owner

1. **kapor's plural:** the rules give kapry (an animal declines as a thing in the plural, as the course's notes say);
   the generator had kapre.
2. **regularised forms for missing cells:** with blocking off a class is ignored, so the defective classes give
   regularised forms for cells the lexeme lacks: 145 cells on 22 lexemes (prvší, Vianocu, musej). Should a defective
   class block like a listed form, or should those cells be kept out of `regularised`?
3. **vo, zo, so, ku:** accepted as spelled variants of v, z, s, k. A rule that reads the next word's first letters
   would say which one; it is rule debt, not pinned.
4. **Reflexive verbs and phrase nouns:** 13 reflexives, plus veľká noc and Štedrý večer, ship no paradigm. A
   phrase's paradigm could be its inflecting word's.
5. **Passive participles:** only for the three verbs whose passive the course writes (passive-ny). No transitivity
   is stored.
6. **Rules with no course lexeme:** none for possessive adjectives (otcov, matkin), hrdina, or the kosť nouns chosen
   by ending (-sť, -c, -s, -p, -v). The dub genitive in -a or -u is a lexical class.
7. **Comparatives:** the rules give bielejší (-ejší after a long syllable), but belší, with the diphthong shortened,
   may be the norm. If so, it needs a listed stem. The course writes no comparative of biely. Only the comparatives
   the course writes were checked against Mistrík.

## Not done

- No glosses for the rule ids, as for apc.
- tento, kto, čo and the personal pronouns are listed only in the cells the bundle ships, not their full declension.
- The genitive plural of a feminine in -ola (kofôl) is left to the general lengthening and was not checked.

## Irregulars to a minimum (2026-12-08)

Every listed form the rules could give was taken out, the declensions they belong to written instead. The owner left
sk to the session ("you have to go solo"): each choice below is the session's, from Mistrík's tables, REVIEW.

- **The pronominal declensions** (Mistrík p. 58-62), as allomorphs of the case and number endings, by class:
  `ten` (the stem t-: toho, tomu, tým, tí, tie; rule:sk-pronominal|ten takes the lemma's en off before an ending),
  `pronominal-soft` (môj, tvoj, náš, váš: -ho, -mu, -om, -ím, -ich, -imi; the stem's ô or á is short before an ending
  that begins with a vowel, rule:sk-pronominal|short: môjho, nášmu, but mojom, našu), `pronominal-hard` (jeden,
  všetok: hard endings, short in the nominative and accusative: jedna, jedno, jednu, jedny; the e or o before the last
  consonant drops, |fleeting; všetok's k is c before the men's -i, |nom-pl-c: všetci). The instrumental keeps naším
  long: á is short before a short vowel only, and the rhythmic rule passes over the class (`notClass`; p. 60: the
  rhythmic rule does not apply to the pronouns' instrumental). 51 listed forms gone, 134 tokens given.
- **The numerals 2 to 4** (p. 63): `dva` (dvaja, dva, dve; dvoch, dvom, dvoma) and `tri` (traja, tri; troch, trom,
  troma, the first of troma/tromi), their forms dv+a, tr+i, štyr+i, the lemma's vowel giving way to the ending as a
  noun's does (rule:sk-ending); no singular (`none`, as plural-only). štyri takes tri's but for štyria and štyrmi,
  listed. 8 listed forms gone (net), 28 tokens given.
- **Listed tokens:** 1,185 to 1,023 (4,330 tokens, both checks 0 unaccounted); listed forms 252 to 193.
- **What stays listed, and why** (the floor): byť (604 tokens: som, je, sú, bol-, bud-), ísť and its compounds (idem,
  pôjdem, choď, išiel; prísť, odísť, prejsť: prídem, prejdem), the personal pronouns (ja, ty, on, ona, ono, my, vy:
  mňa/ma, jemu/mu …: their case is merged, its forms listed), tento (tohto: ten's ending inside),
  chcieť, môcť, pomôcť, jesť, vedieť, stáť, riecť, pozvať (a present stem each), poď, the suppletive comparatives
  (lepší, horší, väčší, menší, krajší; vyšší, whose -sok- goes and s is š, a stem; lepšie, viac, menej), človek
  (ľudia), dieťa (deti), deň (dní), peniaze (peňazí), and štyria and štyrmi.
- **After the pronouns merged their case** (2026-12-08): a listed form that only repeated the lemma is gone where the
  case lexeme now gives it (on, ona, ono in the nominative singular; čo, niečo, nič in the accusative, which is their
  nominative). tento keeps its two (no ending of its own covers them). Listed tokens 1,025 to 969.
- **kto and čo decline by class** (2026-12-08; Mistrík p. 60-61): `kto` (kto, nikto) drops its -to before an
  ending (k+oho, k+omu, k+om, k+ým; the accusative is the genitive), `co` (čo, niečo, nič) its -o (č+oho, č+omu, č+om,
  č+ím; the accusative is čo); the endings are allomorphs of the pronoun case lexemes. Their listed forms are gone;
  niečo's and nič's paradigms are right now too (niečoho, ničím). Listed tokens 969 to 966. REVIEW.
- **Vectors:** 34 new in conformance/realise-sk.json (pronominal/*, numeral/*), naším, mojím and the singular's none
  among them; no old vector changed.

## sk merges lexemes (ADR 0158; 2026-11-29)

sk is the sixth course language in the merge model, after apc, chg, uz, fa and bar. Its tokens chose every value on
their base; now lexemes merged with the base bring them, and the 38 realisation rules are gone: each rule's exponents
are the allomorphs of the affixes that bring those values, written from the rules by a converter, rule by rule in the
order they were tried, each allomorph with its rule's condition (the base's part of speech, class, own gender and
animacy, the ending of what it follows, the word's values) and its exponent's values, the most specific first, as a
rule chose its exponent. A rule that held and had no exponent for a cell is an allomorph that is `none` (the word
cannot be made). The 70 rewrites stay and run over the merged word; the negative's, which wrote ne-, is a lexeme now.
Every line is REVIEW (the owner was asleep; these are the session's choices).

- **What a word requires** (language.yaml `requires`): a noun, a name, an adjective or a determiner a case and a
  number; a verb or an auxiliary a form (VerbForm); a tense then a person (`pres`, `fut`); an agreeing word's
  masculine an animacy. A pronoun requires its case (issue #17, 2026-12-15: it merges its case alone, `nom` … `ins`,
  its number its own, stored or chosen: on, ona, ono; the owner, 2026-12-08), so the reflexive sa lists `acc` and si
  `dat` (66 tokens: Mistrík p. 56 gives sa as the reflexive's short genitive and accusative, si its short dative; issue
  #106 confirmed it); a numeral requires nothing (most never change); `by` requires its mood; jej, ich and jeho (her,
  their, his: the third person's possessive shows no gender or case concordance, Mistrík p. 57), Veľká noc and Štedrý
  večer require nothing (the course writes them as they are).
- **A case and a number are one ending** (fusional: Mistrík's tables), twelve lexemes `nom.sg` … `ins.pl`, each with its
  allomorphs by declension: a passive participle's and an adjective's by gender and animacy (hard, soft, short, the
  comparative's soft endings), a surname's (Tajovský, Tóthová), a noun's by its own gender and animacy, its lemma's
  ending and its class (chlap, dub, stroj, žena, ulica, dlaň, kosť, mesto, srdce, vysvedčenie, dievča; animal, gen-u,
  …). A noun's nominative singular keeps its lemma's ending; žena's and ulica's say -a (Mistrík p. 34-38), which gives
  halušky and korčule, cited in the plural, their singular (haluška, korčuľa), where the rules gave none.
- **An agreeing word's gender** is a lexeme of its own (ADR 0158 §1: an adjective is underspecified for gender):
  `masc`, `fem`, `neut`, zeros, and a masculine's animacy `anim`, `inan`, zeros; the case and number's ending reads
  them. On adjectives, determiners, numerals and a passive participle. The order is derived (ADR 0158, amended
  2026-12-01: never the order lexemes are added in): the degree, then the gender (`outside: [Degree]`), the animacy
  (its `has: {Gender: Masc}`), then the case and number (`needs: [Gender]` on an agreeing word, and `outside:
  [Animacy, Degree]`).
- **Degree**: `cmp` -š- (-šie on an adverb), `sup` naj- … -š- (a circumfix: the allomorph's `prefix`), `none` after an
  adjective of class no-degree; the case's ending follows. The rule asked an adverb to end in -o or -e; the allomorph
  asks only that it is an adverb, since a listed stem (lep-, bliž-) has no ending to ask about.
- **Verbs**: `pres` and `fut` (a zero only after a verb of class future: byť, ísť), then the person (`1sg` … `3pl`, by
  class first, then by the infinitive's ending: the paradigms of Mistrík p. 78-94); the command `imp.2sg`, `imp.2pl`,
  `imp.1pl` (`none` after a verb of class no-imperative); the -l form `pst.m`, `pst.f`, `pst.n`, `pst.pl` (-l, -la,
  -lo, -li); `pass` -n- (class passive-ny), then a gender and the case's ending; `inf` (the lexical form is the
  infinitive); `neg` ne- before the verb (what the rewrite rule:sk-negative did); `cnd` for by. The rule for the -l
  form asked that the form end in ť, which a listed past stem (iš, bo, moh) does not: the -l form merges onto a verb
  with an aspect instead (`on.needs: [Aspect]`: by, the conditional, has none), and is `none` after poď.
- **What a rule's condition became**: a rule's `when.own` is the allomorph's `own` (the engine reads it now: an agreeing
  word's cell has a gender too, brought by its lexeme, and a noun's ending must not take it for the noun's own); its
  `ends` and `endsIn` read what the ending follows, which is the base's lexical form, or its listed stem where one is
  listed. Every verb whose present or command stem is listed has a class, which the allomorphs ask first, so no
  paradigm by ending reads a stem. Four conditions changed, each said where it is: the -l form's `ends: ť` (above), the
  adverb's -o or -e (above), a noun's nominative singular where no declension takes the noun (an allomorph after them
  all, the lemma: only pani's), and poď, cited in its command, which no paradigm takes: a class of its own,
  `imperative-only` (it is its command; no negative command, no past, as the rules gave it none).
- **The tokens**: a converter listed the lexemes that bring each value set on 1,965 tokens (NOUN 595, VERB 470, AUX
  396, PROPN 223, ADJ 156, DET 96, NUM 25, ADV 4); the compiler folds them back into the base's values, so every unit
  of the bundle is byte-identical. The token check gives the same report as before, line for line but the affixes' own
  (which have allomorphs only): **2,873 tokens, 2,140 given exactly, 733 by a listed form, 0 unaccounted**. Every token
  is complete, and every token's lexemes, picked in any order, merge back as written
  (packages/core/test/merge-order-sk.test.ts).
- **Still choosing values** (REVIEW): the pronouns, 144 tokens. ja, ty, my and vy choose a number they have of
  themselves (ja is singular), which a case and number's ending would bring again; kto, čo, nikto, niečo and nič a case
  with no number at all; on, ona and ono could merge (a gender, an animacy and the ending, their forms listed), but
  with the others choosing, PRON stays out of the paradigms as before. A case lexeme with no number, and the personal
  pronouns' number as their own, would let them merge: for the owner.
- **What ships**: the units are byte-identical; the lexicon changed. byť's present (som … sú, listed whole) ships now,
  and so do the numerals' listed forms (dva, dve, dvaja; tri, traja; štyri, štyria; jeden, jedna, jedno): a listed form
  that holds an ending which writes letters elsewhere is an inflected cell, where no rule gave it before. halušky and
  korčule gained their nominative singular (haluška, korčuľa). Blocking off (a learner's regularised forms), the
  plural-only nouns gained a singular in -a (Tatra, Vianoca, Košica, narodenina), peniaze a plural in -y and its lemma
  as a singular, and poď an -l form (poďol): their class is passed over there. No other paradigm changed.
- **Engine** (acbbcb8b, its own commit, as bar's): the circumfix (`prefix`), the allomorph that is `none`, and `own`
  read by an allomorph's condition.
- **conformance/realise-sk.json**: the vectors list the lexemes so; a vector whose cell was one of several values (a
  comma) takes the first, a plural with no gender the feminine, and a masculine with no animacy the inanimate (no branch
  it pins asks otherwise); the dievča vectors, on a lexicon of their own, carry the case lexeme their cell merges. Every
  expected form and status is unchanged.

### For the owner

1. Case and number as one ending (`gen.sg`), shared by nouns, adjectives, determiners, numerals and the passive
   participle, its allomorphs by declension and by the agreeing word's gender; the alternative is an adjective's
   endings as lexemes of their own.
2. An agreeing word's gender and animacy as zeros (`masc`, `fem`, `neut`; `anim`, `inan`), the ending reading them.
3. The present's person endings by paradigm (`1sg` … `3pl`, the future's too), the tense a zero (`pres`, `fut` for byť
   and ísť alone); the command and the -l form as endings of their own (`imp.2sg`, `pst.f` …).
4. The superlative as one circumfix lexeme (naj- … -š-), beside `cmp` -š-.
5. žena's and ulica's nominative -a, and with it haluška and korčuľa.
6. The pronouns still choosing (above): since 2026-12-08 they merge their case (`nom` … `ins`), the owner's ruling.
7. `poď`'s class `imperative-only`; `by`'s `requires: [Mood]` and the -l form's need for an aspect (by has none);
   Veľká noc, Štedrý večer, jej, ich and jeho never inflecting (`requires: []`); sa as accusative and si as dative
   (#17; jej, ich, jeho, sa and si confirmed against Mistrík pp. 56-57 in #106).
8. The new regularised forms (Tatra, Vianoca, peniazy, poďol).

## Phrases as tuples (2026-12-15, issue #18)

ADR 0170's amendment (a phrase is a tuple of free words with no stored form): the 21 phrases that stored a whole form
are tuples of their words' lexemes, each with the spelling the form gave stored beside it (nothing derives a phrase's
spelling). The reflexives are the verb and `sa` or `si.refl` (mať sa: [mať, sa]; dať si: [dať, si.refl]); dobrý deň,
dobrý večer, dobré ráno are dobrý and the noun (ráno.noun, večer.noun: the adverbs ráno and večer stay the adverbs);
po slovensky and the other four are po and the adverb. New lexemes, for words the lexicon lacked: obliekať, umývať,
učiť, vracať (the verbs without sa), sadnúť, ľahnúť (without si), opytovať, ponáhľať, páčiť (said only with sa: their
glosses say so), anglicky, maďarsky, nemecky, poľsky, slovensky, ráno.noun, večer.noun (all REVIEW). The one token
that writes dobré lists neut + nom.sg (dobrý alone gives dobrý). The reflexives now ship a paradigm (the verb's,
with its sa or si: mám sa, máme sa), as es tener que does; "For the owner" item 4 is answered for them. Left whole, as names:
veľká-noc (Easter) and štedrý-večer (Christmas Eve).

Issue #107 (the owner: names that can be tuples should be) leaves these two whole for now, for a reason of the engine:
in a phrase's cell core gives an agreeing word the inflecting word's values only for what its category `requires`
(an es adjective's gender and number), and a Slovak adjective requires its case and number alone, its gender (and a
masculine's animacy) brought by lexemes before the ending. So [veľký, noc] with its tokens inflected (Veľká: fem +
nom.sg) ships a paradigm that does not agree (veľký noci, veľký nocou; štedrý večeru), which grading would take as
forms of the word; and Veľká alone, as dobrý deň's tokens are, is veľký. Once the phrase passes its words' gender and
animacy on, both become [veľký, noc] and [štedrý, večer.noun] (new lexemes: noc, Fem, class kost; štedrý).

Done (issue #120, 2026-12-15): a word of a phrase now takes, beside what its category requires of the cell, the
phrase's own values for every feature some bound lexeme brings onto its part of speech (core `agreement`, read off the
lexicon's `on`: masc, fem, neut, anim and inan onto an adjective), and a phrase's own values are its one word of its
part of speech's (core `composeAll`), never a default read off its spelling (Veľká noc was masculine by its -c). So
veľká-noc is [veľký, noc] and štedrý-večer [štedrý, večer.noun], with no form; their tokens list their case (Veľká:
veľká-noc + nom.sg, its feminine noc's). New lexemes noc (Fem, stored: its -c would give masculine; class kost,
Mistrík p. 39) and štedrý (REVIEW). Both ship a paradigm that agrees (veľkou nocou, štedrého večera). The reflexives'
stored Aspect is the verb's, derived now (`lexeme.derivable`): taken out, and no longer a part of the phrase.

## Rules named, atoms on two lesson words (2026-12-18, issue #84)

Every rewrite has a branch and every rule a name (language.yaml `rules[]`, for the gate's feedback, core `gateNames`;
REVIEW). New branches: sk-ending `lemma`, sk-fleeting `drop`, sk-shortening `short`. sk-shortening is one branch,
not one a vowel (ô, á, ie): which vowel shortens is the stem's, so the learner carries one rule (stôl, stola; rád,
rada; chlieb, chleba), and three branches would each have had one word.

65 lesson lines (`llm:claude@sk-atoms-v1`, draft) write a second host for a short atom: the chytať present's 2pl,
3pl and commands (hľadáte, bývajú, počkajte, hrajme, vstávaj), nouns' plurals and genitives (bratia, učitelia,
otcovia, dedkovia, Slováci, čašníci; rozprávok, paradajok, lekárok; izieb; kúpeľní, televízií; domami, týždňami;
lístky, chleby), the past (videla, sadla, jedol, mohol, išiel, prešiel, stálo), comparatives (unavenejšia, sladšie,
ľahšia), náš's short a (našom), čo's stem (čom, niečom), the rhythmic diphthong (kaviarňach, budúcu) and the soft
-ia (televíziami, lotériách). New lexeme: ľahký (light, easy), for ľahší beside sladší. Closed-first now teaches
six of main's words: dedko, čašník, učiteľ, budúci, televízia, lotéria.

Left, one word by nature or a closed word's own: the pronouns' case allomorph `else` (dat, gen, loc, ins: its only
real hosts are sa and si; on, ona, ono are listed by paradigm cells without a number, which give no form), ten's
-en, všetok's c, rozumieť's 3pl and commands (the one -ieť verb of its class; rozumejú, rozumej), vracať's ia (the
one chytať verb with a soft stem), stáť's stoja, hotel's locative -i, dedko's -ami and vajce's genitive plural
(vajec). Main 34 → 16, closed-first 35 → 14; issue #232 lists them.

## Sources

Mistrík, *A Grammar of Contemporary Slovak* (1988), printed pages:

| Topic | Pages |
| --- | --- |
| Sounds and soft consonants | 12–16 (soft d t n l 14; the soft set 16) |
| Nouns | 27–45: chlap 27–29, hrdina 30, dub 30–32, stroj 32–33, žena 34–36, ulica 37–38, dlaň 38–39, kosť 39, mesto 41–43, srdce 43–44, vysvedčenie 44, dievča 44–45, names 45 |
| Adjectives and comparison | 49–53 |
| Verbs | 77–94: classes 78, paradigms 79–84, irregular 85–86, the -l form 86–87, future 88, imperative 91, passive 94 |
| Adverbs | 94–97 |
| Negation | 106 |

KSSJ is used only for principal parts.
