# 0170. Lexemes made of lexemes: store as little as we can, derive as much as we can

- Status: Accepted (the owner; recorded 2026-12-12, with the amendment of 2026-12-11)
- Date: 2026-12-08
- Amends [0145](0145-lexical-model.md) (a Semitic root is no object; families are computed from base links) and
  [0163](0163-word-formation-in-the-glossary.md) (`base` and `pattern` a record for the glossary); builds on
  [0158](0158-morphology-is-merging-lexemes.md) (merging), [0159](0159-learning-merged-lexemes.md) (what is learned),
  [0150](0150-pattern-display.md) (showing a pattern) and [0167](0167-no-lexeme-chosen-by-its-neighbour.md) (what a
  form may depend on).
- The owner, 2026-12-08: "the concept of lexemes being built out of other lexemes […] a lexeme can either be terminal
  (consisting of its own form(s)) or can consist of the merge of multiple lexemes. What makes a multi-lexeme lexeme
  different than a standard merge realization is it comes with separate semantics." And: "the overall principle is
  'store as little as we can, derive as much as we can'. So it might be the case that we need to store things like
  `pos`. But we should avoid it wherever possible."

## Context

A lexeme stores its lexical form (ADR 0145). Three things already reach past that, each on its own:

- **A listed item whose form is its parts'** (`form: {parts, inflects, agrees}`, ADR 0145): es *tener que* and
  *palma real*, apc *3a albak*, *shu bak*, *3mol ma3rouf*. Its meaning is its own; its form is realised from its
  parts (core `phraseOfParts`). This is the idea, but between words: the parts come out as words joined by spaces.
- **What a derived word is made of** (`base`, `pattern`, ADR 0163): chg's 20 derivatives (qoychi: `qoy` + `ci`) and
  fa's derivatives and compounds (31). A record only: the word still stores its `form` and its `pos`. chg's generator
  checked once that the stored form is what the rules give for base and pattern (packages/katantra/languages/chg/notes/rules.md), and nothing
  checks it since. A pattern's `head: {takes, makes, sets}` is stored on 16 entries and read by nothing.
- **A pattern lexeme** (`PatternForm`, a template per root class) and a stem choice that fills one
  (`selects: {pattern: …}`, core `stemOf`): in the schema and the engine, used by no lexicon.

The Semitic lexicons store a verb's root inside it. arb's `ittasala` "get in touch" is
`form: {radicals: [و, ص, ل], form: VIII, source: ryding 2005}`: its radicals and its Form are fields, "VIII" a key
into language.yaml's `stems` (several templates by root class and by the word's values: perfect, imperfect,
passive, command, participle, short stem). The same radicals are stored again in `wasala` (I); arb has 43 such verbs
over 39 roots, apc 75 over 72, hbo 113 over 100 (shuv, heshiv and shovev store the same three radicals). apc's `form`
already names nominal patterns as well as Forms (mef3al, fe3le, colour).

ADR 0145 ruled the root out: "A Semitic root is neither a morpheme nor an object. Its radicals are a field of a base
lexeme's lexical form", and "a derivative's parts are its base lexeme and its pattern" (مَكْتَب ← كَتَبَ + مَفْعَل),
with evidence that a nominal derivative is made from a word, not a root: the pattern's vowel follows the verb's
imperfective (يَكْتُبُ → مَكْتَب, يَجْلِسُ → مَجْلِس), the passive participle keeps the verb's preposition, the
diminutive takes the noun's gender. That evidence is about nominal derivatives. A verb's Form takes none of Form I's
vowels, and many a Form VIII or X verb has no Form I in use: there the root is what the Form is made from.

## Decision (proposed)

1. **A lexeme is terminal or composite.** A terminal lexeme has its own form (or forms, allomorphs, a paradigm's
   stored cells) as now. A composite lexeme is made of other lexemes (`base`, one or several, and a `pattern` where a
   head joins them) and has its own meaning: its gloss, notes, source, and anything that is not its parts' (ADR 0145:
   a derived word is a lexeme of its own because its meaning is not wholly its parts', the owner, 2026-11-28).
   A composite's parts may be composites (مَكْتَب: كَتَبَ + مَفْعَل, كَتَبَ: its root + Form I).

2. **Store as little as we can, derive as much as we can.** A composite stores no field its parts give:
   - its **form** is what the rules make of its parts (below), never stored where they give it;
   - its **part of speech** is its pattern's `head.makes`; its **features** what the head `sets`;
   - a field is stored only where nothing derives it (a compound with no head: fa دانشجو; an exocentric compound), or
     where the word has drifted from its parts (an override: fāʿil's كاتب *kātib* "writer" is a NOUN, maktūb
     "letter" too). A pattern's `makes` is a default, not a claim about every word: the NOUN/ADJ line in Arabic is
     soft (the owner), and UD's tag by distribution (Lexical model notes) has the last word.

3. **A Semitic root is a lexeme** (amending ADR 0145): its form is its radicals (`form: {radicals: [و, ص, ل]}`), it
   has no part of speech (it is never a word) and needs no gloss; its root class is derived from its radicals, as now.
   It is the base of the verbs of its Forms. A nominal derivative's base stays the word ADR 0145's evidence names
   (مَكْتَب from كَتَبَ, its vowel read off the verb's present: an allomorph by its base's stored values, which ADR
   0167 allows), and is the root only where no word of the root is in use. Families are what share a root lexeme
   (amending "families are computed from base links; there is no family object": the root is that object now, and
   still nothing else is).

4. **A Form is a pattern lexeme** (`lexeme:form-viii`): `head: {takes: [root], makes: VERB}`, a gloss ("reflexive,
   middle or reciprocal of I"), and its stem set: the templates in language.yaml's `stems` stay there (they are rules)
   and are keyed by the Form as now. Its citation, shown as ADR 0150 shows a pattern (iftaʿala), is its citation
   cell's stem: derived, never stored. `root` is the one value of `takes` that is no UD tag; it names a root lexeme.

5. **What a Form leaves open stays on the composite.** Form I's vowels (kataba a/u, jalasa a/i) are given by neither
   the root nor Form I, so `kataba` stores `vowels: {past: a, present: u}`, as it does now. Where a radical, a Form or
   a vowel is deduced, its `source`, `basis` and `note` stay with what they vouch for: on the root for the radicals,
   on the composite for its Form and vowels.

6. **Core derives a composite once, when it compiles a language** (`compileLanguage`): a root + Form composite becomes
   the `RadicalForm` the engine reads today ({radicals, form, vowels}); a base + affix pattern becomes the lexical form
   the rules realise for them, its boundary kept (chg ke̩mä+či). Its part of speech and features are filled in from
   the head. Nothing after that step changes: stems, sound rules, merging, spelling, paradigms, the token check. Never
   in Python: the compiler asks core (core-cli), as for every realisation.

7. **Checks** (compiler lints, each with a fixture): `lexeme.derivable` (warning) a stored field equal to what its
   parts give, which then comes out; `lexeme.override` (info) a stored field that differs, the review list;
   `lexeme.head-takes` (error) a base whose category, or root, the head does not take; `lexeme.underivable` (error) a
   composite with no stored form whose parts give none.

8. **Nothing is learned from the parts yet** (as ADR 0163). A token names the composite; the composite is learned
   whole (ADR 0159). The bundle carries a composite's parts as `madeOf`, one level, and a root or a Form named there
   is in the bundle's lexicon for the glossary, as دانش and جستن are. Whether a learner is credited for a root or a
   Form across its words (a family card) is a later decision.

## What an entry looks like

```yaml
- id: lexeme:root-wsl
  form: {radicals: [و, ص, ل], source: ryding 2005}
- id: lexeme:form-viii
  head: {takes: [root], makes: VERB}
  gloss: {en: 'Form VIII: reflexive, middle or reciprocal of Form I'}
- id: lexeme:ittasala
  base: lexeme:root-wsl
  pattern: lexeme:form-viii
  gloss: {en: get in touch}
- id: lexeme:wasala
  base: lexeme:root-wsl
  pattern: lexeme:form-i
  vowels: {past: a, present: i}
  gloss: {en: arrive}
- id: lexeme:qoychi            # chg: form qoyči and pos NOUN come from qoy and ci's head
  base: lexeme:qoy
  pattern: lexeme:ci
  gloss: {en: shepherd}
```

## Order of work

1. Schemas (schemas/, then `pnpm codegen`): a root's form `{radicals}`; `takes` may name `root`; an entry with `base`
   and `pattern` may leave out `form` and `pos`; `vowels` and `source` on a composite. Examples valid and invalid.
2. Core: composites derived in `compileLanguage`, part of speech and features from the head; conformance vectors in
   both harnesses.
3. arb first (no course uses it): 43 verbs become 39 roots, Form lexemes for I to X, and 43 composites.
   packages/katantra/vectors/realise-arb.json and packages/katantra/languages/arb/notes/verbs.md must come out unchanged: that is the proof.
4. chg and fa: their derivatives drop `form` and `pos` where the parts give them; every bundle byte-identical.
5. The lints, then `lexeme.derivable` run over every lexicon for other stored fields a rule already gives.
6. apc and hbo (courses with clips): roots and Forms (binyanim) the same way; their bundles byte-identical too.

## Consequences

- One mechanism for "made of": what was a record (ADR 0163) is what a form comes from, and a stored field beside it
  is either redundant or an override someone can review.
- A root's radicals are stored once (hbo: 100 roots in place of 113 copies), and a word family is a query over a
  root lexeme.
- Bundles do not change shape: composites ship as lexemes do now, their parts as `madeOf`.

## Open questions for the owner

1. **Form I's vowels** (settled 2026-12-09: lexemes of their own, below): stored on the verb (above), or six Form I pattern lexemes, the grammarians' classes (bāb
   naṣara a/u, ḍaraba a/i, fataḥa a/a, ʿalima i/a, karuma u/u, ḥasiba i/i), so a Form I verb stores nothing but its
   root, its class and its meaning?
2. **Ids** (settled 2026-12-09: in the script, below): `lexeme:root-wsl` and `lexeme:form-viii`, or another convention?
3. **A root's gloss** (settled 2026-12-09: every root has one, below): none (a root is no word), or an optional one for the glossary ("joining, reaching")?
4. **Phrases**: `form: {parts, inflects, agrees}` is the same idea between words. Fold it into `base` (parts) and a
   join (word or phrase) now, or leave it until both have been used more?

## Implementation (2026-12-08)

Built as decided above, the open questions left at their proposed answers until the owner rules (each easy to change):
Form I's vowels stay on the verb (1); ids are `lexeme:root-<radicals>` (ASCII: Arabic and Hebrew letters by a fixed
table, emphatics in capitals, ʿ 3, ʾ 2, ḥ 7, שׂ ś) and `lexeme:form-<key>` (2); a root has no gloss (3); phrases are
left as they are (4).

- Schemas: a radical form without a Form is a root's; a head's `takes` may name `root` and its `stems` names the Form's
  key in `stems`; a composite may store `vowels`, `source`, `basis` and `note`.
- Core: `compileLanguage` derives every composite once (`CompiledLanguage.composites`; the lexemes it holds have them
  filled in): a root and a Form give the radical form, a word of radicals and a stems head the same (apc's مفتح from
  فتح), a pattern's templates its stem, a base and an affix head the two joined. core-cli `composites` answers the
  resolved lexicon and the findings; packages/katantra/vectors/compose.json pins them (both harnesses).
- Pipeline: `load_language` (and a one-file course's own lexicon) takes the derived fields from core; the four lints
  are registered with fixtures.
- arb: 39 roots, 9 Forms, 43 composites; realise-arb.json, arb-verbs.md and arb-nominals.md unchanged.
- chg and fa: 9 and 23 stored fields came out (kemachi's form, the rest parts of speech); bundles byte-identical but
  for two `head-takes` fixes the lint found (chg -liq takes a PROPN: Bukharalik, Samarqandlik; fa -in takes a NOUN:
  آخرین). Their other derivatives store forms that differ from base + affix (harmony resolved, no boundary, a verb's
  stem): `lexeme.override`, the review list.
- apc (72 roots, 8 Forms and noun patterns: fe3le, fa3lal, colour on their roots, mef3al on its verb) and hbo (100
  roots, 6 binyanim): bundles byte-identical but for the roots and Forms added and each composite's `madeOf` (8).

## Amendment (2026-12-09): a tuple of lexemes, and a Form's vowels are lexemes

The owner, 2026-12-09: "the lexemes shouldn't be 'base' and 'pattern', they should just be formed with merge. so just
a tuple of lexemes." And: "I don't actually like this concept of the lexeme having a property saying how its vowels
should manifest. Those should actually be part of the lexemes that merge to create the final forms. This leads me
towards having separate lexemes for the vowel realizations of each form, even if it might be the case that they might
be 'classes with one member'."

This settles open question 1 and replaces decisions 1 and 5:

1. **A composite is a tuple of lexemes merged** (`lexemes: [...]`): no `base`, no `pattern`. What each part does is
   read off the part, never off a field name or its place: a part with a `head` (or a pattern's templates, or a value
   head) is the head; a part whose form is a Form's vowels is the vowels; the rest are bases, in the order the word
   writes them (a head that says `at: before` stands first, as before). Two heads, or two sets of vowels, give no form
   (`lexeme.underivable`).
2. **A Form's vowels are a lexeme** (`form: {form: I, vowels: {past: a, present: u}}`, a `VowelForm`), one per Form and
   combination of vowels, a class of one member where no other verb shares it. A verb stores no `vowels`: kataba is
   `[root-ktb, form-i, form-i.past-a.present-u]`. Vowels that fill another Form's stems are `lexeme.head-takes`. Ids
   name the Form and the vowels by slot, in the language's order (arb, apc: past, present; hbo: perf, impf, inf, pfx):
   `form-qal.perf-a.impf-o`. Their gloss names them for the Data page ("Form I vowels: past a, present u").
   A composite's `source`, `basis` and `note` stay with it (they vouch for its Form and vowels).

Built the same day: the schema (`lexemes`, `VowelForm`; `base`, `pattern` and `vowels` gone from entries), core's
composer, `made_of`, `lexicon.part`, the lint fixtures and packages/katantra/vectors/compose.json (two new vectors: another Form's
vowels, two sets of vowels). Vowel lexemes: arb 5 (the classes but ḥasiba), apc 10, hbo 17 (14 qal, 3 piel).
realise-arb.json, arb-verbs.md and arb-nominals.md are unchanged; the apc and hbo bundles change only by the vowel
lexemes and the `madeOf` that now lists them (paradigms and tokens byte-identical); every other bundle is unchanged.
Questions 2 to 4 (ids, a root's gloss, phrases) still wait.

## Amendment (2026-12-09): ids in the script, and roots glossed

The owner, the same day: "For IDs, I think we should just use script IDs. It's cleaner. For pattern names, just do
whatever is principled. For roots, they should have a gloss, one that makes sense." This settles open questions 2
and 3.

- **A root's id is √ and its radicals as its form stores them**: `lexeme:√كتب`, `lexeme:√שׁוב` (the shin's dot kept:
  √נשׁא and √נשׂא are two roots). √ is the linguists' sign for a root and is never in a word's id.
- **A pattern is named as its language's grammarians name it, in the script.** Arabic names a pattern by the model
  root ف ع ل, unvocalized but for the shadda that tells Forms apart: Form I فعل, II فعّل, III فاعل, IV أفعل, V تفعّل,
  VI تفاعل, VII انفعل, VIII افتعل, X استفعل; apc's nominal patterns the same way, by the template their stems write:
  أفعل (colours), فعلل (دفتر), فعلة (علبة), مفعال (مفتاح). This also removes the confusion of the old `form-mef3al`,
  which was no Form. Hebrew names its binyanim by their own names: קל, נפעל, פיעל (plene, as Hebrew writes the name),
  הפעיל, התפעל, פולל. A pattern a later lexicon names alike in one language (Form IV and the colour pattern, should
  apc gain Form IV) takes a suffix, as homographs do.
- **A Form's vowels keep their pattern's name** and name their vowels by slot, in the notation's own names:
  `lexeme:فعل.past-a.present-u`, `lexeme:קל.perf-a.impf-o`.
- **Every root has a gloss**: the sense its words share, as a dictionary of roots gives it ("writing", "joining,
  reaching", "returning"), drafted from the lexicon's words on it (REVIEW). The gloss dialog's list of what a word is
  made of (ADR 0163) needs every part glossed, so it now shows for every verb on a root (75 in apc, 113 in hbo).

Built the same day: arb's 53, apc's 90 and hbo's 123 roots, patterns and vowel lexemes renamed, 211 roots glossed;
the apc and hbo bundles change only in those ids, the roots' glosses and `madeOf`. Question 4 (phrases) still waits.

## Amendment (2026-12-11): a phrase is a tuple too, and no lexeme says word or phrase

The owner, on open question 4: "phrases should be tuples too. but why do we still need that word/phrase
distinction?" We do not: whether a lexeme's parts come out as one word or several is not the lexeme's to say. A
bound part (an affix, a clitic: its `on`) joins what it merges onto; free parts stand as words and merge across
words (ADR 0158's one merge); and where the spaces fall is the orthography's business (a Persian compound joined, with
a ZWNJ or apart; Hebrew's maqaf; German *anrufen* and *ruf … an*, one lexeme written as one word or two). This settles
open question 4.

- **A phrase is a tuple of free words with no head**, its parts in the order they are written (`lexemes: [tener,
  que]`, `[palma, real]`, `[3a, 2alb]`, `[shu, b]`, `[3emel, 3eref]`, `[doost, dashtan]`). ListedParts (`form: {parts,
  inflects, agrees}`) is gone from the schema; core's composites mark one (`Composite.phrase`, its parts), and its part
  of speech, which no head makes, is stored.
- **Its tokens name their word** (as before: `word`, the token's place in the phrase), and each word is its part
  merged with the token's other lexemes; a part has the phrase's own values for what its category requires (real in
  palmas reales: the phrase's feminine). So `agrees` is no longer stored.
- **In a cell (a paradigm, the lemma) the cell's lexemes go to the part they merge onto**: the one part that takes
  them, else the one of the phrase's part of speech (palma, not real); a part merged onto its neighbour (`on.at`: apc
  3a before albak) never takes them, and another part that takes them agrees (palmas reales). So `inflects` is no
  longer stored. Where two parts of the phrase's part of speech take them, the phrase has no cell of its own: apc's 3mol
  ma3rouf (3emel and 3eref are both verbs; its old paradigm wrote 3eref's he-past, عمول عرف, where the course writes
  معروف). Its tokens are unchanged. Making ma3rouf a lexeme of its own (Kline's "favour") would give it its cells
  again: a linguistic call left to the owner (REVIEW).
- **A compound written as one word** (fa دانشجو: دانش + جستن) is a tuple with no head that stores its form: an
  override until a compounding head (a head lexeme that joins its bases, as the Forms do) is written. None is yet.
