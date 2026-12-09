# 0172. What is taught: knowing a rule, not a word's form

- Status: Proposed (a first draft, the start of a longer project; nothing here is built)
- Date: 2026-12-09
- Builds on [0146](0146-what-is-learned.md) (learned means every part no rule gives; a rule's parts are its branches,
  each shown on two lexemes never seen in that form; seen is logged), [0158](0158-morphology-is-merging-lexemes.md)
  and [0159](0159-learning-merged-lexemes.md) (lexemes only, each by contrast; "a rule branch is a memory under its
  lexeme"), [0167](0167-no-lexeme-chosen-by-its-neighbour.md) (a form depends on its base's class or on sound: the
  four moves), [0171](0171-composed-sentences.md) (composed sentences). Settles, once accepted, ADR 0146's open point
  (what the performance model keys; what a simulated learner knows of a rule) and docs/rules-design.md's stage 5
  (the owner's answer 5 of 2026-11-23: a memory per branch now, "needs an ADR").
- The owner, 2026-12-09: a course teaches lexemes, each made of several forms, and to know a lexeme is to know every
  form it can take; but it also teaches rules, and a learner knows a rule when "they know how to implement that rule
  by themselves in all the circumstances where the rule can be manifested, usually in multiple instances of how it
  can be manifested, because if they just learn how to do it for one word, then it's more of a memorization of that
  specific word form." The same may apply to orthography rules once the script courses are fleshed out.
- The owner's rulings on the explainer's questions (docs/explainers/adr-0172-questions.html), 2026-12-09: first,
  "if a rule isn't exercised by a lesson already, we should just adjust the course to make sure it does" (§1, the
  course covers its rules).

## Context

**What is taught today.** Memory is kept per part and skill (ADR 0146), and since ADR 0159 the parts are lexemes:
stems, clitics, affixes and zeros, each credited by contrast. A `rule:` part (a construction: apc `rule:used-to`, 23
across apc, bar, fa, grc, hbo, lzh, tok, yue) is introduced and practised but has no skill asked of it (words.ts:
"a rule, which no skill is asked of yet"). The fold logs what each card displayed (`seen`, ADR 0146). The card that
asks a form no sentence writes and the memory per branch (rules-design §6, stage 5) are not built.

**So nothing tells rote from rule.** *hablaba* typed right credits *hablar*, the imperfect's zero and 1sg's -aba.
That is the same credit whether the learner has typed *hablaba* ten times or never seen it, and whether they know
-aba on *hablar* alone or on every -ar verb. The owner's test, and ADR 0146's ("each branch on at least two
lexemes the learner can't have memorised it on"), needs three things the app does not have: rules as units, the
pairs a learner has met, and evidence counted per new host.

**What a "rule" is has moved.** ADR 0146 was written when rules were realisation rules with named branches. Since
ADR 0158 and the conversions of 2026-11-28 to 12-01, the generalizations sit in several kinds of data, only some
named:

| Kind | Where it is stated | Named? | Example |
|---|---|---|---|
| Allomorph by the base's class or stored features | a bound lexeme's `allomorphs` (`after.class`, `base.ends`, `own`) | no | es 1sg -aba after an -ar verb's imperfect; sk gen.sg by declension (`class: ten`, 23 allomorphs across the case lexemes) |
| Allomorph by sound | `allomorphs` (`after.endsIn`) | no | uz dat -ka after k, -qa after q |
| Phonology | language.yaml `phonology` | `id`, `branch` | uz vowel drop (*singlim*); apc helping vowel; hbo's 30 rewrite ids |
| Stems and principal parts | `stems`, `selects`, listed stems | partly | apc's short perfect stem; es *tuv-* (a lexeme's part, never a rule's) |
| Defaults | language.yaml `defaults` | no | es -a feminine; hbo -â, -t feminine |
| Morphotactics | a lexeme's `on`, `outside`, `requires` | no | uz stem + plural + possessive + case; chg -mu after the copula's 1st person, before its 2nd |
| Phrase rules | language.yaml `phrase` (`agrees`, `as`, `marks`, `drop`) | no | chg's verb marks its subject's person; arb's construct |
| Constructions | language.yaml `rules`, a sentence's `uses` | `rule:` id | apc `rule:used-to` |
| Orthography | a profile's `spell` rules; its sound statement's `correspondences` | no (spell); correspondence ids | chg's archiphonemes spelled by harmony; uz-Cyrl э for e at a word's start or after a vowel, else е |
| Patterns | composite lexemes' heads (ADR 0170) | lexeme id | arb Form VIII on a new root |

**A rule's data is not always stated once.** uz states four alternations after a vowel as allomorph pairs on
eleven lexemes: i dropped on seven ("-(i)m my": poss-1sg, poss-1pl, poss-2sg, poss-2, imp, vn, cvb-b), a as y on two
(pres, cvb-a), a dropped on one (opt-1pl), s added on one (poss-3). A learner learns the i-drop once. A memory per
allomorph would make them prove it seven times, and would give no credit on an eighth suffix for knowing it on the
first seven. chg states its harmony once, as archiphonemes its `spell` resolves; uz does not.

**Some atoms have little or no supply.** uz's dative was written -ga on 20 words, -ka on 2, -qa on none, and the
lexicon had 4 nouns ending in k and none in q: -qa could be neither taught nor tested in this course (§1a fixed it
with one word, *qishloq*). es has more
room: 85 -ar verbs are inflected somewhere; the present 1sg is written on 32, the imperfect 2sg on 3.

**Knowing a lexeme and knowing a rule meet.** ADR 0146 already splits "every form of *tener*" into the parts no rule
gives (itself, its e→ie class, the -go class, the short future, *tuv-*) and the rules that make the rest. The
owner's two halves are that split: a lexeme's own parts are memorized; its regular forms are the rules'. Neither is
"known" alone.

## Decision (proposed)

### 1. A rule is whatever the data derives; a lexeme is whatever it lists

- **The line is ADR 0146's.** What a language's data derives (an allomorph chosen by class or sound, a rewrite, a
  default, an order, an agreement, a construction, a spelling) is a rule's. What it lists (a stem, a listed form, a
  class membership no default gives, a combo of 0167's fourth move) is a lexeme's part. A pinned form is neither.
- **A rule's unit of memory is an atom:** one way the rule comes out (ADR 0146's branch). A rewrite's branch; one
  allomorph of a bound lexeme (its condition picks it); one default's statement; one construction. Each atom has
  competitors: what would have come out in its place (the other allomorphs of the lexeme, the rewrite not applying,
  the other branch). As in ADR 0159, an atom is credited only where the prompt decides it against them.
- **A rule is its atoms, grouped, never stored as a second account.** A rule's knowledge is a view over its atoms:
  by rewrite id (uz vowel drop), by bound lexeme (the dative's three shapes), by class across lexemes (sk's
  `pronominal-hard` declension: every case lexeme's allomorph for that class, as a textbook's table shows it). The
  groupings are derived from the data, never listed.
- **One generalization, one statement.** Where the same alternation is stated on several lexemes (uz's i-drop
  on seven), it is restated once, as phonology (ADR 0167's first move), so its atoms are one rule's. A lint
  (`rule.repeated-alternation`, info) lists allomorph pairs that differ alike across three or more bound lexemes.
  Until a statement is merged, each lexeme's atoms stand apart, and a learner proves them apart: the data's honesty
  is the learner's cost, which keeps the pressure where it belongs.
- **Atoms are named by derivation, with a stored name only as an override** (store little, derive much). An
  allomorph's key is its lexeme and a canonical string of its condition (`lexeme:dat|endsIn=k`); a rewrite's is
  `rule:<id>|<branch>`, as now. A `branch` stored on an allomorph overrides the derived key where it is unreadable
  or must outlive an edit; a rename is an alias (aliases.yaml), as a lexeme's is.

### 1a. The course covers its rules (ruled, 2026-12-09)

- **Every atom of a lexeme the course teaches is exercised by its lessons.** Where none is, the course is adjusted
  (a sentence, a word, a unit) until one is: never the rule bent to match the course, and never an atom left
  untaught for a card to supply. A rule a course cannot show is not taught by it.
- **The compiler says where:** `rule.unexercised` lists every atom of a taught bound lexeme or rewrite that no
  lesson's sentence writes, with the lexeme and the condition it needs (a host ending in q). It starts as a warning,
  so the courses can be brought up to it, and becomes an error once they are.
- **uz first** (main bf90728b): no lesson wrote dat -qa, term -qacha or acc -i, and the lexicon had no noun ending
  in q. Counted per track, since each is a learner's whole path: the main track wrote none of the three, nor term
  -kacha; the closed-first track none of the three. Fixed on 2026-12-09: *qishloq* "village" (u06's town lesson,
  cv04's), *Men qishloqqa boraman*, *Avtobus qishloqqacha boradi*, *Men tushlikkacha ishlayman* (main), *U meni
  koʻrdi* (both tracks), *Siz meni tushundingizmi?* (main), *Men seni tushundim* (closed-first), in both scripts.
  Every atom of a lexeme either track teaches is now written on at least one word. On one word only, still:
  main acc -i, dat -ka and -qa, gen -ing, imp -ng, poss-1pl -imiz and -miz, term's three; closed-first dat -qa, term's
  three, cvb-a -y, cvb-b -b, opt-1pl -ylik, poss-1pl -miz, poss-2sg -ing, vn -sh. The new sentences have no clips
  yet (Navoiy; their listening cards wait for them).
- Still open: how many words a lesson must write an atom on (one, or the two or three the meet card aligns).

### 2. Knowing a rule is producing it on a host one has never seen it on

An atom is **shown** (ADR 0100's sense) by an answer in which:

1. **the learner supplied it** (typed, or built from pieces; a choice only where its options differ at that atom,
   ADR 0132);
2. **the prompt decided it** (the host is given or known, and the environment that picks the atom is in view: its
   class known, its sound written);
3. **the pair is new:** the learner had never seen that host with that atom (the fold's `seen`, and any sentence
   they have met that writes it, so an old log never makes a pair look new). This is the line between rule and rote.

An atom is **established** when shown on two distinct hosts (ADR 0146's number; REVIEW), each on a later local date
than the last (ADR 0100's rule), and **known** while its recall stays above the target.

- **A rule is known when every atom the course teaches is** ("all the circumstances where the rule can be
  manifested"): progress reads "uz dative: 2 of 3" (-ga, -ka; -qa not yet), "-ar present: 4 of 6".
- **A seen pair maintains, never establishes.** Once an atom is established, a right answer on a seen pair counts as
  a review of it (the rule still made the form, or the memory of the word did: either keeps it in use); before
  that, it counts for the lexemes alone. (REVIEW: the alternative, that a seen pair never counts, starves rules
  whose supply of new hosts is small.)
- **A miss counts against the atom put in its competitor's place** (*parkga* for *parkka*: dat|endsIn=k missed),
  and against nothing else (ADR 0159).
- **Over-applying a rule is evidence for it** (ADR 0148's `regularised`): *tenió* for *tuvo* shows the -er
  preterite and misses *tener*'s strong-preterite class. The label is defined and not produced; this ADR is where
  it starts to matter.

### 3. Knowing a lexeme fully is derived

"Knows every form of *X*" is *X*'s own parts known (ADR 0146) and every atom its paradigm uses, within the cells
the course teaches, known. Never stored. The word list shows both halves: *tener*: its own parts, 3 of 5; its forms
need the -er present (known), the strong preterite (learning), the short future (not met).

### 4. Cards: meet, tell apart, build, use

In ADR 0146's teaching order (words first, then the shape, then building), each kind of rule gets the same four
steps, made from the atoms' data, never from a list in code:

1. **Meet.** Two or three words the learner has met that show one atom, aligned, beside one that shows its
   competitor (*parkka*, *qishloqqa* beside *kitobga*); a pattern's shape per ADR 0150. Shown, credits nothing.
2. **Tell apart.** A host and options differing only at the atom (ADR 0132; the form question of ADR 0159 step 4 is
   this card for a merged lexeme). Recognition; credits the atom against the options shown.
3. **Build on a new host.** Rules-design §6's card, generalized: a base the learner recognizes, what to merge onto
   it (its label or its lexemes' glosses), typed; offered only on a pair the learner has never seen, whose atoms are
   `given` (never pinned or listed), where another host the course writes shows the atom. This is the evidence.
4. **Use in a sentence.** A composed sentence (ADR 0171) is a rule in a new context: the composer is given a goal,
   a swap that puts a due atom on a new host (a subject that changes the verb's person ending; a noun ending in k
   before the dative). Phrase rules (agreement, government, head-marking) are asked only here.

Wug cards stay last and light (ADR 0146).

**A rule is asked only where an orthography or the sound shows it.** An atom is askable in an orthography only if
putting a competitor in its place changes that orthography's spelling (0159's "heard by contrast", applied to
rules; core realises and spells the counterfactual at compile time). apc's helping vowel at a word's end is in the
vowel-marked layer and Arabizi, never the bare Arabic; a rule no orthography shows is asked by listening or
speaking, or not at all.

### 5. Orthography rules are rules of the same kind

A `spell` rule and a fixed correspondence are rules over a lexical form, with atoms and competitors (uz-Cyrl э
against е; chg's harmony spelled; a conjunct in Devanagari). Shown the same way: a word never written by the learner
whose spelling the atom decides, written right. ADR 0149's exception stands until script tracks grow: a letter's
correspondence is taught and tested by its track and counted, not scheduled, after the gate. A script course that
goes beyond letters (spelling rules, joining, conjuncts) schedules its spell atoms by this ADR. (REVIEW: whether
that waits for the script courses, question 6.)

### 6. Scheduling

- **Memory per atom and skill** (FSRS, `produce`; `recognize` from the tell-apart card), beside the lexemes'. Its
  starting numbers are guesses (REVIEW, as the word-parts priors).
- **Due only where a card can ask it** (learner/due.ts's rule): an atom is due only where its supply has a new pair
  (recognized hosts × the cells that use it, less what was seen), or, once established, a seen one to review.
- **Zeros** stay as ADR 0159 has them: shown only beside an audible competitor, never scheduled alone.
- **The planner aims at atoms with the fewest hosts shown**, and a session takes a build card or a composed
  sentence for an atom where it can afford one (the slot rules of ADR 0152).
- **The simulated learner gets an ability per atom and a model of generalizing** (knowing an atom makes it on any
  host; not knowing it, recalls a seen form by the lexeme's memory, else writes a competitor or the default),
  before anything is tuned against the simulation (ADR 0146's open point).

### 7. What the engine, the compiler and the bundle need

- **The realisation names every atom that fired:** today `steps` name rewrites only; the chosen allomorph of each
  merged lexeme joins them (core `realiseToken`, core-cli). Conformance vectors pin them.
- **The bundle carries atoms** (a format bump): each paradigm cell's and each token's atoms, each atom's
  competitors, groups and gloss (course data, through @nabu/i18n, never a string built in code).
- **The compiler reports each course's supply:** every atom with the hosts its content writes it on and the hosts
  a build card could ask it on. An atom written on one host only can be memorized, never generalized
  (`rule.single-host`, warning); an atom no lesson writes is `rule.unexercised` (§1a).

### 8. Order of work

1. **Measure, report only:** the atoms of every course, their hosts written and askable, and the repeated
   alternations (uz's four on eleven lexemes). The owner reads it before anything else is built.
2. **Restate repeated alternations once** where the report finds them (uz's i-drop and a→y first), each course's
   bundle byte-identical or its changes read.
3. **Atoms traced** in core and shipped in the bundle.
4. **The fold:** memory per atom; established, known; seen pairs keyed by atom.
5. **Cards:** build on a new host first (stage 5, never built), then meet and tell apart, then the composer's goal.
6. **The simulation and the planner**, tuned only against it.
7. **Orthography rules**, with the script courses.

A pilot course for steps 3 to 6: uz or chg (suffixes by sound, few classes, harmony) before es and sk (classes).

## Questions for the owner

1. **The atom.** One allomorph or one rewrite branch, grouped into rules for display (proposed); or the rule
   (a rewrite id, a bound lexeme's allomorph set, a class) as the unit, atoms only as coverage.
2. **Names.** Derived from an allomorph's condition, a stored `branch` only as an override (proposed); or a
   `branch` stored on every allomorph of a lexeme that has more than one.
3. **How many new hosts establish an atom:** two (ADR 0146), or three. And, after §1a, how many words a lesson
   must write each atom on: one, or the two or three the meet card aligns.
4. **Seen pairs.** Maintain an established atom, never establish one (proposed); or never count.
5. **Morphotactics and phrase rules** (what merges onto what, in what order; agreement): atoms from the start, or
   after the inflectional ones.
6. **Orthography rules:** in this ADR's first build, or with the script courses.
7. **The pilot course:** uz, chg, or another.
8. **Restating uz's i-drop and a→y as phonology** (and whatever else the report finds) before any memory is kept.

## Consequences

- What a learner is told they know changes: a regular form typed from memory credits its lexemes; the rule waits
  for a form the learner made on a host they had not seen it on. Progress shows lexemes and rules apart, and a
  lexeme's full knowledge as the two together.
- Rules become as exact as their statements. A generalization stated seven times is seven things to learn until
  the data says it once, so the lexicons' shape becomes a learner-facing cost, and the report says where.
- Logs from before seen-logging (2026-11-22) count no pair as new; a rule's evidence starts after it.
- The bundle grows by each cell's atoms; preparation time is measured (test:perf) before format 14 lands.
- Every number here (two hosts, the priors, the planner's weights) is a guess until the simulation and real logs
  say otherwise.
