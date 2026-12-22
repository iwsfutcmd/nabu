# 0190. Theta roles are worked out from a head's frame; predication says which noun is a copula's subject

- Status: Accepted (the owner, 2026-12-22,
  [#552](https://github.com/iwsfutcmd/nabu/issues/552#issuecomment-7967359776): "Accept … 0190 …")
- Date: 2026-12-21
- Amends: [0186](0186-valency-frames.md) (a frame's slots, by UD relation)
- Issues: #538, #472 (case 1)
- The owner's rulings of 2026-12-21: on #538, "for the most part, theta roles could be assigned automatically. But we
  could have the option of override" and "We could have intelligent defaults though, on a language-by-language basis"; on
  #472, "theta roles should dictate what's the subject. Pick good defaults, but yeah, allow overrides". Later that day
  the owner asked whether theta roles are right for copular sentences at all, and agreed to the split below.

## Context

A frame says where an argument stands (its UD relation), not what part it plays. In *Marta je Poľka*, *Hannes isch mei
Bruader* and *ὁ Ἀσκληπιὸς θεός ἐστιν* both nouns are nominative and agree with the copula, so the merge can prove
neither its subject. A first version (#568) gave the copula roles, a theme and
an "attribute", and let the theme's rule pick the subject. That had the assignment the wrong way round. In generative
grammar the copula is mostly taken to carry tense and agreement only: the predicate noun is what gives the subject its
role, inside a small clause below the copula, and is no argument itself (Arche, Fábregas & Marín 2019, introduction and
Kim's chapter). What tells the two apart is how plainly each refers.

## Decision

**Roles are worked out, not stored** (as a composite's fields are, ADR 0170). language.yaml `roles` is an ordered list
of rules, REVIEW; the first that fits a slot gives its role. A rule reads the slot's relation, the head's part of
speech (`pos`), the frame's other slots (`with`), what the slot governs (`as`) and the head's values as written (`has`:
its voice). Core `frameRoles` does it (core-cli `frame-roles`), never Python.

**A slot's `role` overrides it**, REVIEW, stated only where the rules are wrong: yue 落's object is a theme (rain falls;
nothing is done to it). One that says what the rules give is the lint `frame.role-redundant`.

**The inventory** is `ThetaRole` in schemas/common.schema.json: agent, patient, theme, experiencer, stimulus,
recipient, beneficiary, instrument, location, source, goal. UD has no roles, so this departs from "tags, features and
relations are UD's"; the names are VerbNet's, a small set of them. `patient` is read broadly (whatever is acted on), so
that a language's default is right for most transitive verbs.

**Each language states its whole table.** No shared table with languages extending it: the tables are six short lines,
and what a language does stands in its own file.

**A copula gives no role.** Its frame's predicate slot says of which slot it is said (`xcomp: {of: nsubj}`: bar sein and
hoaßn, sk byť, grc εἰμί), and `frameRoles` gives neither a role.

**`predication` in language.yaml says which of two nouns is the subject**, REVIEW: tests in turn, the first that exactly
one of the two meets where the other fits the predicate's slot. The more referential noun comes first: a name (`pos`),
then a noun with the definite article (`with`: grc ὁ, bar der), then, where the language's order says anything, the one
before the copula (`before`: bar, sk; never grc, whose predicate may stand first). So *Hannes isch mei Bruader* and *Mei
Bruader isch der Hannes* have one subject, Hannes: the second is the first inverted. hoaßn's predicate is a name only,
so *Mei Freindin hoaßt Giulia* is said of the friend. `across` keeps to nouns on either side of the copula (bar, sk). It
decides nothing, and both stay unsettled, where:

- no test tells them apart (Κρίτων and Σωκράτης), or the other word does not fit the predicate's slot;
- a conjunction stands between them (*posteľ a stôl*, *väčší než Žilina*), or one has a `case` or `mark` of its own;
- a third word claims the slot, or the source states who fills either.

A noun for one of a people is a common noun, not a name (grc Ἕλλην, as sk Poľka), or *ὁ παῖς Ἕλλην ἐστίν* would be said of
the Greek.

**The sentence overrides it**: a token's stated relation always wins. No course sentence of the three needs one now.

**Not decided here.** UD makes the predicate noun the head and the copula its `cop`; the courses keep the copula as head
and the noun its `xcomp`, as before. Whether two nouns that refer alike (an equative) have a subject at all is disputed;
they stay unsettled.

A frame slot may also state `as`, the values the word in it has as written (a predicate noun's nominative). A word that
fits two such slots is placed by neither alone, so a word that only fails to agree is no predicate (τὰ γράμματα ... ἐστιν).

## Consequences

- Copulas have frames: bar sein and hoaßn, sk byť, grc εἰμί. Unsettled words: bar 79 → 53, sk 220 → 162, grc 60 → 36.
  Every relation this adds was read (2026-12-21); none found before is lost.
- Moving from the first version to this one changed the subject of one sentence (grc s.02.33 and its closed-first copy:
  *ἡ Κύρου μήτηρ Παρύσατίς ἐστιν*, now said of Parysatis) and let the source drop the relations it stated on *Ξανθίππη ἡ
  Σωκράτους γυνή ἐστιν*.
- What is left unsettled there is mostly coordinated nouns, one noun two verbs could take, and comparisons.
- Someone addressed beside a copula clause (*Ahoj, Lucka! To je tvoj byt?*) is stated `vocative`, since the merge does not
  see punctuation; sk *ako* before a noun is stated `case`.
- Not yet read by roles: mr's alignment (#458) and a default `expects` for a role (#481). The roles of verbs with one slot
  (*fall* or *walk*) come with their frames, course by course (#481).
