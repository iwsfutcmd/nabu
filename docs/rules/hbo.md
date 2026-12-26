# Rules in a lexicon: Biblical Hebrew (hbo), as built

- Status: built on 2026-11-25 through stages 1 to 4 of [rules-design.md](../rules-design.md), as apc's were. Every
  rule, branch, class, form and statement is REVIEW: drafted from Joüon and Muraoka, *A Grammar of Biblical Hebrew*
  (2011; "JM § n, page") and the course's own words (the Westminster Leningrad Codex), awaiting Ben's sign-off.
  Sections and pages were checked against JM's table of contents and, where a form hung on it, the page itself
  (printed page = PDF page - 47).
- Nothing a learner sees changed: no token, pointing, spelling, lemma, reading, accept set or clip. The bundle
  changes only by its new `cells` and each lexeme's `paradigm` (stage 4).

## Counts

- **Lexemes** (320): 311 have a `form`: 198 strings, 113 radical forms (qal 64, hiphil 23, piel 17, niphal 5,
  hithpael 3, polel 1). The other 9 (the suffixed pronouns and the directional ה) are their 31 allomorphs alone.
  `form.projection` is at zero: 647 spellings checked (each stored form and the 37 allomorphs with a form, in the
  orthography and in its pointed layer).
- **Tokens** (2,452, one orthography): 0 unaccounted. The rules alone give **1,729** (71%, measured before the
  merge). With the free variants below pinned, 1,543 are given exactly and 909 by a form of their lexeme, of which
  186 are the rules' own form, first among its cell's free variants; 70 tokens are accounted for by a free
  allomorph's alternative (`nabu forms`: "by a free variant").
- **Forms** in lexemes.yaml: 297 with a lexical form on 148 lexemes: 285 pinned (rule debt), 12 listed (הָלַךְ).
  Of these 144 hold only before a suffix (`before`), 65 are an uninflected word's (no `feats`), 92 are free variants
  in 42 cells. By part of speech: NOUN 126, VERB 101, ADP 29, PRON 11, NUM 8, ADJ 6, PROPN 6, ADV 4, INTJ 4, SCONJ 2.
  The verb forms pinned whole: wayyiqtol 12, imperative 12, yiqtol 11, jussive 9, cohortative 5, infinitive 3,
  participle 3, qatal 2, weqatal 2, 5 on tokens with no values.
- **Prune**: `nabu forms prune ../packages/katantra/languages/hbo` removed 249 of the 326 spelling-only copies: 248, then after the
  merge one more (הָלַךְ's imperative לְכָה, which sk's check of a cell's free forms finds its listed free form gives).
  The 77 it kept are cells the rules alone do not give (a pinned form with a lexical form gives them): copies, for
  the owner to drop or keep.
- **Paradigms** (bundle format 5): VERB 30 cells, ADJ 3, NOUN 2 (the citation and the construct singular); 229
  lexemes, 3,219 spelled cells, each `[letters, pointed]`. The lexicon file grew from 268 to 390 KB (18 to 42 KB
  gzipped). `regularised` is shipped for one lexeme, הָלַךְ (its I-yod-like forms realised regularly: תַּהֲלֵךְ for
  תֵּלֵךְ, a learner's over-regularisation). No `form.spelling-script` warning.
- **No `principalParts`.** JM (§ 40a n. 3) and Holladay cite a verb by its qatal 3ms, a hollow verb by its
  infinitive construct; neither gives a second part as standard.
- **Vectors**: conformance/realise-hbo.json, 105: 22 `realise/hbo-engine/*` on the invented language zz (the engine
  changes below), 83 `realise/hbo/*`, a branch each: 62 from the course's tokens, 21 constructed (שָׁמַר, דִּבֶּר, טוֹב,
  לְ + יְבֵמֶת) for the branches no token takes, each note citing JM's section or paradigm P2.
  conformance/spell-hbo.json, 27 (each rule of both statements, the course's word as `expected`). Both harnesses pass
  (1,383 TS, 1,384 Python).

## The notation and the spelling

- **The lexical form is the Tiberian pointing** as the course writes it (WLC: no accents, no meteg), letters with
  their dagesh and shin or sin dot; `order` is dot, dagesh, then point. `vowels`: i ee e a aa o u and the hatafs ha
  he ho. **The sign of no vowel is the shewa** (`none`), vocal or silent alike: Tiberian writes one sign for both and
  which a shewa is follows from where it stands (Khan I.2.8; JM § 8); a second sign would make every form say what
  the reading already pins. Where a rule must tell them apart (the dagesh lene) it reads the vowel before: a shewa
  after a short vowel is silent. A word's last consonant is bare. `long` makes a bare yod, he or alef after a vowel
  a vowel letter (no shewa before a suffix: קָרָאתָ).
- **Left to the spelling** (each profile's `spell`): final letter forms; the shewa under a final kaf and under the
  last letter of a final cluster (not a quiescent alef: גַּיְא); the furtive patah (JM § 21c); the dagesh lene of a
  begadkefat that begins a word (a form writes ב first, never בּ). The carrier (U+0640) is never written.
- **hbo-Hebr/tiberian's `spell`** writes the letters (points dropped), which is how grading keys a typed answer; its
  **`vocalized` layer's** writes the pointed text, compared exactly with the course's (E2 below).
- **Free alternatives** (named, read only by the compiler): `spirant` (a first begadkefat without its dagesh after
  a word ending in a vowel, JM § 19c), `dagesh-conjunctive` (a first letter doubled after such a word, JM § 18i),
  `waw-before-stress` (וָ, JM § 104c-d), `plene` and `defective` (holem, shureq or qibbuts, hiriq with or without its
  vowel letter: JM § 7; the tiberian scheme already treats full and defective spellings as free), `plene-ta` (the 2ms
  -tâ, JM § 42f). The first three are the text's, not the word's: the token check cannot see the word before. The word
  before chooses the first two (`beside` in the profile, which the composer and the gate builder read); וָ hangs on the
  word's own stress, so it is not marked (#461, REVIEW).

## The rules (packages/katantra/languages/hbo/language.yaml)

- **Root classes**, the first that holds: iii-he, hollow (II-waw/yod), geminate, i-nun, i-yod, iii-alef, sound.
  Gutturals are template conditions (`radical`, `in`), not classes, so a I-guttural III-he verb (עָשָׂה) is one
  class with a condition.
- **Stems**: 152 templates by binyan, class and conjugation: perf, perf-c and perf-v (before a consonant or vowel
  ending), perf-h (before -tem, -ten), perf-3fs; impf, impf-v, wayy (the short form); impv, impv-v; inf, infabs; ptc,
  ptc-fs, ptc-v, ptcp, ptcp-v. Slots: `perf` (a, ee, o: JM § 41), `impf` (the theme vowel: JM § 44c), `pfx` (a I-yod
  verb's ee or i: JM § 75c-d), `inf` (a hollow verb's u, o: JM § 80). Hollow verbs are cited by the infinitive
  (`citation: {VerbForm: Inf}`, JM § 40a n. 3).
- **Realisation rules** (tokens taking each branch, given or by a form; branches no token takes have constructed
  vectors):
  - `rule:hbo-qatal` (JM § 42, p. 120): 3ms 26, 1cs 16, 2ms 12, 3fs 12, 2fs 5, 3cp 5, 1cp, 2mp, 2fp.
  - `rule:hbo-weqatal` (JM § 43, 119): the same branches and `vav` (14).
  - `rule:hbo-yiqtol` (JM § 44, p. 124), indicative only: prefixes 1s 14, 1p, 3fs, 3fp, 2 12, 3 20; endings 2fs 4,
    mp 3, fp.
  - `rule:hbo-wayyiqtol` (JM § 47, pp. 128-130): the same prefixes (3: 117, 3fs 26) and endings, and `vav` (147).
  - `rule:hbo-imperative` (JM § 48): ms 24, mp 14, fs 9, fp.
  - `rule:hbo-infinitive` (JM § 49): construct 49; `rule:hbo-infinitive-absolute`: absolute 4.
  - `rule:hbo-participle` (JM § 50c, g): ms 37, fs 13, mp 8, fp; `rule:hbo-participle-passive` (JM § 50c): ms 5,
    fs 1, mp.
  - `rule:hbo-construct` (JM § 92): `same` 34, a construct singular that is the absolute, for nouns of the class
    construct-same (monosyllables whose vowel does not reduce, segolates).
  - `rule:hbo-adjective` (JM § 89): fs 4, mp 1, fp.
  - Nouns have no plural rule: the stem changes (JM § 96-97) are each noun's, pinned. A bare `-îm` would have
    shipped a wrong plural (its paradigm cell) for most nouns.
- **Rewrites** (38, in order; tokens): `prefix-alef` (qal 3, shewa), `quiescent-alef` (2, prefix 6: אֹמַר; לֵאמֹר,
  וֵאלֹהֵי), `wayyiqtol` (double 143, alef 2), `article` (double 155, alef 95, qamets 32, he 4, stressed 5),
  `interrogative` (1), `relative` (2), `preposition` (article, shewa 45, hataf 18, yod), `qere` (6: לַיהוָה),
  `conjunction` (shureq 41, hataf 6, he 2, yod 2), `min` (20), `dagesh-lene` (39), `guttural` (helping-vowel 1),
  `energic` (4), `assimilation` (2: נָתַתָּ), `maqaf` (tsere 110, holem 15).
- **Clitics** are lexemes with forms: הַ, וְ, בְּ, לְ, כְּ (each `בְ` in notation), מִן (allomorphs מִ, the next letter
  doubled, and מֵ before a guttural or ר), שֶׁ, הֲ. Their sound changes are rewrites naming the boundary.
- **Suffixed pronouns** (JM § 94, P1 pp. 618-619): each a lexeme whose allomorphs are chosen by what they follow:
  after a bare final consonant the singular noun's series with its vowel on the carrier (-î, -əḵā, -ēḵ, -ô, -āh,
  -ēnû, -əḵem, -ām); else the tail the course writes after the vowel its base piece carries (-î after hiriq, -nî
  after a verb's vowel, -w after yod, -hû after tsere, -nnû after segol, -hā after -ê-, -hem after -ê-). A base whose
  stem changes before a suffix has its stem as a form with `before` (144 of them).
- **Classes** (stated, never shipped): construct-same (11 nouns), qamets-after-article (4: אֶרֶץ, הַר, עַם, גַּן;
  JM § 35f), alef-quiescent (אֱלֹהִים) and alef-quiescent-verb (אָמַר: JM § 24, 73f), qere-adonay (יְהוָה), suffix-plene
  (אַיֶּכָּה, JM § 94h n. 4), suffix-hem (עִמָּהֶם).
- **Listed**: הָלַךְ's forms outside its perfect and participle (12: JM § 75g, p. 180, "inflected like a פ״ו verb"),
  statement llm draft. Everything else the rules do not give is pinned: the apocopated wayyiqtols (וַיְהִי, וַיַּרְא,
  וַיֵּבְךְּ: JM § 79i), weak-verb forms no template covers yet, noun plurals and constructs, stems before suffixes.

## Provisional to zero (2026-12-04)

- A free form alone in its cell stands beside the rules' form (rules-design.md, Blocking), so the pinned copies of
  the rules' own form beside one variant went (`nabu forms prune`, 28 forms); the divine name's second pointing
  יְהֹוָה is listed beside יְהוָה (the Codex has both).
- **The light prepositions** (class `light-prep`: בְּ, לְ) take the suffixes of the singular noun on their bare
  letter: -î (בִּי, לִי), -ḵā (לְךָ), -ô (לוֹ, the letter bare before a suffix that brings its vowel), qamets before
  the others (לָךְ, לָהּ, לָנוּ, לָכֶם; לָהֶם, and בָּם as the course writes it): the suffixes' allomorphs after the
  class (JM § 103b; REVIEW). Their pinned stems before suffixes went.
- **The object marker** אֵת takes them as a light preposition does, on its stem אֹת (אֹתִי, אֹתְךָ, אֹתוֹ, אֹתָהּ,
  אֹתָנוּ, אֹתָם) and אֶתְ before -ḵem (אֶתְכֶם): two stems listed before the suffixes, irregular (JM § 103k; REVIEW).
- Provisional tokens: 1,066 before this work, 694 after it (238 forms), none unaccounted.

## Context: pause, nesiga, bound

- A token's `context` (pause 3, nesiga 1) and **bound** (270 tokens: a maqaf follows it in the text since 2026-12-15,
  its pinned reading's final hyphen checked against it; before, read off the reading) reach the realiser (engine change
  E4): `rule:hbo-maqaf` shortens a last syllable's tsere and holem in a bound word (אֶת־, אֶל־, לֶךְ־, כָּל־: JM § 13) and
  takes its stress off (below, "Maqaf, pretonic lengthening and the pausal וַיֹּאמַר").
- Pausal forms written otherwise are labelled `context: pause` too since 2026-12-04 (below, "Pause and nesiga"),
  and the rules give them.

## Engine and compiler changes

Each was a commit of its own, then merged with chg's, sk's, es's, yue's, uz's and bar's (2026-11-25): one key and one
mechanism per concept, as below. Every other course's bundle comes out byte for byte the same; hbo's gains its
cells and paradigms.


- **E1, a cell's free forms realised in a token** (realise.ts, core-cli, forms.py): `RealiseOptions.variant`
  takes the k-th of `Realisation.free` (sk's field, the one field for a cell's other free forms) in the first's
  place, and the token is realised around it: its other lexemes joined, the rewrites run. forms.py asks for each.
  sk's own use, spelling a free form as it is, stands: it is right for a token that writes its base alone, not
  for hbo's וַיהֹוָה or a pausal stem before a suffix. An out-of-range `variant` is the error `variant` (the rules
  explorer has a message for it).
- **E2, a pointed text is its own marked layer** (build.py `_pointed`, forms.py `check(pointed=…)`): where an
  orthography has no vocalization file and a vocalization layer that states `spell`, its surface is the marked text,
  so the points are checked exactly; the orthography itself is still compared as grading keys it.
- **E3, `LexemeForm.before`** (lexicon.schema.json, realise.ts): a form that holds only where the rest of its token
  holds a condition (a stem before a suffix), in any cell, more specific than one without; never a paradigm's.
- **E4, `Condition.context` and `RealiseOptions.context`** (language.schema.json, realise.ts, core-cli, build.py
  `_bound_by_reading`, forms.py `Site.context`): a rewrite whose `when` names a context holds only of a token in it.
- **E5, a form with no `feats`** (lexicon.schema.json `required`, realise.ts): for a token that chooses no value, never
  a cell (an uninflected word's form; free variants of a word with no cell).
- **E6, an allomorph's condition reads its token's base** (realise.ts `allomorphHolds`): `feats` the base's cell,
  and in `after` `pos` and `class` the base lexeme (a suffix's series: -nî after a verb, -ḵâ, -hem by class). No
  other language's allomorphs name these keys, so nothing else changes.
- **E7, `Allomorph.free`**: chg's, one implementation (chg built the same key alongside): never chosen; each one whose
  conditions hold gives the token an alternative, its other allomorphs chosen again around it (`freeOf`, `choose`).
  hbo's uses: the pausal -āya (the preposition with an unlisted article and לָ before a stressed syllable were
  uses until 2026-12-06: "Irregulars to a minimum"). The merge
  dropped hbo's own pass (one place swapped, nothing chosen again) and its string alternatives for chg's
  `{form, steps}`; the hbo vectors were rewritten to that shape, their forms unchanged.
- Vectors on zz for each (22). `pnpm codegen` regenerated packages/schema and the Pydantic models.

## Where the course and the rules part (the course stands; each is pinned or a free variant)

- **The article after בְּ, לְ, כְּ** was unlisted in about 80 tokens and a free allomorph of the preposition; since
  2026-12-06 every such token lists `ha` with an empty surface (ADR 0136) and the article's rules give it.
- **Cells that name less than the form**: the jussive and cohortative cells name no person (`Aspect=Imp,
  Mood=Jus`), so no prefix can be chosen (pinned, 14; three forms of יָרֵא in one cell); אֶחָד, שְׁנַיִם tokens name no
  gender (אַחַת, שְׁתַּיִם beside them); שְׂחוֹק (an infinitive) and the vocative אָבִי (its suffix unlisted) name nothing;
  בֵּית, רֹעֵה (constructs) are tagged without `Definite=Cons`; one weqatal וְנָתַן (u15) names only נָתַן, its וְ
  unlisted, so its form carries the vav.
- **Pause written otherwise, unlabelled** (above, JM § 32), and the course's own variants: יְהֹוָה beside יְהוָה; הִוא
  (the ketiv); הֵמָּה beside הֵם; אֵין beside the lemma אַיִן; מָה, מַה, מֶה; נׇעֳמִי (lexicon, qamets qatan) beside
  נָעֳמִי (tokens). Each is a free variant of its cell.

## hbo merges lexemes (ADR 0158; 2026-11-29)

hbo is the fifth course language in the merge model (after apc, chg, uz and fa), as ADR 0159 step 2 asks. Its tokens
no longer choose a verb's, an adjective's or a noun's values: they list the lexemes that bring them, and the
realisation rules that added text by feature value are those lexemes' allomorphs. Every lexeme is REVIEW (JM's
sections as above); every form, spelling, reading, pointing, context and clip is as it was.

- **The verb forms** (packages/katantra/languages/hbo/lexemes.yaml): the course tagged the perfect Aspect=Perf and the imperfect
  Aspect=Imp, but the wayyiqtol Tense=Past and the weqatal Tense=Fut with no aspect (Mood=Ind and VerbForm=Fin on all
  four; for the aspect they carry since, see "The vavs' aspect" below), so the conjugation is its own lexeme and the person affixes are shared: `qatal` (∅, beside the weqatal's vav) and
  `weqatal` (וְ, JM § 43) before the perfect's endings; `yiqtol` (∅) and `wayyiqtol` (וַ, which rule:hbo-wayyiqtol's
  rewrites double after, JM § 47) with the prefixes. `jus` and `coh` are zeros whose tokens are stored whole (they
  name no person, below); `impv` (∅, the imperfect's stem with no prefix, JM § 48), `inf`, `infabs`, `ptc` (all ∅)
  choose their stems.
- **The persons**: the perfect's endings `perf-1cs` -tî … `perf-3cp` -û (`perf-3ms` ∅), onto the perfect or the
  weqatal, each choosing the perfect's stem (perf-c, perf-h, perf-v, perf-3fs as the rule's branches did); the
  prefixes `impf-1cs` ʾe-, `impf-1cp` ni-, `impf-2` ti-, `impf-3` yi- (ti- before -nâ: the 3fp, JM § 44), `impf-3fs`
  ti-, onto a bare verb, choosing the imperfect's stem or, in the wayyiqtol, its short form; the endings the imperfect
  and the imperative share, `fs.verb` -î, `mp.verb` -û, `fp.verb` -nâ, `ms.verb` ∅.
- **Agreement** (JM § 89): `fs` -â (the active participle's -et is its stem, ptc-fs), `mp` -îm, `fp` -ôṯ, `ms` ∅, onto
  an adjective, a noun that takes either gender (עִבְרִי, רָעָה) or a verb as its participle; `pass` (∅) after them
  chooses the passive participle's stem (ptcp in the masculine singular, else ptcp-v).
- **A noun's number and state**: `sg` ∅; `pl`, `du` and `cons` have no form of their own, the noun storing its plural,
  dual and construct as before (a bare -îm would ship a wrong plural for most nouns); `cons` is a zero after a noun of
  the class construct-same, whose construct singular rule:hbo-construct, now a stem rule, gives. עַם, חֶרֶב and
  שֶׁקֶר joined that class (JM § 92: a monosyllable whose vowel does not reduce, segolates).
- **The stems name the word's values** they hold of (language.yaml): the short form (wayy) Tense=Past, the
  imperative's Mood=Imp, the imperfect's Mood Ind, Jus or Opt, the passive participle's Voice=Pass (ptcp also the
  masculine singular). So an ending the imperfect and the imperative share takes each only in its own, and no verb
  without an imperative or a passive participle gets one from another stem.
- **What a word requires** (language.yaml `requires`): a verb a form, a noun a number, an adjective a gender and a
  number; a conjugation, the imperative and the participle require a person or a number. אֵין, יֵשׁ and לִקְרַאת never
  inflect (`requires: []`). Merging is order-free (ADR 0158, amended 2026-12-01): each lexeme's `on` is read off the
  finished word, and each side is written in the order its conditions derive. The perfect's endings merge onto a word
  with Aspect=Perf and no tense (the qatal), or Tense=Fut (the weqatal), so they stand outside the qatal and are never
  with the wayyiqtol (`lacks: [Tense]`); the person prefixes onto the yiqtol (Aspect=Imp, Mood=Ind, no tense) or the
  wayyiqtol (Tense=Past), never the qatal, the weqatal, a jussive's or a cohortative's stored form, an infinitive or a
  participle (before 2026-12-01 the merge order alone said so); the infinitives, the participle, the jussive and the
  cohortative take no person (`lacks: [Person]`); the wayyiqtol's vav stands outside the person prefix (`needs:
  [Person]`, and `outside: [Person]`, since the prefixes' conditions name the tense it brings), and like every
  finite conjugation it requires a person and a number; the endings stand outside what brings the person they `has`;
  the noun's number, then its state. The clitics state their side (וְ, הַ, הֲ onto a complete word; בְּ, לְ, כְּ, מִן, שֶׁ before), and so do the
  suffixed pronouns and the directional -â (after, onto a complete word).
- **The tokens**: a converter asked core's `mergeFor` which lexemes bring each value set the tokens chose (419, all
  found) and rewrote 1,624 tokens: 209 wayyiqtol, 97 yiqtol, 82 qatal, 18 weqatal, 91 imperatives, 25 jussives, 10
  cohortatives, 68 infinitives, 74 participles (8 passive), 753 singular nouns, 125 plural, 6 dual, 97 construct, and
  an agreement ending on 140 (adjectives, participles, the two nouns of either gender). Every token, folded as the compiler folds it, is the token it was; the token check
  gives every token the same verdict, form, status and spellings (2,452: 1,543 given exactly, 909 by a pinned or
  listed form, 70 of them by a free variant, none unaccounted); every token is complete but לִשְׂחוֹק, whose verb
  form the course leaves unnamed; every token's merging lexemes, picked in any order, merge back as written
  (packages/core/test/merge-order-hbo.test.ts). conformance/realise-hbo.json lists the tokens so; every form is
  unchanged, and the realisation rules' steps are gone (merging a lexeme is no rule; the rewrites remain).
- **What ships**: the units are byte for byte as they were. The lexicon's paradigms lost four construct singulars
  that were wrong: a stored singular had stood for the construct of אָב, חֵצִי, לַיְלָה and אֳנִיָּה (their constructs
  are אֲבִי, חֲצִי, לֵיל, אֳנִיַּת; none is stored, so none is shipped now). `nabu forms prune` removed one spelled-only
  copy the agreement ending now gives (עִבְרִיָּה's letters).
- **Engine** (commit `feat(core): what a merged word's stored forms and zeros say`): a form that names no values fits
  a word whose values are its own or of no requirement's (יְהֹוָה beside יְהוָה, a name's stem before -â); a stored
  form's `before` reads past the lexemes it covers; a whole stored form nothing is joined to is final; a word is in
  its citation cell by all its values; a lexeme whose forms are all chosen by their neighbours is chosen with them.

### The vavs' aspect (2026-11-29)

The owner: the wayyiqtol and the weqatal "should carry the aspect, if they convey it". They do: the wayyiqtol has the
values of the perfect, a past and a single action, and the weqatal those of the imperfect, the future and what is
repeated (JM § 117a, § 118, p. 367, § 119). So `wayyiqtol` brings Aspect=Perf with Tense=Past and `weqatal`
Aspect=Imp with Tense=Fut; the qatal and yiqtol keep their aspect and no tense. Where the perfect's shape was named by
its aspect, it is now named so that the wayyiqtol stays out:

- the perfect's endings merge onto a word with Aspect=Perf and no tense (the qatal), or with Tense=Fut (the weqatal);
- rule:hbo-dagesh-lene (שָׁמַרְתָּ, וְשָׁמַרְתָּ) is the perfect's, in a token that writes `qatal` or `weqatal` (a rewrite's
  `with`), where it was Aspect=Perf;
- the profile's contrast sets keep their reach by a form condition's new `lacks` (a feature the form has no value
  for): the perfect's person endings on Aspect=Perf with no tense, or Tense=Fut; the imperfect's endings on Aspect=Imp
  with no tense, Tense=Past or Mood=Imp. conformance/grade.json pins both (ויאמרת for ויאמר, והשמיעי for והשמיע: still
  typos);
- the wayyiqtol's and weqatal's form names, their stored forms and two story distractors name the aspect too (each
  name is then more specific than the qatal's or yiqtol's, and wins: every verb cell the bundle ships has its own).

The perfective is now first chosen in u01's god-said (וַיְהִי־אוֹר, put before וַיֹּאמֶר אֱלֹהִים so that the
wayyiqtol's two values come in one sentence and "say" in the next); god-called no longer introduces it. The token
check is as it was (2,452: 1,543 given exactly, 909 by a pinned or listed form, 70 of them by a free variant, none
unaccounted).

### Still choosing values (REVIEW)

- The demonstratives (זֹאת, אֵלֶּה) choose their gender and number; a personal pronoun's are its own, stored (אַתְּ,
  הִיא, הֵם, אַתֶּם, אֲנַחְנוּ; the owner, 2026-12-08).
- The jussive's and cohortative's tokens name no person (above): `jus` and `coh` stand for their whole stored forms;
  naming the person would let the prefixes merge with them.
- לִשְׂחוֹק (u20) names nothing, so its verb has no form (incomplete): an infinitive, `inf`, if the owner agrees.

## For the owner

- The merge: the conjugation as a lexeme of its own beside shared person affixes (the wayyiqtol perfective and past,
  the weqatal imperfective and future, 2026-11-29); `qatal` and `yiqtol` as zeros beside the vavs; `pl`, `du`, `cons` with no form of their own.
- Every rule above, and the notation's two decisions: the shewa is one sign; a word's first begadkefat is written
  without its dagesh, the spelling's to add.
- The pause rules and their two classes (below). The unlisted article is listed now (2026-12-06).
- The jussive and cohortative cells: name the person, or accept them as pinned.
- The free spellings: `spirant`, `dagesh-conjunctive` and `waw-before-stress` accept a pointing the context decides;
  only the first two are `beside`, chosen by the word before (#461). The Codex writes וָיוֹם five times, each the second of
  a pair (לַיְלָה וָיוֹם), and וְיוֹם ten: a composed וָיוֹם standing alone (s.01.3) is the course's writing, copied.
- The 77 spelling-only copies prune kept; the regularised הָלַךְ forms; paradigm cells no token writes are the rules'
  word (a weak verb's rare cell may be wrongly pointed; its letters, which grading keys, are mostly right).
- Not done: noun plural and construct rules (all pinned), the weak verbs' rarer stems (pinned), the
  energic beyond the four tokens (a stem with its energic nun), Khan's phonetics (the readings, untouched).

## Stress (2026-12-04)

The owner's ruling: stress is computed, and a form may override it with a cantillation mark, as Phonikud marks
stress. The notation's `stress` names two marks, written as escapes: the ole (U+05AB) marks a stressed vowel, and the
mahapakh (U+05A4) marks a suffix that never takes the stress, from the letter it sits on. Both choices of mark are
Claude's (REVIEW). The last rule of `phonology`, `rule:hbo-stress` (`accent: stress`), places the stress:

- what follows the last letter that carries the mahapakh is unstressed;
- before that cut, the stress falls on the last ole (an ole on a letter with no vowel stresses the vowel before it);
- with no ole, it falls on the last nucleus: a letter with a vowel sign (hiriq to qubbuts; shewa and the hatafs
  are not nuclei), or a shureq (וּ) after a letter with no vowel;
- every mark is then taken off, and the ole is left on the stressed vowel.

A form whose stress is not final carries the ole in the lexicon: the segolates (מֶ֫לֶךְ, אֶ֫רֶץ, נַ֫עַל, the -et
feminines מוֹלֶ֫דֶת, יְבֵ֫מֶת), the dual -ayim, and the stored stems before the directional -â and the energic -ekkā.
The mahapakh marks the unstressed suffixes: the perfect's -tî, -tā, -nû; the suffixed pronouns -nû, -nî, -ḵā (after
a vowel), -hû, -êhā; the -nâ of the feminine plural; and the -î and -û of the imperfect after a long vowel (תָּשׁ֫וּבוּ).
The weqatal's -tî and -tā take the stress (JM § 43): their stressed allomorphs come first, on Tense=Fut. The
wayyiqtol's stress drawn back (JM § 47) is an ole on the prefix's vowel in the templates that retract (hollow, i-yod,
iii-he, the alef verbs); the qal hollow perfect's -â and -û are unstressed (שָׁ֫בָה, קָ֫מוּ). Patterns ignore both
marks unless they name them, and a rewrite keeps them where they stood. The spellings take them off (the first
rule of both `spell`s): what a learner reads has no cantillation.

Checked against every token's pinned `tiberian` reading (the acute): 3,163 agreed, 32 did not. Checked against the
Codex (WLC 4.20, 2026-12-04, the owner's ask): the rules were right and the reading wrong in 8 tokens, now corrected:
אֵ֫לֶּה ʾḗlleh, בָּ֫אוּ bā́ʾû (twice), יָבֹ֫אוּ yāḇṓʾû, וַיָּבֹ֫אוּ wayyāḇṓʾû, וַיָּ֫שָׁב wayyā́šāḇ, and u16's רַחֲמֶיהָ
raḥămḗhā (twice: 1 Kgs 3:26's pashta is postpositive). The six אָתָּה tokens are pausal, each ending its sentence (Gen
3:11, Jon 1:8 have atnah and silluq there), and now carry `context: pause`. The rules were wrong in יָדַ֫עַתְּ (Ruth
2:11): the helping patah took the stress; the rewrite that writes it now writes the mahapakh with it (a rewrite keeps a
stress mark its `to` names, rules-design.md). What remains are the pausal and nesiga tokens the rules do not read yet
(אָתָּה, אָנֹכִי, קָרָא), and tokens whose pinned spelling is not their lexeme's form (בֵּית, יַחְדָּו, הֵמָּה): no stress
to compare.

## Vowel reduction and the plural (2026-12-04)

Reduction reads the computed stress (JM §§ 29-30; Lambdin § 34): after `rule:hbo-stress`, `rule:hbo-reduction`
(branch `propretonic`) takes the vowel of the open syllable two before the stress (`beforeStress: 2`) where a full
vowel follows it: a qamets becomes a shewa, or a hateph-patah under a guttural, and a tsere a shewa. It runs on nouns
and adjectives only, and never on a lexeme of the class `geminate` (`notClass`), whose qamets was lengthened where the
root doubled a letter (רָעָתָם, Jon 1:2). So דָּבָר's plural is דְּבָרִים and גָּדוֹל's feminine גְּדוֹלָה, which the
rules now give (their pinned copies pruned). The pretonic syllable (one before the stress) keeps its vowel: the
rule that lengthens or keeps it is not written, and nothing yet asks for it.

The plural is a lexeme with an ending only by the noun's stated class: `plural-im` takes -îm, `plural-ot` -ôṯ, a
feminine's -â giving way to it (`rule:hbo-feminine-plural`, which takes the qamets off its letter: a `to` pattern's
∅). A noun with no class keeps its stored plural, since a singular cannot say which ending its plural takes nor how
its stem changes otherwise (segolates, geminates, the suppletive ʾănāšîm, bānîm, bāttîm). Only דָּבָר (plural-im)
and מְנוּחָה (plural-ot: its course form is the defective מְנֻחוֹת, pinned) have a class so far. Every rule and
class here is REVIEW.
The plural now writes something, so it is no zero, and in a noun whose stored plural it adds nothing to (מַיִם,
שָׁמַיִם, רַחֲמִים) it is no longer silent: those sentences now list it as a part. Telling which lexemes write nothing
in one word (core's `morphs`) would keep it silent there, but that test changes apc, bar, es and mr too: not done.

cv02's drafted גָּדוֹלִים (s.cv02.6) was a mistake the rule caught: Biblical Hebrew reduces it (הַגְּדֹלִים, Gen
1:16). The line now reads גְּדוֹלִים gəḏôlîm; its clip is stale until hbo's audio is generated again.

Not done: the noun classes beyond these. The pretonic lengthening is written since 2026-12-15 (below, "Maqaf, pretonic
lengthening and the pausal וַיֹּאמַר").

## Pause and nesiga (2026-12-04)

The owner's ask: label the pausal tokens and let rules give their forms. 82 tokens now carry `context: pause`, each
checked against the Codex (WLC 4.20): a word at atnah or silluq, or at zaqef or segolta where the Codex spells it
pausal. One carries `context: nesiga` (קָ֫רָא לָיְלָה, Gen 1:5). Rules in `phonology` read the context (`when.context`;
JM §§ 31c, 32; Lambdin § 37; all REVIEW):

- `rule:hbo-pause|ekha`, before the stress: -ḵā after a shewa is -éḵā in pause (עַבְדֶּ֫ךָ beside עַבְדְּךָ).
- `rule:hbo-nesiga` (`accent: retract`, after the stress rule): the stress moves back one syllable.
- `rule:hbo-pause|retract`: in pause the stress of the pronouns of class `pause-retract` moves back (אָ֫תָּה, אָנֹ֫כִי).
- `rule:hbo-pause|lengthening`: the stressed patah becomes qamets (`beforeStress: 0`: לָ֫יְלָה, מָ֫יִם, אָכָ֫לְתָּ,
  וַיִּשְׁכָּב, אָ֫תְּ).
- `rule:hbo-pause|segolate`: a segolate's stressed segol becomes qamets (שָׁ֫קֶר, חָ֫רֶב), but in a noun of class
  `pause-keeps` (מֶ֫לֶךְ: the Codex has מֶלֶךְ in pause 29 times, מָלֶךְ never).
- The article before the qamets the pause made reads it as before any other (הֶחָי, 1 Kgs 3:22): `rule:hbo-article`
  runs again after the pause.

The stress rule's computed form is now checked in context too (`nabu forms`, `prune`): a pinned form the rules give
only in pause is redundant where every course token of its cell stands in pause. Three drafted lines were wrong and
are now written as the Codex has them: cv01's and cv05's הִנֵּנִי, not in pause, are הִנְנִי hinənî (1 Sam 3:5), and
u08's אֶשְׁאָב is אֶשְׁאַב ʾešʾaḇ; their clips were generated again. Provisional tokens: 745 before, 703 after.

The vowel of a pausal yiqtol (תִּרְצָח, תִּנְאָף, אֶחְסָר) and a pausal imperative (שְׁכָב) is the stem's own, given
already. Not done: pausal shifts of other vowels (a shewa restored to a full vowel: גְּזֹ֫רוּ beside גִּזְרוּ, JM §
32d), which are still pinned.

## Prepositions with suffixes (2026-12-04)

Two classes, each a lexical feature the rules read (JM § 103; all REVIEW):

- **plural-series** (אֶל, עַל, אַחַר): the preposition takes the plural noun's suffixes, each an allomorph of its
  suffix after the class: -ay, -êḵā, -ayiḵ, -āw, -êhā, -ênû, -êḵem, -êhem (אֵלַי, אֵלֶיךָ, אֵלָיו, אֲלֵיהֶם). The heavy
  suffixes take the stress and the stem's vowel two before it reduces, a guttural's tsere to hataf patah too
  (`rule:hbo-reduction` on the class). Pause lengthens -ay and -ayiḵ (אֵלָ֫י, אַחֲרָ֫יִךְ). עַל and אַחַר keep a listed
  stem before any suffix (אַחֲר, as אַחֲרֵי); עַל's qamets before a suffix is the pretonic lengthening's since 2026-12-15
  (עָלַי; its stem עָל- is gone).
- **geminate-prep** (עִם, with light-prep): its last letter doubled before a suffix (`rule:hbo-geminate|suffix`: עִמִּי,
  עִמְּךָ, עִמּוֹ, עִמָּהֶם), the light prepositions' series on it.
- The rest are listed, each with its section: הִנֵּה's הִנְנִי, הִנֵּנִי, הִנֶּנִּי (§ 102k), מִן's מִמֶּנִּי, מִמֶּנּוּ (§ 103d),
  אַיֶּכָּה (§ 102j), כָּמוֹךָ (§ 103j). The class suffix-hem went: עִמָּהֶם is the light prepositions' -āhem.
- בֵּינִי וּבֵינֶךָ (u13) ends its phrase, as at Gen 17:2's atnah, and is labelled pause: the pause rule gives -éḵā.

`nabu forms prune` now also tries each pinned stem held before a suffix (`before`): it takes them out of a copy
of the lexicon, checks every course token against it, and keeps the stems of any lexeme a token then needs. It took
twelve, among them מְאֹדֶךָ and יְחִידְךָ (the pause rule) and אָבִי's four stems (its free stem אָבִי stays). Pinned
tokens: 629 before, 543 after; listed 74 before, 99 after.

## The construct and noun classes (2026-12-04)

The construct (`rule:hbo-construct`, JM §§ 92-97, Lambdin § 74; every branch REVIEW) is a word said with the next, and
is shaped after the stress is placed: the plural's -îm and the dual's -áyim are -ê, a feminine's -â is -aṯ, a
stressed qamets in a closed last syllable is patah, the pretonic qamets or tsere reduces as the propretonic does,
two shewas at a word's start are hireq and a silent shewa, a hataf before a shewa its full vowel (דִּבְרֵי, אַדְמַת,
פְּנֵי, מַעַרְכוֹת). The prefix rules run again after it (לִפְנֵי, וּפְנֵי, מִלִּפְנֵי), and the maqaf's rules after it
(כָּל־ keeps its qamets qatan). Four classes, each a lexical feature stated per noun (REVIEW):

- **diphthong** (בַּיִת, תָּוֶךְ, גַּיְא): the diphthong contracts in the construct (בֵּית, תּוֹךְ, גֵּיא: § 96Af, Ag), after מִ
  too (מִתּוֹךְ).
- **doubling** (עַם, אֵם, כַּד, הַר): a geminate root's last letter doubles before an ending, a tsere before it hireq,
  and a guttural or resh, never doubled, lengthens the vowel before it (עַמִּי, אִמּוֹ, כַּדָּהּ, הָרִים: §§ 20, 98d). The
  article before an unstressed הָ or עָ is הֶ (הֶהָרִים, הֶעָרִים, הֶעָפָר), before a stressed one הָ (הָהָר, הָהָרָה, הָעָם): § 35d.
  Until 2026-12-22 the rule named ה alone and wrote הָעָרִים (#242). The stress is read off the shape: a full, undoubled
  vowel after the next consonant makes the long ā unstressed; a segolate's qamets is the pause's, and comes later
  (הָעָיִן, הָעָרֶב); a closed syllable's is short o (הָעָזְנִיָּה, הַחָכְמָה). Checked on the Codex's nouns with the article before חָ,
  הָ, עָ: 84 of 88 stems (1,667 of 1,684 words) come out right given bare; of the rest הָהָרָה is right with its
  directional lexeme, הֶחָדְרָה (the same ending on a segolate) is untested so, its noun not being in the lexicon,
  הֶהָלְכוּא (the article on a finite verb) comes out wrong, and לַבֶּהָרֶת has no article before הָ (a fault of the count). REVIEW.
  בַּת is of it too, with a stored stem בִּת before every suffix (בִּתִּי, בִּתְּךָ, בִּתּוֹ: § 98, no. 5; #242, REVIEW).
- **qamets-kept** (was `geminate`; רָעָה): a qamets reduction leaves, of a geminate root (רָעָתָם: §§ 96, 98). יוֹם and
  בֵּן left the class on 2026-12-19 (issue #241): their plurals' qamets is pretonic before the light suffixes
  (יָמֶיךָ, בָּנֶיךָ) and reduces in the construct and before the heavy ones (יְמֵי, בְּנֵיהֶם).
- **plural-im**, **plural-ot** now on עֵץ, הַר, גּוֹרָל and צָבָא (גּוֹרָלוֹת, צְבָאוֹת).

The plural noun's own suffixes (-ay, -êḵā, -ayiḵ, -āw, -êhā, -ênû, -êḵem, -êhem: § 94, P1) are the suffixes'
allomorphs after a plural or dual noun's cell (`after: {feats: {Number: 'Dual,Plur'}}`) or a noun plural of itself
(class plural-only: אֱלֹהֶיךָ), as the plural-series prepositions'. Before them a plural's -îm and a dual's -áyim give
way, whether the plural ending is written or stored (`rule:hbo-plural-suffix`: דְּבָרֶיךָ, אֱלֹהֵינוּ, רַגְלֶיךָ). The
pausal -āya of פָּנָיַ (Ex 20:3) is a free allomorph of the series. אִמֶּךָ (Ex 20:12, atnah) and אֱלֹהָי (Ru 1:16,
silluq) are labelled pause from the Codex.

The series' yod is the plural's own piece (the owner, 2026-12-08: it is the plural marker): the rule leaves it between
two boundaries, its vowel on the noun (גְּמַלָּ+י+ו camel-PL-3MS on the gloss line; the 1cs's -ay is its yod alone,
גְּמַלַּ+י+, PL.1SG). A noun whose stored form is plural keeps the yod in its stem (אֱלֹהֵי+נוּ: God, singular). Likewise
`rule:hbo-preposition|article` keeps the article's place, empty (בַ++גָּן): the gloss line reads בַּ in.DEF.

Left pinned for the next pieces: the segolates (עֶבֶד, נַעַל, רֶגֶל, נֶפֶשׁ, אֶרֶץ, the -eṯ nouns, and עַיִן's dual), the
irregular plurals (אֲנָשִׁים, נָשִׁים, יָמִים, בָּנִים, אַחִים, אֲחֵרִים, פְּלִשְׁתִּים), נְאוֹת, and the singular suffixes
of אָב, אָח, בֵּן, בַּת, שֵׁם, לֵבָב. Tokens by a pinned or listed form: 642 before (543 pinned, 99 listed), 507 after
(408 pinned, 99 listed); none unaccounted.

## Segolates and irregular nouns (2026-12-04)

Three more classes (REVIEW), their rules before the stress is placed, each with `unstress: true` (a rewrite option:
it takes the stress marks off what it matched, so the stress rule places the stress afresh on the ending):

- **segolate** (עֶבֶד, נַעַל, רֶגֶל, נֶפֶשׁ, אֶרֶץ, מֶלֶךְ, the -eṯ nouns מִשְׁעֶנֶת, מוֹלֶדֶת): before an ending the singular
  and the dual are one closed syllable with patah, the second vowel a shewa (a hataf after a guttural: נַפְשִׁי,
  נַעֲלְךָ, רַגְלַיִם, מוֹלַדְתְּךָ; JM § 96A, Lambdin § 92); the plural is CəCāC- (עֲבָדִים, נְעָלֶיךָ). A begadkefat
  after the closed syllable takes dagesh lene (`rule:hbo-dagesh-lene`), a final ך or ף made medial too (מַלְכּוֹ,
  כַּסְפּוֹ: the class `BGD` holds the final forms, #382). **segolate-i** (שֵׁבֶט, יְבֶמֶת) closes with
  hireq (יְבִמְתֵּךְ). אִשָּׁה has the class for its suffixed stem, that of אֵ֫שֶׁת (אִשְׁתִּי, אִשְׁתְּךָ, אִשְׁתּוֹ; § 99, #584). The dual's -áyim is an allomorph after these classes and after **diphthong**.
- **diphthong** before an ending (`rule:hbo-diphthong`): -ay- is ê, -āwe- is ô (בֵּיתוֹ, עֵינָיו; § 96Af).
- **short-tsere** (בֵּן, שֵׁם; § 96Ab): the tsere reduces before an ending (בְּנִי, שְׁמֶךָ), and is hireq in a closed
  syllable (בִּנְךָ).
- A noun's last guttural has hataf patah, never a bare shewa, before -ḵā and -ḵem, whatever vowel is before it
  (`rule:hbo-hataf`: רֵעֲךָ, רוּחֲךָ, כֹּחֲךָ, זַרְעֲךָ; JM §§ 21f, 22a-b). It named a tsere alone until 2026-12-22 (#242); the
  Codex has 134 such words (56 forms) with the hataf and none with a bare shewa. REVIEW.
- לֵבָב and רֵעַ now reduce by the existing rules; בֵּיתֶךָ before ך (Dt 6:7, pashta), הַבַּיְתָה and מִשְׁעַנְתֶּךָ
  (Ps 23:4) stay stored.

The irregular nouns of JM § 98 (pp. 292-294: אָב, אָח, בֵּן's plural, בַּת, יוֹם's plural) and § 99 (p. 295: אִישׁ,
אִשָּׁה) are **listed**, no longer pinned: they are irregular for good (16 forms, each citing its section). The tokens
read šəméḵā (cf04, u06) and ləḇāḇéḵā (u12) are labelled pause from the Codex.

Tokens by a pinned or listed form: 507 before (408 pinned, 99 listed), 419 after (248 pinned, 171 listed); none
unaccounted.

## The last nouns (2026-12-05)

Rules, each general and REVIEW:

- `rule:hbo-feminine-suffix`: a singular feminine's -â before a suffix is -āṯ-, the suffix's vowel on its ת (רָעָתָם,
  אַדְמָתִי, תּוֹרָתוֹ: JM § 94, P5). The suffixes' consonant series (after a bare final consonant) also follows a noun
  ending in -â, whether its form ends so (אֲדָמָה) or its -â is the feminine lexeme's (רַע + fs).
- `rule:hbo-reduction`, branch hataf: a hataf at a word's start before the shewa a reduction leaves is its full vowel,
  the shewa silent (אַדְמָתִי: JM § 22); the construct's branch did this for the construct alone.
- `rule:hbo-geminate`, branch patah: in a noun of class doubling a qamets before the doubled letter is patah
  (גְּמַלִּים, גְּמַלָּיו; גָּמָל is plural-im and doubling).
- `rule:hbo-directional`: the -â is unstressed (שְׁכֶ֫מָה, תַּרְשִׁ֫ישָׁה, הָהָ֫רָה, as the readings have it; before, the
  stress fell on the ending), and a final שׁ or שׂ takes it too.
- רַע (raah.evil) is the noun with its feminine רָעָה (fs; doubling and qamets-kept: the ע lengthens the patah), cited in
  that cell (`citation`; `nabu forms` checks a lexeme's lemma through a citation cell it states, whatever its part of
  speech). רָע in Ps 23:4 is pausal (atnah). נָאָה is plural-ot (נְאוֹת); the construct tokens בֵּית, וּמִבֵּית, בְּגֵיא
  list `cons`; מֵהַמָּיִם (cv04) is in pause.

Listed (irregular for good), each with its source: מָה, מַה, מֶה (JM § 37c, pp. 106-107); אַחַד, אַחַת, אֶחָת (§ 100b,
p. 296); שְׁנֵי and שְׁתַּיִם (§ 100c); אֶחָד and שְׁנַיִם choose their gender (NUM's lexical Gender, language.yaml). Also
אֲחֵרִים and אַחֶ֫רֶת (Ex 20:3; 1 Kgs 3:22), חֲצִי beside חֵ֫צִי, the gentilics פְּלִשְׁתִּים and עִבְרִיָּה, אֵין and
אֵינֶ- (-ennû), לִקְרַאת, רֵעֵהוּ, מְלַאכְתְּךָ (Jon 1:8), הַבַּ֫יְתָה (the diphthong kept), בְּבֵיתֶ֫ךָ (Dt 6:7), and
מְנֻחוֹת (Ps 23:2) as a free defective spelling beside the rules' מְנוּחוֹת.

Every noun is now given or listed. Tokens by a pinned or listed form: 419 before (248 pinned, 171 listed), 380 after
(162 pinned, all verbs, and 218 listed); none unaccounted.

## Object suffixes on verbs (2026-12-05)

A suffix on a verb (JM § 61-62, P2 p. 620) is the same lexeme as on a noun (sfx-1cs, sfx-3ms …), with the verb's own
series where it follows a consonant: the perfect's -anî and -ô after its 3ms (`with: lexeme:perf-3ms`), the finite
verb's -ēnî, -ēhû, and a verb's -ēḵ. Where it follows a vowel (the endings -û, -î, -tā, -tî) it is the vowelless series,
as before. What the verb's stem does before it is a stem of its own:

- `impf-s`: the imperfect before a suffix that begins with a vowel (qal: o reduced, יִשְׁמְרֵנִי; a lengthened in the
  open pretonic syllable, יִשְׁלָחֵהוּ, יִמְצָאֵהוּ, JM § 62b; I-guttural יַהַרְגֵהוּ; III-he and the hiphil's III-he
  without the he, יַנְחֵנִי; piel with the last vowel reduced, יְנַהֲלֵנִי). Its templates name the imperfect (Aspect=Imp,
  no tense: never the weqatal) and the wayyiqtol (Tense=Past), which takes the long stem before a suffix.
- `inf-s`: a sound qal infinitive's o short, qamets qatan (שָׁכְבְּךָ, JM § 49d); `ptc-s`: a III-he participle without
  its he (רֹעִי, מְצַוְּךָ, JM § 79).
- The suffixes select these (`selects: [impf-s, inf-s, ptc-s]`; -ḵā, which begins with a consonant, only the last two).
  Core now falls back: where the base has no template of the last selecting lexeme's ids, the choice of the one before
  it stands (realise.ts `fallingBackTo`), so a hiphil keeps its imperfect stem (יַרְבִּיצֵנִי) and the hollow
  infinitive its own. A stem template may say what the word lacks (`lacks`, beside `feats`; schemas/language).

Rules, each REVIEW:

- `rule:hbo-heavy-suffix`: before -ḵā the imperfect's last syllable is closed and unstressed: its tsere is segol
  (יְסַגֶּרְךָ, יְבָרֶכְךָ); a guttural closing it takes hataf patah and the patah before it lengthens (וְאֶשְׁלָחֲךָ: JM
  § 22b, 69).
- `rule:hbo-reduction`, branch hataf, for verbs too: after the prefixes (וַיַּהַרְגֵהוּ, תַּעַזְבֵנִי).
- `rule:hbo-prefix-alef`, branch qal: the 1cs prefix's segol after the conjunction וְ as after the wayyiqtol's vav.
- `rule:hbo-dagesh-lene` after the infinitive's qamets qatan before -ḵā (שָׁכְבְּךָ, Dt 6:7); the Codex writes none
  before a vowel (לְעָזְבֵךְ, Ru 1:16), and the rule gives none there.

Tokens by a pinned form: 162 before, 121 after (all verbs); none unaccounted.

## Jussives and cohortatives (2026-12-05)

A jussive or cohortative merges as the imperfect does: the person's prefix (`impf-3`, `impf-2`, `impf-1cs`,
`impf-1cp`) and its ending (`ms.verb`, `fs.verb`, `mp.verb`) with `jus` or `coh` beside them, never a whole stored
form. The prefixes now merge onto Mood=Jus and Opt as onto the indicative (`has: {Aspect: Imp, Mood: 'Ind,Jus,Opt'}`).

- `jus` selects the stem `jus` (feats Mood=Jus): the short form where the verb has one (JM § 46, 80): a III-he verb
  apocopated, stress on the prefix (יְהִי is listed, JM § 79i, p. 191); a hollow qal's ō or ē (וְיָשֵׂם); the hiphil's
  ē (יָאֵר, and the I-nun and hollow hiphil). A verb with no short form falls back to its imperfect (תִּקְרַב).
- `coh` brings Person=1 and -â (JM § 45, p. 127): the short vowel before it gone (וְנֵדְעָה), a long one kept
  (וְנַפִּילָה). A III-he verb's cohortative is its long form, no -â (stem `coh`, אֶרְאֶה: JM § 79, p. 193).
- Before a suffix both take the imperfect's suffix stem (`impf-s`: תַּעַזְבֵנִי); the energic forms before -ḵā are
  listed (יְחֻנֶּךָּ, יִשְׁמְרֶךָ: JM § 61f).
- Listed beside them: תְמִיתֻ (a defective spelling), יְנַחֲמֻ, a pausal תִירָאוּ.

Tokens by a pinned form: 121 before, 76 after (all verbs); none unaccounted.

## Short wayyiqtols, stated classes and pausal verbs (2026-12-05)

- A lexeme may state a root class (`classes`): its stem templates then count it as the class its radicals would
  give, and before that class (core `stemOf`; passed over with blocking off, as rules pass stated classes over).
  לָקַח states `i-nun`: its lamed is assimilated as a I-nun verb's nun (JM § 72j), so קַח, קְחוּ, וַיִּקַּח and
  קַחַת are the I-nun templates' and its five listed forms are gone. The compiler takes a root class id there.
- הָלַךְ states `i-yod` (2026-12-06): JM § 75g, "inflected like a פ״ו verb" outside its perfect and participle, so
  יֵלֵךְ, אֵלֵךְ, וַיֵּלֶךְ, לֵךְ, לְכוּ and לֶכֶת are the I-yod templates' and sixteen listed forms are gone. Left listed:
  the imperative's free forms (לֵךְ beside לֶךְ־ and לְכָה: a cell's free forms are its own), the 3fp וַתֵּלַכְנָה (its
  patah) and לֶכְתְּ- before a suffix (the I-yod infinitive's is שִׁבְתְּ-). Listed tokens 269 to 227.
- The short wayyiqtols JM § 79i (p. 191) gives as each verb's own are listed as stems, never whole words, so the vav
  and its doubling stay the rules': וַיְהִי (ـְהִי), וַיַּרְא (ـַרְא), וַיֵּבְךְּ and וַתֵּבְךְּ (ـֵבְךּ), each for the
  cells without an ending.
- וָאִירָא: a I-yod verb with the prefix i keeps it in a III-alef verb (a `wayy` template, JM § 75d, 78).
- Pause (JM § 32d, § 73d), each REVIEW:
  - A stem template may name the token's `context` (schemas/language: Stem `context`), and holds only there, before one
    that names none. The qal perfect and imperfect before a vowel ending keep their vowel in pause, stressed
    (שָׁמָ֫רוּ, תִּגְנֹ֫בוּ, תִּירָ֫אוּ; a stressed a then lengthened by the pause rule): `perf-v` and `impf-v` with
    `context: pause`. תִירָאוּ's listed pausal form is gone; s.10.25's verb, last before sof pasuq, is labelled pause.
  - `rule:hbo-pause|alef-verb`: a I-alef wayyiqtol in pause is stressed on its last syllable, its vowel ē (וָאֹכֵל
    beside וָאֹ֫כֶל), but אָמַר's (class `pause-a`: וַיֹּאמַר, written since 2026-12-15, below).

Tokens by a pinned form: 76 before, 32 after (all verbs); none unaccounted.

## The last verbs (2026-12-05)

No token is provisional any more: 3,325 of hbo's 3,594 tokens are given by the rules, 269 by a listed form (101 of
those by a free variant). What took the last 32:

- **The hiphil imperative before a suffix** is a stem of its own, `impv-s` (the long î kept: הַגְמִיאִינִי; a III-he
  verb's he gone: וְהַעֲלֵהוּ; hollow and I-yod verbs as their imperative before a vowel). The qal falls back to
  `impv-v` as before. JM § 54c, 61, 79. REVIEW.
- **A III-he imperfect before -ḵā** is `impf-c` (וְאֶעֶשְׂךָ), selected by the 2ms suffix; a I-guttural 1cs takes
  segol (אֶעֱשֶׂה, which also mends אַעֲשֶׂה, a latent error of the rules) and the reduction's hataf branch turns
  hataf segol before a closed syllable into segol. JM § 68, 79.
- **The energic nun** stands only after a segol, never on a radical nun. hirah's אַרְאֶךָּ is a listed stem (JM § 61f).
- **Infinitives:** the I-yod infinitive's stem before a suffix (בְּשִׁבְתְּךָ), its tav taking dagesh lene after a
  closed syllable (a `rule:hbo-dagesh-lene` branch for infinitives); the niphal infinitive (לְהִשָּׁבֵר, JM § 51b).
- **A verb's last letter and the ending's, the same letter, once** (`rule:hbo-ending-once|once`, any verb): a last ת and
  the ending's (כָּרַתִּי, מַתִּי, שִׁחַתָּ: the Codex never writes both), a last nun and -nû's (נָתַנּוּ, נִשְׁעַנּוּ). REVIEW.
- **נתן's nun into the ת** (נָתַתִּי, נָתַתָּ; `rule:hbo-assimilation|nun`, its class `nun-assimilating`) is no rule: נתן is an
  irregular verb (the owner, 2026-12-23, #242), so the branch is its entry's own (`quirks`) and no second word is asked.
  The other verbs keep the nun (שִׁנַּנְתָּם; 21 of them in the Codex; Blau 2010, pp. 242-243; JM § 72). English
  Wiktionary's Hebrew conjugation module (Module:he-verb, read 2026-12-23) divides them the same way: ת + ת and נ + נ for
  every verb, נ + ת by a flag that נתן's entry sets.
- **בֵּן and שֵׁם lose their vowel before a suffix alone** (`rule:hbo-short-tsere|suffix`): their entries share it as a quirk
  (the owner, 2026-12-25, #242), so no third noun is asked. מַיִם, שָׁמַיִם, פָּנִים and רַחֲמִים have only a plural (`cells`), and
  אֱלֹהִים a singular (God) and a plural (gods) of one form: no noun of these has a dual. REVIEW.
- **יהוה's reading is its own** (the owner, 2026-12-22, #242): its entry's `quirks` names the rewrite
  `rule:hbo-qere|adonay` and the scheme's two readings, so no second word is asked for them. The five final letters are
  the ordinary ones in another shape (the profile's `shapes`): what a letter says is one thing in either.
- **Minor pause:** a token context `pause-minor`. The hithpael's tsere is patah there (וַיִּתְיַצַּב) and qamets in
  major pause (JM § 53c, p. 146). The three tokens of u14 are labelled.
- **The hiphil imperfect of a I-guttural verb** takes hataf patah (יַאֲרִיךְ, JM § 68); the paragogic nun is a lexeme
  of its own (`lexeme:par`, PAR: ן after the imperfect's -û or -î; the owner, 2026-12-08), יַאֲרִכוּן, JM § 44e. REVIEW.
- **Listed, with their pages:** הֲשִׁבֵנִי (a defective imperative stem before a suffix), יְהוֹשִׁיעַ (the hiphil's he
  kept, JM § 54b), אֻכָּל (the qal passive participle, JM § 56c, 58b), הַגִּידָה (the lengthened imperative, free
  beside הַגֵּד, JM § 48d), תְבַקְשִׁי (the dagesh forte left out before a shewa, free, JM § 18m).

Still to do: the lengthened imperative's -â could be a lexeme of its own rather than a listed form (a question for
the owner); 19 free variants in the lexicon are still `pinned` (אֲכָל, גְזֹרוּ, הֵמָּה, הִוא and others) and should
be listed or given. The maqaf's stress loss, the pretonic lengthening and אָמַר's pausal וַיֹּאמַר are written since
2026-12-15 (below).

## Maqaf, pretonic lengthening and the pausal וַיֹּאמַר (2026-12-15)

Issue #20: the three rules the stress ruling enabled, each a rewrite read off the computed stress. Every token agrees
with the rules as before (`nabu forms`: 3,537 given, 57 listed, none unaccounted); checked against the pinned readings'
acute, 2,289 tokens agree and 25 do not (2,286 and 28 before: the three fixed are below; what remains are the listed
forms that mark no stress and the `-hem` of שְׁנֵיהֶם), and every one of the 277 bound tokens is now unstressed, as its
reading's final hyphen says (all 277 were stressed before). Vectors `realise/hbo/maqaf/*`, `pretonic/*`,
`pause/alef-verb-*`, `stress/carried`, `adjective/doubling`. Every rule REVIEW.

- **The maqaf.** A word bound to the next by a maqaf gives up its stress and is said with the next, a proclitic (JM §
  13a, p. 53). The context `bound` is now the text's: the compiler reads it off what stands between a token and the
  next (a scheme's `bound.before` over its orthography: tiberian's maqaf, `_bound_by_text`), and `reading.bound`
  checks the reading's hyphen against it; before, the context was copied from the reading. `rule:hbo-maqaf` reads the
  stress: the stressed vowel of a closed last syllable is shortened as a vowel that loses its stress is (`beforeStress:
  0`; tsere segol, holem qamets qatan: JM § 13c, p. 54; § 29c, p. 90), then the branch `proclitic` takes the stress off,
  a new accent rule `accent: none` (schemas/language: every stress and unstressed mark taken off; core
  `removeStress`). Nothing a spelling shows changes: the stress was never spelled.
- **Pretonic lengthening.** A short a in the open syllable before the stress is qamets where a suffix has moved the
  stress onto the syllable after it (`rule:hbo-pretonic|lengthening`: `beforeStress: 1`, before an undoubled letter
  with a full vowel and a boundary; the notation's new set `FULLND`), and two syllables before the stress it is lost
  (`rule:hbo-reduction|propretonic` for the plural series, its patah too): עָלַי, עָלָיו, עָלֶיהָ, עָלֵינוּ, עֲלֵיהֶם
  (JM § 30d-e, p. 93). עַל's stored stem עָל- went. Forms whose stress never moves store their qamets as before
  (דָּבָר); a letter doubled closes the syllable (עַמִּי, כַּדָּהּ, גְּמַלִּים: no lengthening). It holds of no word
  but by its shape, so it reached one paradigm: חַי's feminine and plurals, which had lost their doubled yod (חַיָה)
  and would now have been lengthened (חָיָה), are right now that חַי states the class `doubling` (*ḥayy: חַיָּה,
  חַיִּים, חַיּוֹת; JM § 98d).
- **A stress goes with its vowel.** A rewrite that copies a vowel onto another letter (`{ANYV}`) now takes the stress
  mark that vowel carried with it (core `keepStress`); before, the mark stayed at its place among the letters. The
  plural suffix's rewrite put the stress of אֱלֹהַ֫יִךְ on its yod, and the pretonic rule then lengthened the patah:
  now the stress is ʾĕlōháyiḵ's (three tokens' computed stress now agrees with their reading). Only hbo's notation
  states stress, so no other course is touched.
- **The pausal וַיֹּאמַר.** In major pause a I-alef imperfect, the wayyiqtol's too, is stressed on its last syllable,
  its vowel ē (`rule:hbo-pause|alef-verb`, now for the imperfect's patah as for the wayyiqtol's segol: יֹאכֵל beside
  יֹאכַל); אָמַר's (class `pause-a`) is a, written after the pausal lengthening so it stays patah
  (`rule:hbo-pause|a`: יֹאמַר, וַיֹּאמַ֫ר beside וַיֹּ֫אמֶר; JM § 73d, p. 175). No course token stands there yet.

## Sources

Joüon and Muraoka (2011), pages as printed: § 7 (p. 43), § 8e (p. 47), § 13 (pp. 53-54), § 18i (p. 69), § 19c (p. 76),
§ 21c (p. 78), § 24 (p. 82), § 29c (p. 90), § 30d-e (p. 93), § 32 (p. 96, pause), § 35e-f (p. 102), § 37c (pp. 106-107), § 38 (p. 108), § 40a n. 3 (p. 113), § 41
(p. 115), § 42 (p. 120), § 43 (p. 123), § 44 (p. 124), § 47 (p. 128), § 48 (p. 130), § 49 (p. 133), § 50 (p. 136),
§ 51 (p. 138), § 52 (p. 140; § 52c p. 142), § 53 (p. 145), § 54 (p. 148), § 59a (p. 156), § 61 (p. 158), § 68-70
(pp. 167-170), § 72 (p. 172), § 73 (p. 174; § 73d p. 175), § 75 (p. 177; § 75g p. 180), § 78 (p. 185), § 79 (p. 188), § 80
(p. 195; § 80h p. 198), § 89 (p. 244), § 92 (p. 253), § 94 (p. 262; § 94h n. 4), § 96-97 (pp. 269, 285; § 96Ab, § 96A segolates), § 98 (pp. 292-294), § 99 (p. 295), § 100b-c (p. 296), § 102l-o
(p. 303), § 103 (p. 309), § 104c-d (p. 319); paradigms P1 (pp. 618-619), P2 (pp. 620-621), P16. Khan, *The Tiberian
Pronunciation Tradition of Biblical Hebrew* (2020), vol. I, I.2.8, for the shewa. The library's notes in
`nabu/notes/hbo/`.

## The free variants (2026-12-05)

The lexicon's last 19 pinned forms were free variants. **Pinned: 0**; 3,325 tokens given, 269 listed.

- **Given now (11):** five spelled-only copies the rules already give (אֱלֹהֵי, פְּנֵי, רַחֲמֵי, שָׁמָיִם and the
  spelled copies beside הֵמָּה, הִוא, רֹעֵה); עַמִּי, whose bare tokens now list `sfx-1cs` as the others do; לְמַעַן,
  whose form is now the conjunction as one word (מַעַן alone is never written); גְּזֹרוּ (1 Kgs 3:26, in pause), by a
  new `impv-v` template in pause (the theme vowel kept and stressed, as the imperfect's: JM § 32d), with גִּזְרוּ out
  of pause (3:25). Vectors `realise/hbo/impv/*`, `realise/hbo/lemaan`.
- **Listed (8, free, each with its verse):** אַחֲרֵי beside אַחַר; אֲכָל (Gn 3:11) beside אֱכֹל; הֵמָּה beside הֵם; the
  Pentateuch's ketiv הִוא (qere hîʾ); נָעֳמִי and אָנִיָּה, where the Codex writes the qamets hatuf as qamets; יַחְדָּו
  beside יַחַד; and רֹעֵה, a participle in construct (Gn 4:2), which the course does not name (`cons` does not merge
  onto a participle): when it does, the construct's -ēh can be a rule. Every one REVIEW.

## Irregulars to a minimum (2026-12-06)

The owner's A to D ("A-D all look solid"). Listed tokens 227 to 177; tokens given only by a free variant 101 to 3.
Every one REVIEW; vectors `realise/hbo/article/unwritten`, `construct-i/2ms`, `mah/*`, `preposition/pretonic`,
`pause/akh`.

- **A, the article listed:** the 85 tokens where בְּ, לְ, כְּ write the article (בַּגָּן, לָאִישׁ) list `{lexeme: ha,
  surface: ''}`; `n` and `head` renumbered. The prepositions' free allomorphs with the article are gone. u15's story
  question lost a distractor (אֲדָמָה, whose token now lists the article: no other feminine noun is written with a bare
  בְּ by then), REVIEW.
- **B, אָב and אָח (JM § 98):** class `construct-i`, its -î- written by the singular suffixes' first allomorph (אָבִיךָ,
  אָחִיו); their listed forms are gone.
- **C, מָה (JM § 37c):** chosen by the next word as written (`before: {nextWord: true, startsIn}`: a condition that says so reads the
  next word's letters, at the token's end only): מֶה before ח and before ה or ע with
  qamets, מָה before א and ר, else מַה. The engine gained the next word's text (`RealiseOptions.nextText`, core-cli
  `nextText`; the compiler passes the next token's surface where only space parts them, as it passes `next`).
- **D, לָ before a stressed syllable (JM § 103b):** `rule:hbo-preposition|pretonic`, a rewrite onto an infinitive
  (לָשׁוּב), never a free form. `beforeStress` now counts a first letter that is no nucleus (the shewa) as one syllable
  before the next nucleus. The pausal לָךְ (Ex 20:12, silluq; its token labelled pause) is
  `rule:hbo-pause|akh`: a one-letter preposition's -ḵā is -āḵ in pause (JM § 103d).
- **E, הִנְנִי and its pausal הִנֵּנִי (JM § 102k; the owner, 2026-12-07):** an allomorph may name a `context` and
  holds only of a token in it, chosen before one that names none (schemas/lexicon `Allomorph.context`, core
  `allomorphHolds`). הִנֵּה's stem before -nî is הִנְ-, in pause הִנֵּ- (`before: {with: [sfx-1cs]}`: the suffix's
  shape follows the stem's, so a text condition would go round). Every הִנֵּנִי in the course is labelled pause, every
  הִנְנִי not, but s.07.12 (הִנֵּנִי בְּנִי, drafted), whose pause label stands mid-verse (REVIEW: the Codex has
  הִנֶּנִּי בְנִי, Gn 22:7). The energic הִנֶּנִּי stays listed. Listed tokens 177 to 166.
- **F, הָלַךְ's imperative (the owner, 2026-12-07):** its three free forms are gone. לֵךְ is class I-yod's, לֶךְ־ before a
  maqaf `rule:hbo-maqaf|tsere`, and the lengthened imperative's -â (JM § 48d) is a lexeme of its own, `impv.long`
  (`Variant=Long`, as fa's long forms; it selects `impv-v`, the stem before a vowel): לְכָה, הַגִּידָה (whose listed
  form is gone too). The seven drafted closed-first tokens that wrote לֶךְ with no maqaf are לֵךְ now, as the Codex
  writes it alone (1 Sm 20:42); their clips were made again and aligned. `impv.long` is introduced at
  hbo.u09.what-are-you-seeking and is `closed.except` until a closed-first sentence writes one. Listed 166 to 144.
- **G, the rest that rules can give (2026-12-07; "take care of all of them you can"):** listed 144 to 63, every
  change REVIEW, vectors `realise/hbo/short/*`, `numeral/*`, `adjective/*`, `gentilic/*`, `particle/*`, `suffix/*`,
  `pause/ekha-*`.
  - The III-he short forms (JM § 79i): stem templates where the second radical is yod (וַיְהִי, יְהִי) or alef
    (וַיַּרְא; its jussive יֵרֶא is not written), and the stated class `apocope-ee` (בָּכָה: וַיֵּבְךְּ; in the hiphil הִשְׁקָה: וַיַּשְׁקְ, #612; the second
    radical cannot say which, וַיִּרֶב). 34 tokens.
  - שְׁנֵיהֶם: the numeral two takes the dual's suffixes as a noun does (`rule:hbo-plural-suffix|dual` onto NUM, its
    stressed patah the set `PATS`; class plural-only).
  - אֲדַמְדָּם (Lv 13-14): `fem-et` too. `rule:hbo-segolate|feminine` turns a tsere or a qamets into the segol (אַחֶ֫רֶת,
    אֲדַמְדֶּ֫מֶת), as JM § 89g gives the one ending to nouns with a short i and with a short a; a holem stays
    before -eṯ (§ 89i: שְׁחַרְחֹרֶת), outside this rule. Its fp אֲדַמְדַּמֹּת is stored, and `cells` leaves out the mp,
    which the Codex lacks (#242). REVIEW.
  - אַחֵר: classes `fem-et` (fs is -eṯ, `rule:hbo-segolate|feminine` makes the segolate: הָאַחֶ֫רֶת) and
    `virtual-doubling` (its patah reduces as a qamets two syllables before the stress: אֲחֵרִים). עִבְרִי: class
    `gentilic`, fs -iyyâ (עִבְרִיָּה); a gentilic's plural (-îm or -iyyîm) is not stated.
  - The particles' stems before a suffix are allomorphs, as מִן's מֵ- and מִ- were: אֹת- per suffix and אֶתְ- before
    -ḵem (JM § 103k), עָל- (gone 2026-12-15: the pretonic lengthening gives it), אַחֲר-, כָמוֹ-, קְרָאתָ-, אַיֶּ- (before -ḵâ), מִמֶּ- and מִמֶּנִּ- (before -nû, -nî; JM §
    103d), אֵינֶ- (before -nû). Those whose suffix shape follows the stem are chosen by the suffix lexeme (`with`), which
    means every lexeme listed, so one line a suffix.
  - After a verb's ending -û the suffixes are -hû and -nî (JM § 61: תְּמִיתוּהוּ, יְנַחֲמוּנִי; the Codex writes the û
    defectively, a free spelling); and a prefix with qamets (י, ת, נ) reduces two syllables before the stress,
    `rule:hbo-reduction|prefix` (JM § 80g). הֲשִׁבֵנִי was the defective î, already free.
  - -éḵā: in pause a verb's stem is the one before a vowel (`rule:hbo-pause|ekha-verb`: וְיִשְׁמְרֶ֫ךָ, Nu 6:24); and
    the pausal -éḵā holds at `pause-minor` too, the two tokens that write it labelled so (בְּבֵיתֶ֫ךָ, Dt 6:7;
    וּמִשְׁעַנְתֶּ֫ךָ, Ps 23:4, revia mugrash).
- **H, the energic nun (2026-12-07; "Why don't you just write the energic rules?"):** a lexeme of its own,
  `energic` (PART, label ENRG; `gloss.abbr.enrg`), merged between a word and its pronoun suffix: -én- stressed, after
  the stem before a vowel (`selects`), its nun going into the suffix's first letter (`rule:hbo-energic`: `kaf` -ekkā,
  `nun` -ennî, `he` -ennû from -en-hû; JM § 61f, 102k, 103d). The suffixes take their shape after it by `with`. Its
  tokens list it: אַרְאֶךָּ, וִיחֻנֶּךָּ, הִנֶּנִּי, and אֵינֶנּוּ and מִמֶּנּוּ, whose stems before the suffix were
  allomorphs holding the energic (אֵינ-, מִמּ- now). Introduced at hbo.u04.the-tree (מִמֶּנּוּ), `closed.except` until a
  closed-first sentence writes one. The geminate qal imperfect is stated (JM § 82: יָחֹן; before a suffix יְחֻנּ-, the
  prefix reduced), and the conjunction's yod branch runs again after the prefix's reduction (וִיחֻנֶּךָּ). s.07.12 is the
  Codex's הִנֶּנִּי בְנִי (Gn 22:7), its pause label gone. All REVIEW; vectors `realise/hbo/energic/*`,
  `geminate/impf`. Listed 63 to 58.
- **The gentilic's plural (2026-12-07, the owner):** -îm, the -î contracted with it (עִבְרִים, פְּלִשְׁתִּים), and
  -iyyîm a free allomorph beside it (הָעִבְרִיִּים, Ex 3:18). The Codex: עִבְרִים 17 times to עִבְרִיִּים once,
  פְּלִשְׁתִּים about 250 to פְּלִשְׁתִּיִּים twice (JM § 88Mg). פְּלִשְׁתִּי is class `gentilic`. REVIEW; vectors
  `realise/hbo/gentilic/*-pl`. Listed 58 to 57.
- Left listed (57): the nouns' irregular plurals and stems (אַחִים, בָּנִים, אֲנָשִׁים, נָשִׁים, אִשְׁתּוֹ, יָמִים, בִּתִּי,
  רֵעֵהוּ, מְלַאכְתְּךָ, הַבַּיְתָה, הַחֲצִי); אַחַת and שְׁתַּיִם (אֶחָד and שְׁנַיִם choose their gender: אַחַת
  needs the old doubled ח and d's assimilation to -t for one word); וַתֵּלַכְנָה; בְּלֶכְתְּךָ (Dt 6:7 has בְּשִׁבְתְּךָ beside
  it: lexical); יְהוֹשִׁיעַ and אֻכָּל (old forms); the free forms (אֵין, אַחֲרֵי, הֵמָּה, הִוא, יְהֹוָה, …).
## Rules named for gates (issue #63, 2026-12-18)

- Every rewrite carries a `branch` (29 had none: the one-way rules took `double`, `guttural`, `closed`, `nun`, `suffix`,
  `plural`, `ending`, `adonay`, `stress`, `retract`, and the quiescent alef after the 1cs prefix `holem`), and
  language.yaml `rules[]` names all 31 rules and their branches for a learner (core `gateNames`; every name REVIEW).
  conformance/realise-hbo.json's steps name the branches.
- 41 lesson sentences (`llm:claude@hbo-atoms-v1`, draft, REVIEW) write a second word for short atoms: on main the
  cohortative after -eh (נַעֲלֶה), the 3fp prefix (תִּשְׁמַעְנָה), the quiescent alef (אֹמַר), the helping vowel
  (שָׁמַעַתְּ), the weqatal's 1cs (וְשָׁמַרְתִּי, וְהָלַכְתִּי), the construct (דִּבְרֵי), suffixes on nouns (אִישֵׁךְ,
  אָבִיו, עַבְדֵיהֶם, בָּנֶיהָ, בֵּיתָהּ, בֵּיתֵנוּ, רֵעֵהוּ); on closed-first the construct's branches (דְּבַר,
  דִּבְרֵי, עַבְדֵי, מַלְאַךְ, אַדְמַת, מֵי), the segolate and geminate plurals (הָעֲבָדִים, הַמְּלָכִים, הַגְּמַלִּים), the
  wayyiqtol's 1cs (וָאֶשְׁמַע), the 1cs prefix before a shewa (אֲדַבֵּר, אֲכַבֵּד), the hollow verbs' -î and -û (קוּמִי,
  שׁוּבִי, קוּמוּ, יָקוּמוּ), the cohortative (נְדַבְּרָה, נַעֲלֶה) and the 3fp (תְּדַבֵּרְנָה). Built with the gate
  builder; every form is the rules' and was read against the Codex's or a paradigm's. Readings by
  nabu.audio.pointing, the stress corrected where its rules erred (the readings stress what the Codex accents:
  עַבְדֵיהֶם final, בָּנֶ֫יהָ, תִּשְׁמַ֫עְנָה, יָק֫וּמוּ); REVIEW. Atoms on fewer than two lesson words: main 59 → 54,
  closed-first 82 → 62.
- Forms the rules gave wrong, so left out (each a rule to fix, issue #63's follow-up; fixed by issue #241, below): the construct of עֵץ (עְצֵי for
  עֲצֵי: no branch reduces a guttural's tsere), a feminine's construct and suffix forms after a closed syllable (בִּרְכַת for
  בִּרְכַּת, בְּרְכָתוֹ for בִּרְכָתוֹ), a segolate's plural construct (מִלְכֵי for מַלְכֵי), the 3mp suffix on בָּנִים and
  דְּבָרִים (בָּנֵיהֶם, דָּבְרֵיהֶם for בְּנֵיהֶם, דִּבְרֵיהֶם), שֵׁם before -ḵā (שְּׁמֶךָ for שִׁמְךָ), הָלַךְ's 3fp
  (תֵּלֵכְנָה for תֵּלַכְנָה), אָמַר's wayyiqtol 1cs (וָאֹמֶר for וָאֹמַר).
- The gate builder now writes hbo: a course whose text carries its vowel marks (a vocalization layer that spells, no
  vocalization file) gets its words pointed and its reverse sets plain, and the profile's `writing` ends a sentence with
  sof pasuq and binds אֶת, אֶל, עַל, כָּל, מִן to the next word with a maqaf (a `bound` join: no space, outside both tokens).

## Forms the rules gave wrong (issue #241, 2026-12-19)

The nine forms #63's lesson words found. Each is a rule, general and REVIEW, with a vector in
conformance/realise-hbo.json; `nabu forms`: 3,649 tokens given, 61 listed (3,648 and 62 before), none unaccounted.

- **A guttural's tsere in the construct** (`rule:hbo-construct|pretonic`): hataf patah, not a bare shewa: עֲצֵי (JM §
  96Ab), as the plural-series prepositions' (`construct/guttural-tsere`).
- **Three syllables before the stress** (`rule:hbo-reduction|heavy`, before the propretonic): an open qamets or tsere
  reduces too, so the plural noun's heavy suffixes -êḵem, -êhem take the construct's stem: דִּבְרֵיהֶם, מַלְכֵיהֶם
  (JM §§ 94, 96; `reduction/heavy`). יוֹם and בֵּן are no longer `qamets-kept`: their plurals reduce in the construct
  and before the heavy suffixes (בְּנֵיהֶם, יְמֵי; `reduction/heavy-listed`); before the light ones the qamets is
  pretonic and stays (בָּנֶיךָ) without the class.
- **Two shewas at a word's start** that a reduction left, outside the construct too (`rule:hbo-reduction|shewa`):
  hireq and a medial shewa, בִּרְכָתוֹ (JM § 22; `reduction/shewa`); a segolate's first is its old patah
  (`rule:hbo-reduction|segolate`): מַלְכֵי, נַעֲלֵי, מַלְכֵיהֶם (JM § 96A, Lambdin § 92; `reduction/segolate`). The
  construct's own `shewa` branch stays for the construct with no prefix; the new one reads past a prefix (לְדִבְרֵי).
- **A prefix before the closed syllable** (`rule:hbo-preposition|reduced`, `rule:hbo-conjunction|reduced`): בְּ, כְּ,
  לְ took hireq and וְ shureq before a stem's first shewa (בִּבְרָכָה); where a reduction has since closed that
  syllable they have their shewa again (בְּבִרְכַּת), the conjunction keeping its shureq before a labial (וּבִרְכַּת).
  A new notation set, `NLAB`.
- **The feminine construct's dagesh lene** (`rule:hbo-dagesh-lene|closed` on the construct singular feminine): בִּרְכַּת
  (Gn 28:4; JM § 97A). The shewa after the closed syllable of a plural or a suffixed form is medial and takes none
  (דִּבְרֵי, בִּרְכָתוֹ, מַלְכֵי), so the branch holds of the feminine construct singular alone.
- **A I-yod imperfect before -nâ** (stem templates with `Gender: Fem, Number: Plur`): ē is a, תֵּלַכְנָה, וַתֵּלַכְנָה
  (Ru 1:7), whose listed form is gone; a III-alef one's segol before its quiescent alef (תֵּצֶאנָה; JM §§ 75, 78; P16).
- **The 1cs wayyiqtol of a I-alef verb** (a `wayy` template with `Person: 1, Number: Sing`): not shortened, its stress
  not drawn back, וָאֹמַר (Dt 1:9; JM §§ 47, 73b); in pause still וָאֹמַר (class pause-a) and וָאֹכֵל. The vector
  `pause/alef-verb` lost its stress step: the pausal ē's mark is where the stress rule would put it.
- **שֵׁם before -ḵā** was right: the rules give שִׁמְךָ out of pause and שְׁמֶךָ in it. The gate builder had copied the
  course's pausal שְּׁמֶךָ (u06, its dagesh after מַה־). It now copies no token read in a `context`, and first one
  written as core spells it (pipeline/src/nabu/gate_builder.py; shared code, every course's builds).
- **nabu.audio.pointing's stress rules** (where no accent says): the heavy suffixes and the perfect's -tem are final
  (diḇrêhem, ûšəmartem; the segolate rule had stressed the ê), the weqatal's -tî and -tā final (wəšāmartî), a hollow
  verb's -û after its long vowel and the -nâ after -ê- not (qû́mû, yāḇṓʾû, təšûḇếnâ). The readings of #63's lines were
  corrected by hand already; nothing pinned changes. Reading the rules' computed stress instead is not done.

## Forms the rules gave wrong (issue #388, 2026-12-20)

Forms the new gate sentences and #382's review found. Each is a rule or allomorph, general and REVIEW, with a vector
in conformance/realise-hbo.json; `nabu forms`: 5,896 tokens, 5,774 given, 122 listed, none unaccounted.

- **A hollow perfect before -tem** (the `perf-h` templates): patah, קַמְתֶּם; with a quiescent alef qamets, בָּאתֶם
  (JM § 80; `perfect/hollow-2mp`).
- **The perfect with an object suffix** (new `perf-s` templates, which the object suffixes `select` after the
  imperfect's, infinitive's, participle's and imperative's): the first vowel reduces and the second keeps its stem
  vowel, שְׁלָחַנִי; III-he 1st and 2nd persons -î-, 3cs -āh, 3cp bare (עָשׂוּנִי); hollow verbs keep their vowel. The 1cs
  -tî takes the stress before a suffix (an allomorph of `perf-1cs`): שְׁמַרְתִּ֫יו (JM § 62; `perfect/suffix-1cs-3ms`,
  `perfect/suffix-3ms-1cs`). The 3cp's lengthened -û- before a suffix (שְׁמָרוּהוּ) is not stated yet.
- **The imperative with a suffix** (`impv-s`): an o-class qal qamets hatuf, שָׁמְרֵנִי; an a-class or III-alef one
  shewa and qamets, שְׁמָעֵנִי, רְפָאֵנִי (JM § 61; `imperative/suffix-o`).
- **A holem before -ḵā** (`rule:hbo-heavy-suffix|qamets`): qamets hatuf, יִשְׁמָרְךָ (JM § 61; `imperfect/kha-holem`).
- **The directional -â on a segolate** (`rule:hbo-segolate`): qamets and a medial shewa, its stress drawn back,
  הָאָ֫רְצָה; on -ayim, מִצְרַ֫יְמָה (`rule:hbo-directional`; JM § 93; `directional/segolate-article`,
  `directional/ayim`).
- **The dual's stress** (`du`): -áyim, יָדַ֫יִם, כַּפַּ֫יִם; never before a suffix, so יְדֵיהֶם keeps the plural
  construct (`dual/bare`, `dual/suffix`).
- **כְּמוֹ with a suffix** (`kemo` allomorphs): כָּמוֹהוּ, כָּמוֹנִי (JM § 103j); after -ô the 3ms is -hû and the 1cs
  -nî unstressed (`kemo/suffix-3ms`, `kemo/suffix-1cs`).
- **Pause**: a hataf patah at a pausal word's start lengthens to patah before the drawn-back stress, אָ֫נִי
  (`rule:hbo-pause|retract`; `pause/ani`); a geminate preposition's -ḵā in pause is -āḵ, עִמָּךְ (`pause/geminate-akh`).
- **Not the rules'**: מַה־ before a word is right where the next word is given (the gate builder's maqaf, #388's
  comment); ראה's perf-2fp stress is the rules' and the reading came from pointing (#341 reads the rules' stress).

## Rule gaps of #501 (2026-12-21)

Each fix is tied to the Codex; every one REVIEW.

- **Segolates:** נַעַר, פַּעַם, שַׂעַר and דֶּרֶךְ are `segolate` (נַעֲרוֹ, נַעַרְךָ Jdg 7:10, דַּרְכּוֹ); a segolate's guttural
  hataf before its stem's closing shewa is patah (`reduction/hataf`, a segolate branch: JM § 22b, 96A). דֶּרֶךְ is
  `construct-same`. גַּן doubles (גַּנִּי, Song 4:16); דְּבַשׁ has the stem דִּבְשׁ- before a suffix (דִּבְשִׁי, Song 5:1).
  תַּחַת takes the plural series (תַּחְתָּיו, תַּחְתָּם … תַּחְתֶּיךָ).
- **I-alef verbs like אָהַב:** class `alef-e`, stated per verb: the imperfect of a I-guttural (יֶאֱהַב Pr 3:12,
  וַיֶּאֱהַב Gn 29:18, יֶאֱהָבַנִי 29:32, pausal יֶאֱהָב, תֶּאֱהָ֑בוּ Zec 8:17), the 1cs as אֹמַר's (וָאֹהַב Mal 1:2; JM § 73a, 68).
  יֶאֶהְבוּ out of pause is deduced (JM § 68), not in the Codex.
- **Pause, -āḵ:** `pause/akh` is the light prepositions' and אֵת's, wherever they stand (לָךְ, בָּךְ, עִמָּךְ, אֹתָךְ: JM § 103d,
  paradigm 20). The allomorph sfx-2ms ך after qamets duplicated it and is gone; so is sfx-3ms נּוּ after segol, which
  the energic already gives (יִרְאֶנּוּ, תִּרְאֶנּוּ Num 23:13).
- **III-he nouns' apparent plurals:** before -hem and -hā, מַרְאֶה and מִקְנֶה write the stem's vowel with yod
  (מַרְאֵיהֶם Dn 1:15, Gn 41:21; מִקְנֵיהֶם 1 Sm 23:5; JM § 96Ce). מַרְאֶיהָ and מִקְנֶיהָ are deduced the same way (no
  singular noun with -ֶיהָ is in the Codex). Stated per noun as stem allomorphs, as JM lists them; the suffixes'
  -hem after -ēy and -hā (now also after a verb's -û: רָאוּהָ Song 6:9, יֹאכְלוּהָ Lev 6:9, עִזְבוּהָ Jer 51:9) have
  hosts on both tracks.
- **Not yet:** a III-he noun with other suffixes (שָׂדֶה: שָׂדֵהוּ, שָׂדָהּ, שָׂדְךָ, JM paradigm 20) is not modelled: #512.

## Verbs before an object suffix (#523, #513, #495; 2026-12-21)

Checked against every suffixed verb of the Codex whose lexeme the lexicon has (2,753 words, by the morphology of
OpenScriptures' WLC): the rules gave 562 as the Codex writes them, and now give 1,047. Every one REVIEW.

- **The suffixes choose the suffixed stem alike:** -āh/-ehā, -ām/-ēm and -ānû/-ēnû now `selects` it as -ô and -anî did
  (לְקָחָהּ Dt 20:7, נְתָנָם 1 Sm 14:10); -ḵā takes the perfect's (נְתָנְךָ 1 Sm 24:11, its kaf without dagesh).
- **The imperfect's forms:** -ēm (וַיִּתְּנֵם); the 3fs is -ehā after a full vowel, an alef or a III-he verb (וַיֶּאֱהָבֶהָ Gn 24:67,
  וַיִּקָּחֶהָ, וַיַּעֲשֶׂהָ) and -āh after a reduced one (וַיִּתְּנָהּ, וַיִּלְכְּדָהּ), where -ehā stands free (וַיִּזְכְּרֶהָ; JM § 61f).
- **The perfect's second vowel**, open before -û, -ô or -ḵā, is long (`pretonic/lengthening`: שְׁלָחוֹ, עֲזָבוּנִי, שְׁמָרוּהוּ; JM § 62).
- **Stems added before a suffix:** I-nun (וַיִּתְּנֵהוּ, וַיִּקָּחֵהוּ, וַיִּשָּׂאֵהוּ), I-yod, I-alef (יֹאכְלֵם) and hollow qal, I-yod hiphil
  (תּוֹשִׁיעֵנוּ); the yod of a wayyiqtol whose prefix reduces is not doubled (וַיְמִיתֵהוּ; JM § 18m).
- **Plurals in -û:** a I-ayin III-he imperfect is יַעֲשׂוּ, יַעֲשׂוּהָ (Mic 2:1). An a-verb keeps ā before a suffix: תִשְׁמָעוּהָ (Jer
  13:17), שְׁמָעוּנִי (Gn 23:8); an o-verb's imperative and אָכַל's keep theirs (עִזְבוּהָ, אִכְלוּהָ). The gates s.09.106 and
  s.cv08.111, deduced for #501 as תִּשְׁמְעוּהָ and שִׁמְעוּהָ, are corrected.
- **Pause:** אָמַר's yiqtol keeps ē in its t- forms (תֹּאמֵר 1 Kgs 5:20, Pr 1:21) beside יֹאמַר (Is 10:8); an infinitive has no
  dagesh lene before -éḵā (לְהָרְגֶךָ Gn 27:42, עָבְדֶךָ Job 39:9; שָׁכְבְּךָ out of pause).
- **Not the rules':** two irregular forms found once, שִׂימָהּ and יְשִׂימָם.

## Nouns in -eh with a suffix (#512; 2026-12-21)

`rule:hbo-iii-he-noun` (JM § 96Bf, paradigm 20; REVIEW). The suffixes are the singular noun's, but -ēhû for "his".

- **suffix:** -eh goes before a suffix that begins with a vowel: שָׂדִי, שָׂדְךָ (in pause שָׂדֶךָ), שָׂדֵךְ, שָׂדֵהוּ, שָׂדָהּ; מִקְנֵהוּ,
  מַעֲשֵׂהוּ, מַרְאֵהוּ; מִקְנֵנוּ, מִקְנֵכֶם.
- **apparent-plural:** before -hem the -ê is written with yod: מִקְנֵיהֶם (8 in the Codex, beside מִקְנֵהֶם 3), מַרְאֵיהֶם, מִשְׁתֵּיהֶם
  (§ 96Ce). It replaces the stems stored on מִקְנֶה and מַרְאֶה; their -ehā with yod (מִקְנֶיהָ, מַרְאֶיהָ) stays stored.
- **The construct** (`rule:hbo-construct`, branch eh) is -ēh: שְׂדֵה, מַעֲשֵׂה, מַטֵּה.
- **Not the rule's:** שֶׂה (שְׂיֵהוּ, שֵׂיוֹ), -āw beside -ēhû (מִשְׁתָּיו, מַרְאָיו), plene before other suffixes (מַחֲנֵיכֶם).

## The letter after מַה־ (#436; 2026-12-21)

Not a rule of the word but of its neighbour, so the profile says it (profiles/hbo-Hebr.tiberian.yaml `writing.beside`;
JM § 18i, 37c; REVIEW): after מַה, joined by a maqaf, the next letter is doubled (מַה־זֹּאת, מַה־שְּׁמָהּ), but not a guttural or a
yod with shewa (מַה־יְדַבֵּר). The Codex doubles 212 of the 224 letters that can be. The gate builder writes it; מְלָאכָה no
longer stores a stem doubled for it. Whether a begadkefat loses its dagesh after another word ending in a vowel depends on
the accents (6,796 do, 10,301 do not), which the course does not write, so the composer still takes both from the course's
own lines.
