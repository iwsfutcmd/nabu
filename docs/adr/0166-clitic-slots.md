# 0166. Clitic slots: what a clitic brings decides what may stand beside it

- Status: Accepted (2026-12-01, the owner, with three answers: fa's object clitics added now; the indefinite never
  stands with the ezafe or a possessive on one word; a possessive on any pronoun for now). Built the same day.
- Date: 2026-12-01
- Amended the same day by [0158](0158-morphology-is-merging-lexemes.md)'s order-free merging: see the note at the end.
- Builds on [0158](0158-morphology-is-merging-lexemes.md) (merging lexemes: `on`, `twice`),
  [0159](0159-learning-merged-lexemes.md) (feature values only say what merges with what) and
  [0160](0160-persian-transcription.md) (fa's clitics, `clitic`, the `=` join). Amends, once accepted:
  [0145](0145-lexical-model.md)'s "an entry is one of the three" (a lexeme with a part of speech that merges onto a
  host may also say what it brings), and packages/katantra/languages/fa/notes/rules.md's "the ezafe and the possessives are words of their own
  written onto their host: no `on`".
- The owner, 2026-12-01: the fa rules explorer builds پدرمت (پدر + poss-1sg + poss-2sg), "which is ungrammatical. A
  Persian noun phrase takes one possessive"; wanted: "a way for a clitic to say what it excludes or must follow,
  ideally in the existing `on` vocabulary rather than a second mechanism", a pronoun clitic's features kept its own
  (گفتمش must not clash with the verb's person ending), what the explorer and the realiser do with a refused clitic,
  and vectors in both harnesses. Earlier (ADR 0159, 2026-11-29): "feature values shouldn't exist, except as a way to
  indicate which lexeme can/need to merge with which other ones".

## Context

The merge engine (@nabu/core `realiseToken`; `mergingWord` in lexicon/realise.ts) refuses a lexeme for two reasons
only: its `on` fails on the word as it stands (`attach`: `pos`, `has`, `needs`, `lacks`, `complete`), or it brings a
value the word already has (`twice`). A lexeme with no `on` is never refused, and one that brings no value is never
refused twice. The explorer's add box (`addable`, through `mergeable`) offers whatever the engine would take.

fa's ezafe and its six possessives are `clitic` with neither `on` nor `realises` (packages/katantra/languages/fa/notes/rules.md: "words of their
own"). A possessive's person and number are its own `feats` (poss-1sg: PRON, Person=1, Number=Sing, Poss=Yes), which
never merge into its host; nothing else it has could refuse a second one. So the explorer offers any of them onto any
word, any number of times: two possessives (پدرمت), the ezafe and a possessive in either order, two ezafes, a
possessive on a verb. No course token stacks them (301 fa tokens write a possessive or the ezafe, one each), so
lessons and grading are unaffected: it is a gap in the model and in the explorer.

fa is not alone. In every merging language that inflects, some lexemes merge (`on`) and bring nothing, and the
explorer stacks them the same way:

| language | lexemes that merge and bring no value |
|---|---|
| apc | 29: the pronoun suffixes `obj-*`, `poss-*`, `la-*` (eight each); b-, 3a-, la-, hal-, w- |
| hbo | 16: the suffixed pronouns `sfx-*` (eight); ha-, ha.q, be-, ke-, le-, min, she-, we- |
| chg | 10: the copula's persons (`cop.*`), -dur, the ezafe, ke, -q |
| arb | 6: the proclitics bi-, fa-, ka-, li-, sa-, wa- |
| uz | 3: -chi, count, -q |

(Counted on main, 2026-12-01. fa's seven have no `on` at all; bar, es, grc and sk have none that merge without a
value.) Some lexicons already do what this ADR proposes: arb's obj-1sg brings `Person[obj]=1, Number[obj]=Sing` and
its poss-1sg `Person[psor]=1, Number[psor]=Sing` (and the construct state); uz's and chg's possessive suffixes bring
`Person[psor]` and `Number[psor]` and lack `Case` and `Person[psor]`. A second possessive there is `twice`.

## Decision (proposed)

### 1. A slot is a feature

There is no new key. A clitic says what it excludes and what it must follow as any merging lexeme does (ADR 0158 §2):

- **At most one per word.** The clitic brings a value (`realises`); a second lexeme that brings a value of the same
  feature is `twice`. Clitics that share a slot bring values of one feature.
- **Excludes.** `on.lacks` names the feature another clitic brings: the ezafe lacks the possessive's, the possessive
  lacks the ezafe's.
- **Must follow.** What stands nearer the base lacks what the clitic brings, so the clitic merges after it (fa's plural
  lacks the possessive's and the ezafe's features, as it already lacks the indefinite's `Definite`); a clitic that
  follows a whole word says `on.complete` (an object clitic after the person ending).

The feature is UD's where UD has one; otherwise it is language-specific and says so where language.yaml declares it,
as fa's `Variant` already does.

### 2. A pronoun clitic brings its person under its role; its own features stay its own

A pronoun clitic brings its person and number to its host under UD's layered features: a possessor's
`Person[psor]` and `Number[psor]` (as arb, uz and chg do), an object's `Person[obj]` and `Number[obj]` (as arb does).
A verb's own `Person` and an object clitic's never meet. گفتمش is goftan + past + 1sg (Person=1, Number=Sing) +
obj-3sg (Person[obj]=3, Number[obj]=Sing); گفتمشت is `twice` (Person[obj]). There is one lexeme per role, as apc
(-na "us", -na "our") and arb have them: fa's -aš "his" and -aš "him" are two lexemes with the same allomorphs.

A lexeme that is a word of its own and is written onto a host (ADR 0160: Leipzig's `=`) keeps its part of speech and
its own `feats` (poss-1sg: PRON, Person=1, Number=Sing, Poss=Yes): what it is. `realises` is what it brings to the
word it is written onto. ADR 0145's "an entry is one of the three" (`pos`, `realises`, `head`) gains one exception:
an entry that merges (`on`) may have a `pos` and `realises` both. `lexicon.kind` allows that pair there and nowhere
else.

### 3. What a clitic brings decides merges only

What a lexeme with a part of speech brings is read by the merge alone: the explorer, the realiser and the compiler's
token check. Its host's form does not take it:

- the compiler counts none of its values toward its host's forms: no cell, and no paradigm for a word the course
  writes only bare or with clitics (paradigms.py leaves a lexeme with a part of speech out of the affixes a cell is
  made of; counting it gave 50 fa nouns and adjectives a paradigm, پدری and پدرها for پدر);
- the bundle ships a lexeme's `realises` only where it is a value head (no `pos`). The device's views (a form's
  endings in core `lexemeForms`, the gloss dialog, form signatures, seen keys) see the clitic as they do now.

So no course's bundle changes for this (fa's gains only its object clitics, answer 2). The indefinite -i, a clitic that
is a value head, keeps making a form (نامه‌ای stays "indefinite").

### 3a. A clitic's join is a word's edge (found in building)

A clitic is a word of its own (ADR 0160), so its host ends where it joins (`=`), and it begins there. A rewrite's
`at: end` and `at: start`, and a pattern's `#`, hold there as at the form's own edges; never where an affix joins
(`+`). Without it goftan + past + -aš kept its infinitive's -an (گفتنش): rule:fa-past|an fires before an ending or at
a word's end, and a clitic is neither. Only fa marks clitics, so no other language's forms can change; fa's tokens
realise and read as before. fa's transcription keeps a verb's stress before a clitic in the same way (góftam-aš).

### 4. A refused clitic

- **The realiser** refuses a token that writes one as it refuses any merge: `twice` (the feature and both lexemes)
  or `attach` (the clitic and the condition that failed). It spells nothing. A course token written so is
  `form.unaccounted` ("the rules give nothing (twice)"), an error.
- **The explorer** never offers it (`addable`): its `on` fails on the word as it stands, or it brings a value the
  word has. An address that writes one anyway (typed, or from before) shows the refusal with its details, as it shows
  any, and no spelling. Picking a paradigm cell keeps the clitics on the word: `atCell` keeps every lexeme with a
  part of speech, not only those that bring nothing.

### 5. fa

Every line is REVIEW. The facts are the owner's (2026-12-01); the pages are Yousef's (2018): the ezafe pp. 48-50,
the possessives pp. 55-56. The object clitics' page will be cited when they are written.

| lexemes | bring | `on` |
|---|---|---|
| poss-1sg … poss-3pl | `Person[psor]`, `Number[psor]` | after; NOUN, PROPN, ADJ, PRON; lacks `Ezafe`, `Definite` |
| ezafe | `Ezafe=Yes` (language-specific: UD has no ezafe feature) | after; NOUN, PROPN, ADJ, ADV, ADP, PRON, or a VERB as its infinitive; lacks `Person[psor]`, `Person[obj]`, `Definite` |
| indef | `Definite=Ind`, as now | after; NOUN, ADJ, PROPN; lacks `Definite`, and also `Ezafe`, `Person[psor]` (answer 1) |
| obj-1sg … obj-3pl (new: answer 2) | `Person[obj]`, `Number[obj]` | after; VERB; complete |
| pl, pl-an, comp, sup | as now | lacks also `Person[psor]`, `Ezafe` |

The result:

- one possessive and one ezafe per word, never both on one word, and neither beside the indefinite;
- the plural, comparative and superlative stay inside them (کتاب‌هایم, never کتابم‌ها);
- the object clitic stands after the person ending: گفتمش, and گفتش after the past's zero third person. goftan + past
  + -aš with no person is refused.

Colloquial را (-o) is not in the course. When a sentence writes it, it is one more clitic in these terms: it brings
a value of its own (`Case=Acc`, say), lacks `Ezafe`, and the possessive lacks what it brings. That gives کتابمو, never
کتابوم.

The rule "one possessive per noun phrase" follows from the word's. Inside a noun phrase every word but the last
carries the ezafe (پدرِ خوبم), and no possessive stands beside the ezafe, so only the last word can take one. What a
merge cannot see is the phrase itself: whether the word that takes a possessive ends its phrase is syntax, beyond a
token.

### 6. Vectors

- **packages/katantra/vectors/realise-merge.json** (the fixture language): a layered value beside the base's own value of the same
  feature, which merges; the same layered value twice, which is `twice`.
- **packages/katantra/vectors/realise-fa.json**:
  - پدرم merges, with its values;
  - poss-1sg + poss-2sg is `twice` (Person[psor]);
  - the ezafe after a possessive, and a possessive after the ezafe, are `attach` (lacks);
  - two ezafes are `twice`;
  - the plural after a possessive is `attach` (lacks);
  - a possessive on a verb is `attach` (pos);
  - گفتمش merges, with Person=1 and Person[obj]=3; گفتمشت is `twice` (Person[obj]); goftan + past + -aš is
    `attach` (complete).

Both harnesses run them: the TypeScript one, and the Python one through core-cli. The explorer is TypeScript only,
so its `addable` for fa gets tests of its own: what it offers after a possessive, after the ezafe, and on a verb.

## Consequences

- fa's bundle changes only by the six object clitics (answer 2): every lexeme with `on` ships (`_merging_lexemes`),
  so they add six entries, and the golden fa session's hash moves. The possessives', the ezafe's and the
  indefinite's entries ship as before.
- The other languages in the table keep the gap until each is given values the same way, each its own step with its
  own diff. apc's pronoun suffixes come first: they stack in the explorer as fa's did, and they also stand on
  prepositions (معك), which needs a role of its own (answer 3). apc's and hbo's dimensions name no layered feature,
  so their paradigms would not change either. arb's proclitics stack legitimately in pairs (wa-sa-yaktubu), so a slot
  there is one per proclitic kind.
- ADR 0164's gloss table needs rows for the new values: the possessor's person and number, the object's, and
  `Ezafe` (fa's ezafe is already EZ there).
- The Data page shows the possessives' and the ezafe's `realises` and `on`, as it shows every key.
- fa's copula written onto its host (کجاست: koja + budan) is a word of its own written onto another too, with no
  `on`, so the explorer still offers it after any word. It is left for a later step: it merges itself (its tense and
  person), and its host is any predicate.

## The owner's answers (2026-12-01)

1. **The indefinite -i never stands with the ezafe or a possessive on one word** (کتابیِ, کتابمی, کتابیم). The
   indefinite lacks `Ezafe` and `Person[psor]`; the ezafe and the possessives lack `Definite`.
2. **fa's object clitics are added now** (obj-1sg … obj-3pl), though no sentence writes them: the explorer builds
   گفتمش and fa's vectors pin it. They ship (every merging lexeme does), so fa's bundle gains six entries.
3. **A clitic on a preposition** (azaš, barāyaš; apc ma3ak) stays open: a third role whose layer is not chosen (UD
   names none for a preposition's object). The course writes none in fa; apc writes 198.
4. **A possessive on any pronoun**, for now (REVIEW): nothing in the lexicon tells خود from من (both PRON,
   PronType=Prs), and giving خود `Reflex=Yes` would change its bundle features.

## Considered

- **A slot key** (`slot: possessive`, at most one per word). It is a second way to say what `realises` and `twice`
  already say.
- **One feature for the possessive and the ezafe** (a `Link` with values Ezafe and Poss). One `twice` would keep them
  apart, but the value would mean nothing beyond the slot, and the possessive still needs its person under its role
  to keep the object apart.
- **Clitics outside affixes as an engine rule** (no affix merges onto a word a clitic has merged onto; Zwicky and
  Pullum 1983), with no `lacks` added to the affixes. It holds of fa and is short, but it is a second way to state
  order beside `lacks`, which fa's indefinite already uses.
- **The possessives as value heads** (no `pos`, as arb's). The bundle would ship their `realises`, and the device would
  read a noun with a possessive as a form of the noun: the dialog's forms, gap-fill's form questions, seen keys. That
  is a lesson change ADR 0160 did not make.

## Note: order-free merging (2026-12-01)

ADR 0158's amendment of the same day (the owner: merging is order-free, the writing order derived) changes how §1's
"must follow" is stated, not what it says. `lacks` only excludes now: no other lexeme of the word brings the feature,
whatever order the lexemes were added in. So fa's plural, comparative and superlative no longer lack the clitics'
features (that would exclude کتاب‌هایم); the clitics state that they stand outside them (`outside: [lexeme:pl,
lexeme:pl-an, Degree]`). The exclusions stay as decided: the possessives lack `Ezafe` and `Definite`, the ezafe lacks
`Person[psor]`, `Person[obj]` and `Definite`, the indefinite lacks `Ezafe` and `Person[psor]`. §4 changes with it: the
explorer offers what can belong to the word in some completion, whatever was added first, and a token whose lexemes are
written in another order is written in the derived one. So two of §6's fa vectors change: the plural after a
possessive is written before it (کتاب‌هایم), and goftan + past + -aš without a person is incomplete (it still needs its
person), no longer `attach`. The indefinite's `lacks` no longer names `Definite`, which it brings itself.

## Amendment (2026-12-09, the owner)

A clitic brings a role only where its form shows it. Spanish me, te, nos and se are one form whether the object, the
indirect object or a reflexive: "if those are all surface-level the same, is the distinction entirely semantic? seems
like it shouldn't belong in grammar in that way". They merge onto their verb bringing nothing, as apc's and hbo's
pronoun suffixes do; lo and le, whose forms differ, keep their case as their own value. fa's possessives and object
clitics share their forms too, but their host tells them apart (a noun's possessor, a verb's object): that is grammar,
and they keep their layers.

