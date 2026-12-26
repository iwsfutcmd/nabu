# Rules in a lexicon: Levantine Arabic (apc) in the merge model (2026-11-28)

apc is the first course language converted to the merge model of [ADR 0158](../adr/0158-morphology-is-merging-lexemes.md),
as [ADR 0159](../adr/0159-learning-merged-lexemes.md) step 2 asks. Its tokens no longer choose a verb's, an adjective's
or a noun's values: they list the lexemes that bring them. Every lexeme here is REVIEW; the forms are Kline (2022), as the
realisation rules they replace had them (p. 95-104, 122-142, 157-166).

## The owner's rulings (2026-11-28)

1. The he-past is a zero lexeme (`perf-3ms`) that brings the perfect and he, beside -et, -o, -t.
2. The subjunctive is a zero (`sub`) beside the indicative's b- (`ind`); the person prefix requires a mood.
3. The I-prefix is one lexeme (`impf-1sg`): (a)-, its alef the seat of a word's first vowel. After b- the alef is not
   written (a sound rule, `rule:apc-prefix-vowel|b`; ADR 0167, 2026-12-02): before, its allomorph was chosen by `ind`.
4. Adjectives, participles and nouns that choose gender share one set of agreement endings: `fs` -e, `pl` -in, `ms` ∅.

And, from arb (the owner, 2026-11-26/27): a null lexeme stands where the language has a gap; the past's endings and the
present's prefixes bring their aspect themselves; the command is the null beside the present's prefix.

## The lexemes (packages/katantra/languages/apc/lexemes.yaml)

- **The past**: one ending a person, each bringing Aspect=Perf with its person, gender and number, and choosing the
  past stem (`perf-1sg` -t, `perf-1pl` -na, `perf-2ms` -t, `perf-2fs` -te, `perf-2pl` -to, `perf-3ms` ∅, `perf-3fs`
  -et, `perf-3pl` -o). The endings that begin with a consonant choose the short stem (`perfect-short`, `perfect-ay`).
- **The present**: a person prefix bringing Aspect=Imp and choosing the present stem (`impf-1sg` a-/∅, `impf-1pl`
  n-, `impf-2` t-, `impf-3` y-, `impf-3fs` t-), its mood before it (`ind` b-, `sub` ∅), and where the prefix brings
  no number, an ending (`fs.verb` -i, `pl.verb` -o, `ms.verb` ∅).
- **The command**: `imp` ∅ (Mood=Imp, Person=2), on the command stem, with the same endings.
- **The participle**: `ptcp` ∅ (Aspect=Part), `pass` ∅ (Voice=Pass) after it, then the agreement endings.
  `ptcp` selects the `participle` stem and `pass` the `passive` one, falling back to `ptcp`'s where a Form has
  none. The passive participle follows Kline (2022, ch. 19, p. 139-145; the owner on #445, 2026-12-20): **no
  transitivity condition** (his maf3oul examples include mawlou3, from wele3, a verb of becoming), so every Form I
  verb has one, **except the hollow ones**: language.yaml states a `passive` stem that is `none` on the hollow class,
  so the cell is a gap (no-rule: no paradigm, atom or gate asks it) where the rules gave مَقْوُول, maqwūl, before.
  **Form VII** has no `passive` stem: its passive participle is its active one (menfe3el, mnkeser; Kline p. 127-128,
  143). Form VII's stems (nkasar / yenkeser / mnkeser, p. 89-91) came with it, and nkasar (√كسر + انفعل) is in the
  lexicon for the vectors; the course writes no Form VII word yet. Forms III, VIII and X have passive participles of
  their own (mfe3al, mofta3al, mosta3mal: p. 141-144) and no participle stem here yet: when one is added, its passive
  stem must come with it, or it would fall back to the active participle as Form VII's does. Form V's are hardly used
  and IX's not (p. 142-143). Vectors `realise/apc/passive/*`, `realise/apc/nkasar/*`. REVIEW.
- **Agreement**: `fs` -e (its ي doubled on a nisba: -iyye; nothing on an invariable adjective), `pl` -in (-iyyin; nothing
  on an invariable), `ms` ∅. They merge onto an adjective or a noun, or onto a verb only as its participle (`on.or`:
  a host with conditions of its own).
- **The colours** (2026-12-04, the owner's answer; Kline p. 10, 13): a7mar, abyad, akhdar, aswad, azra2 are radicals
  of the Form `colour` and the class `colour`. Their stems are named after the Form (`stems: colour`, by the word's
  values): aCCaC (a7mar), CaCCa (7amra, bayda), CuCC (7omr, the helping vowel the marked layer's; a hollow root's
  soud, biD). Nothing selects them: a radical base that nothing selects a stem for takes its Form's own stems where
  it has them (core `realise`). `fs` writes nothing after a stem in long a (`endsIn`, no class: a learner regularising
  says 7amra too), `pl` nothing after the class. REVIEW.
- **7abibi** is 7abib (dear) + `ms` or `fs` + `poss-1sg` (7abibti: the ة as t, `rule:apc-feminine-t|vowel`), as jarti.
- **Phrases made of lexemes** (2026-12-04, the owner: "a series of merges, which should allow it to be subject to
  morphology"): 3a-albak (3a + 2alb), shu-bak (shu + b) and 3mol-ma3rouf (3emel + 3eref) are lexemes whose form is
  their parts (ADR 0145, `ListedParts`). A token names the phrase as its base and lists its own lexemes: each word
  of the phrase merges with them (3a albik: 2alb + `sg` + `poss-2fs`; ma3rouf: 3eref + `ptcp` + `pass` + `ms`); the
  whole phrase in a cell is its inflecting word's, the others in their citation cells. salemtak is salame (safety) +
  `sg` + a possessive (the ة as t). 3emel's command has a listed free stem 3mol beside 3mel (Kline p. 9); b with -ik
  is biki, as fi's is fiki (`poss-2fs`'s allomorph after b; REVIEW). A command keeps its stem's i before -i where
  syncope would leave three consonants at the word's start (3meli, as Kline's drese, p. 161). allah-ybarek stays
  one fixed lexeme for now (the owner, 2026-12-04), its form to a woman listed. kell sene w enta salem is its
  words (kell, sene + `sg`, w, the pronoun of the one spoken to, salem + `ms`/`fs`/`pl`) and `rule:kell-sene`,
  which its sentences use (the owner, 2026-12-04: a phrase rule).
- **Broken plurals as classes** (2026-12-04, the owner's answer): 3elbe, dafter and mefte7 are radicals of a
  pattern (`fe3le` CiCCe/CiCaC, `fa3lal` CaCCaC/CaCeCiC, `mef3al` miCCeC/mCeCiC), each a class whose stems are its
  Form's own: the plural's by Number=Plur, the singular's (and the dual's) unnamed. Kline gives no list (p. 19: they go
  by the singular's sound); the patterns are read off the course's words (REVIEW). A new broken plural goes into one
  of them, or a new class, never a pinned form.
- **A noun's number**: `sg` ∅, `pl.noun` ∅ (its plural is its own form, wlad, or a stored one: a broken plural is a
  principal part), and `pl.sound` for a regular plural by the noun's class (ADR 0167, 2026-12-02; Kline p. 18-19):
  `plural-at` -at, its vowel the singular's last one (siyyarat, marrat; the ة gives way, `rule:apc-feminine-t|plural`),
  `plural-in` -in (m3allmin, mhandsin). Only nouns whose plural is attested have a class; the other feminines in ة wait
  for a list of which take a broken plural. A feminine's ة is t inside a word by rule (3ayelti, sa3ten); no noun stores
  that stem any more (sene keeps its sint, a vowel the rule does not give).
- **The teens** (the owner, 2026-12-15, issue #123; ADR 0170, 0172): 7da3sh to tsa3ta3sh are composites of their unit
  and `ta3sh`, -3sh, a bound lexeme after a numeral whose r is written and not said alone and said before a noun or a
  numeral (-3shar: 7da3shar sene, tmenta3shar alf), chosen by the next word. Each unit stores the stem it takes before
  -3sh (`forms` with `before: {starts: ع}`, listed: 7da-, tna-, tleta-, arba3ta-, khamsta-, setta-, saba3ta-, tmenta-,
  tsa3ta-), so a teen stores nothing its parts give (its form, NUM and NumType=Card come from them). A teen's token lists
  -3sh, which is then one atom on nine words. Sources: Kline 2022 p. 173 (the nine teens, 7da3sh(r) to tsa3ta3sh(r)),
  p. 176 (the r heard before a noun: arba3ta3shr sha5eS); Al-Masri 2015 p. 66 (-ar before a noun: thalathTa3shar ktaab).
  REVIEW: the segmentation and the stems. Al-Masri teaches -Ta3ish as the ending of 13 to 19 and 11 and 12 as words to
  memorize; the -ta- in the stem follows the -t of the unit before ten (as Arabic thalāthata ʿashara against aḥada
  ʿashara), which is why 7da3sh and tna3sh have none.
- **What each merges onto** says the order (ADR 0158 §2, amended 2026-12-01: read off the finished word, whatever
  order the lexemes are added in): b- needs a person, so it stands outside the prefix; -i
  and -o need the second or third person; the pronoun suffixes (`obj-*`, `poss-*`, `la-*`) and w- merge onto a
  complete word, so they stand outside the endings. The clitics state their side (`on.at`: b-, 3a-, la-, hal-, w-
  before; the pronoun suffixes after).
- **What never inflects** states that a word on it requires nothing (`requires: []`: badd, fi, fi.can, lek, lezem,
  3mol-ma3rouf, 3am, ra7.fut). Verbs and auxiliaries require a number (language.yaml `requires`); nouns, adjectives
  and pronouns require nothing yet, since some tokens stand as their lemma.

language.yaml keeps its stems (the command's take `feats: {Mood: Imp}`, so the endings shared with the present choose
them only in the command) and its rewrites, which run over the merged word. It has no `realisation` rules.

## Defaults (ADR 0167, 2026-12-02)

A Form I verb writes its past vowel only where the default misses (language.yaml `vowelDefaults`): from a present in u
or i the past is a, from one in a it is i. 29 of the 42 Form I verbs with both vowels take the default; the 13 that write
theirs are 2ata3, b3at, fata7, mana3, dall (a-a), lebes (i-u), 3emel, 3eref (i-i) and the hollow verbs in e (kan, shef,
fi2, nem, khayef). Lebanese gutturals do not predict a-a (le3eb, sme3, tele3, rebe7, de7ek are i-a). The bundle was
byte-identical before and after the vowels were taken off.

## The tokens

A token lists the lexemes it writes; one merged into its base has no `surface` (its letters are inside the base's,
as the rules spell them), and a base that writes the whole token has none either:

```yaml
{surface: بيشربوا, lexemes: [{lexeme: ind}, {lexeme: impf-3}, {lexeme: shereb, base: true}, {lexeme: pl.verb}]}
```

The compiler folds such a token into the shape every other step reads (`_fold_merged` in compiler/build.py): its
base's values are what those lexemes bring (`realises`, read from the lexicon), so bundles are as they were; the
token check realises the lexemes themselves (`Site.merged`). A paradigm's cell is realised through the lexemes
that bring it (core `mergeFor`); a cell no lexeme inflects (none writes a letter, chooses the stem or stands in a
zero beside forms it writes elsewhere) is listed only as the citation, so a noun's plural is never its singular.

## The conversion and its proof

The converter asked core's `mergeFor` which lexemes bring each value set apc's tokens chose (595 sets, all found),
rewrote 4,034 tokens, and was checked three ways:

- every one of the course's 8,162 tokens, folded as the compiler folds it, equals the token it was;
- the compiler's token check gives every token the same verdict (8,073 given by the rules, 89 by a stored form; the
  phrase 3mol ma3rouf now reports its word's form rather than the whole phrase's, still given);
- the apc bundle is byte-identical (same hash), and so is every other course's.

conformance/realise.json's 92 apc vectors list the lexemes the same way, every pinned form unchanged; only the
endings' rule steps are gone (merging a lexeme is no rule; the rewrites remain).

## Still choosing values

- The demonstratives (hayde) and the phrase interjections (kell-sene, 3a-albak, shu-bak: 22) still choose values on
  their base. A personal pronoun's gender and number are its own, stored in the lexicon (enti, hiyye, ento, henne,
  nehna; the owner, 2026-12-08): apc pronouns have no case to merge.
- The dual's tokens (yom + -en: 18) choose `Number: Sing` on the base beside `dual`, which writes its own letters.
- el- states no side: the course writes it before a noun and after a preposition (3al). The rules explorer places it
  where the course writes it more often.

## No pinned form left (2026-12-05)

The lexicon's last eleven pinned forms are gone. Ten were spelled-only copies the rules already give (ق, اعزم, بتعرف,
بعرف, دقّو, فهمتو, جارت twice, جرّب, رفيقت): the bundle built without them was byte for byte the one with them. The
eleventh was nisi's he-past نِسِي (Kline: nise / yensa, p. 163), which the rules gave as نَسَا. It is a rule now: a
Form I defective verb whose past is i (the default from a present in a) takes `1ِ2ِي`; 2ara, Kline's "irregular
defective" (p. 78), writes its past a and keeps `1َ2َا`. Vectors `realise/apc/nisi/*`, `realise/apc/2ara/*`. Only
nisi's paradigm changed: she and they forgot are now from the i-stem (neset, neso; they were naset, naso), and its -ay
forms (nasayna) are still the a-verb's. Both REVIEW against Kline's defective tables (p. 98).
