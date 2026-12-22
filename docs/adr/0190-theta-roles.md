# 0190. Theta roles: what an argument does is worked out from its head's frame, and says which noun is the subject

- Status: Proposed
- Date: 2026-12-21
- Amends: [0186](0186-valency-frames.md) (a frame's slots, by UD relation)
- Issues: #538, #472 (case 1)
- The owner's rulings of 2026-12-21: on #538, "for the most part, theta roles could be assigned automatically. But we
  could have the option of override" and "We could have intelligent defaults though, on a language-by-language basis"; on
  #472, "theta roles should dictate what's the subject. Pick good defaults, but yeah, allow overrides".

## Context

A frame says where an argument stands (its UD relation), not what part it plays. In *Marta je Poľka*, *Hannes isch mei
Bruader* and *ὁ Ἀσκληπιὸς θεός ἐστιν* both nouns are nominative and agree with the copula, so the merge can prove
neither its subject. What tells them apart is a role: one is described, the other said of it.

## Decision

**Roles are worked out, not stored** (as a composite's fields are, ADR 0170). language.yaml `roles` is an ordered list
of rules, REVIEW; the first that fits a slot gives its role. A rule reads the slot's relation, the head's part of
speech (`pos`), the frame's other slots (`with`), what the slot governs (`as`) and the head's values as written (`has`:
its voice). Core `frameRoles` does it (core-cli `frame-roles`), never Python.

**A slot's `role` overrides it**, REVIEW, stated only where the rules are wrong: yue 落's object is a theme (rain falls;
nothing is done to it). One that says what the rules give is the lint `frame.role-redundant`.

**The inventory** is `ThetaRole` in schemas/common.schema.json: agent, patient, theme, attribute, experiencer, stimulus,
recipient, beneficiary, instrument, location, source, goal. UD has no roles, so this departs from "tags, features and
relations are UD's"; the names are VerbNet's, a small set of them. `patient` is read broadly (whatever is acted on), so
that a language's default is right for most transitive verbs.

**Each language states its whole table.** No shared table with languages extending it: the tables are six short lines,
and what a language does stands in its own file.

**`prefer` says which word plays a role** where several could: tests in turn, the first that exactly one of two words
meets. `before`, it stands before the head and the other after it (bar, sk); `with: det`, it has an article (grc); `pos`,
it is a name (grc). `findHeads` reads it where two words are left for one slot of a head's frame; the other word takes the
one other slot it fits (`xcomp`). It decides nothing, and both stay unsettled, where:

- no test tells them apart (Κρίτων and Σωκράτης), or the other word fits no slot (*der Herr Gruber isch do*);
- a conjunction stands between them (*posteľ a stôl*, *väčší než Žilina*), or one has a `case` or `mark` of its own;
- a third word claims the slot, or the source states who fills it.

**The sentence overrides it**: a token's stated relation always wins. *Ξανθίππη ἡ Σωκράτους γυνή ἐστιν* (a name and an
article) states both.

A frame slot may also state `as`, the values the word in it has as written (a predicate noun's nominative). A word that
fits two such slots is placed by neither alone, so a word that only fails to agree is no predicate (τὰ γράμματα ... ἐστιν).

## Consequences

- Copulas have frames: bar sein and hoaßn, sk byť, grc εἰμί. Unsettled words: bar 79 → 53, sk 220 → 162, grc 60 → 36.
  Every relation this adds was read (2026-12-21); none found before is lost.
- What is left unsettled there is mostly coordinated nouns, one noun two verbs could take, and comparisons.
- Someone addressed beside a copula clause (*Ahoj, Lucka! To je tvoj byt?*) is stated `vocative`, since the merge does not
  see punctuation; sk *ako* before a noun is stated `case`.
- Not yet read by roles: mr's alignment (#458) and a default `expects` for a role (#481). The roles of verbs with one slot
  (*fall* or *walk*) come with their frames, course by course (#481).
