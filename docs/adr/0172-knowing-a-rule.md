# 0172. What is taught: knowing a rule, not a word's form

- Status: Accepted (the owner, 2026-12-22,
  [#552](https://github.com/iwsfutcmd/nabu/issues/552#issuecomment-7967359776): "Accept … 0172 …"). It is a first
  draft, the start of a longer project.
- Amended 2026-12-22 (below, Proposed: the owner approved both points; how they are built is for review): a letter's
  shapes are one letter, and one word's own quirk asks for no second word (#242).
- Amended 2026-12-25 (last section, Proposed: the owner approved both points; how they are built is for review): two
  words may share a quirk, and an ending that writes nothing on words never without it has no gate (#242).
- Built (§8): step 1 (`nabu atoms`), steps 2 and 3 for chg (`rule:chg-linking-vowel`; every atom on two words of
  each track) and step 4 (atoms traced in core, `Realisation.allomorphs` and `Spelled.atoms`; each sentence's
  `atoms` in the bundles of the courses with gate sentences, chg and jv, format 15); of §2, the fold's `supplied`,
  which ADR 0173 reads. Not built: a memory per atom (step 5), the cards of §4 (step 6), uz and the other courses.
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
  "if a rule isn't exercised by a lesson already, we should just adjust the course to make sure it does" (§1a, the
  course covers its rules); then the eight questions, answered the same day (Rulings, below; each section says what
  it changed).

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

## Decision (proposed; its questions answered, 2026-12-09)

### 1. A rule is whatever the data derives; a lexeme is whatever it lists

Ruled (questions 1 and 2): the atom is the unit of memory, and its name is derived, a stored one only an override.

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
  Then, under the two-word ruling (below), the one-word atoms got a second word each: *qoshiq* "spoon" for -qa
  (*Qoshiqqa qancha pul beraman?*), *qirgʻoq* "shore" for -qacha (a spoon has no "as far as"); on the main track
  *sen* (*seni*, *sening*: acc -i and gen -ing come only after men and sen) and with it the 2sg possessive, written
  on two words a shape (*isming*, *doʻsting*; *opang*, *xonang*); every other atom a word the track had taught
  (*tushlikka*, *oʻqing*, *maktabimiz*, *oshxonamiz*, *jumagacha*, *parkkacha*; *ishlay*, *ishlab*, *ishlaylik*,
  *ishlash*, *uying*, *bekatgacha*, *tushlikkacha*). 23 sentences in both scripts; every allomorph of a lexeme
  either track teaches is now written on two words or more of that track's lessons. Rewrite branches (uz's
  voicing, vowel drop) are not counted yet: that waits for step 1's report. None of the new sentences has a clip
  yet (Navoiy; their listening cards wait for them).
- **Two words a lesson, at least** (ruled, question 3): every atom is written on two hosts by the lessons of each
  track that teaches it, so the meet card can align two words the learner knows against a competitor, and
  memorizing one form is never mistaken for the rule. Where the course has too few candidates (uz had one noun
  ending in k for -kacha, none in q), words and sentences are added; never the threshold lowered for a course.
  `rule.single-host` is a warning now and an error with `rule.unexercised`. uz's one-word atoms (above) were the
  first list, fixed the same day.
- **Two words only: one teaches, one is the gate** (ruled, 2026-12-16, issue #167): where a track has only two words
  for an atom (fa's -āstan → -āh present: خواستن and کاستن, the only two), the lessons write it on one and the
  other is its gate's new host, never written by a lesson or a story. Written on both, no gate could test it.
  `nabu atoms` calls that `paired`; it is not short. With a third word the two-word rule holds again.

### 2. Knowing a rule is producing it on a host one has never seen it on

An atom is **shown** (ADR 0100's sense) by an answer in which:

1. **the learner supplied it** (typed, or built from pieces; a choice only where its options differ at that atom,
   ADR 0132);
2. **the prompt decided it** (the host is given or known, and the environment that picks the atom is in view: its
   class known, its sound written);
3. **the pair is new:** the learner had never seen that host with that atom (the fold's `seen`, and any sentence
   they have met that writes it, so an old log never makes a pair look new). This is the line between rule and rote.

An atom is **established** when shown on two distinct hosts (ADR 0146's number; ruled, question 3), each on a later
local date than the last (ADR 0100's rule), and **known** while its recall stays above the target. A build card's
supply of new hosts is the lexicon; where a course's lexicon has too few for an atom, the course gains words (§1a).

- **A rule is known when every atom the course teaches is** ("all the circumstances where the rule can be
  manifested"): progress reads "uz dative: 2 of 3" (-ga, -ka; -qa not yet), "-ar present: 4 of 6".
- **A seen pair maintains, never establishes** (ruled, question 4). Once an atom is established, a right answer on a
  seen pair counts as a review of it (the rule still made the form, or the memory of the word did: either keeps it
  in use); before that, it counts for the lexemes alone.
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

**Morphotactics and phrase rules come after the endings** (ruled, question 5): the first build's atoms are
allomorphs and rewrites. The owner, 2026-12-09: "the goal is for *all* of the course logic to work within the
lexicon/merge framework, and thus [word] order, agreement, and morphology should (eventually) be under the same
mechanisms." So their atoms, when they come, are the merge's own: an `on.outside` a word needs (order inside a
word), a phrase `on` with its `agrees`, `as` and `marks` (ADR 0158's merge across words; agreement, government,
head-marking), and word order once the merge states it. Never a second mechanism for them here: what the merge does
not state yet, this ADR does not teach yet.

Wug cards stay last and light (ADR 0146).

**A rule is asked only where an orthography or the sound shows it.** An atom is askable in an orthography only if
putting a competitor in its place changes that orthography's spelling (0159's "heard by contrast", applied to
rules; core realises and spells the counterfactual at compile time). apc's helping vowel at a word's end is in the
vowel-marked layer and Arabizi, never the bare Arabic; a rule no orthography shows is asked by listening or
speaking, or not at all.

### 5. Orthography rules are rules of the same kind

A `spell` rule and a fixed correspondence are rules over a lexical form, with atoms and competitors (uz-Cyrl э
against е; chg's harmony spelled; a conjunct in Devanagari). Shown the same way: a word never written by the learner
whose spelling the atom decides, written right.

**In the first build** (ruled, question 6), not with the script courses. The owner, 2026-12-09: "in addition to chg,
we have lzh and yue, where similarly script questions end up being an integral part of the course due to
underspecification of the script vis a vis phonology." Where a script leaves the sound open, reading it is a
skill the course asks throughout (ADRs 0131, 0138-0141: char-read, transcribe, reading-feature): chg's vowels the
Arabic leaves unwritten, lzh's three traditions over one character, yue's Jyutping and homophone characters. The
reading side's relations (a scheme's statement: what a letter or a character may say there) and the writing side's
(a `spell` rule, a fixed correspondence) are taken apart by §1's line: what a statement derives is a rule's atom,
what is pinned for one word (a character's own reading, a scribe's spelling) is the lexeme's. ADR 0149's exception
stands for an alphabet track's letters (counted, not scheduled, after the gate); everything past letters is
scheduled by this ADR.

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

The pilot is chg (ruled, question 7: the owner's current focus), then uz, before es and sk (classes). Restating
comes first (question 8).

1. **Measure, report only:** the atoms of every course (allomorphs, rewrites, spell rules, the reading schemes'
   statements), their hosts written per track and askable, and the repeated alternations (uz's four on eleven
   lexemes). The owner reads it before anything else is built. Done 2026-12-09: `nabu atoms <course>`, the report
   docs/review-2026-12-09-atoms.md (it asks two questions before step 3: whether a class-conditioned ending is an
   atom per class or the class is, and what becomes of a base's own allomorphs, apc's teens).
2. **Restate repeated alternations once** where the report finds them (uz's i-drop and a→y first; chg's, if any),
   each course's bundle byte-identical or its changes read.
   chg done 2026-12-09: `rule:chg-linking-vowel` (drop, y, stays) in place of eleven affixes' "after a vowel"
   allomorphs; its allomorph atoms went from 50 to 34 a track, and its branches have 9, 10 and 44 hosts on the main
   track, 6, 14 and 24 on the closed-first. The bundle changed in one cell, -Ăli after a vowel (oqu+ali, now
   oquyli, as the entry's example turmayli has it).
3. **The courses written up to §1a:** every atom on two words of each track's lessons, chg first.
   chg done 2026-12-09 (before its step 2): 62 sentences (25 on the main track, 37 on the closed-first) (`llm:claude@chg-atoms-v1`, draft) and two
   lexemes brought onto the closed-first track (göšt, mulk); every allomorph, rule and spell atom is on two lesson
   words of each track but those that wait on the owner (the report's "chg after step 3"). Then 7 more on the
   closed-first, with oǧul and köŋül brought onto it: the fleeting vowel had no word there.
4. **Atoms traced** in core and shipped in the bundle, orthography's and reading's with them.
5. **The fold:** memory per atom; established, known; seen pairs keyed by atom.
6. **Cards:** build on a new host first (stage 5, never built), then meet and tell apart, then the composer's goal.
7. **The simulation and the planner**, tuned only against it.
8. **Morphotactics and phrase rules**, as the merge states them (§4).

## Rulings (the owner, 2026-12-09)

1. **The atom:** yes, one allomorph or one rewrite branch, grouped into rules for display (§1).
2. **Names:** derived from the condition; a stored `branch` only as an override (§1).
3. **Two** new hosts establish an atom; lessons write each atom on two words, and where the course has too few
   candidates, more are added (§1a, §2).
4. **Seen pairs** maintain an established atom, never establish one (§2).
5. **Morphotactics and phrase rules** after the endings; and all of the course's logic (word order, agreement,
   morphology) is eventually to work under the lexicon and merge framework's own mechanisms (§4).
6. **Orthography rules now**, in the first build: chg, lzh and yue already turn on reading a script that leaves the
   sound open (§5).
7. **The pilot is chg** (§8).
8. **Restate first** (§8, step 2).

## Ruling of 2026-12-15 (the owner, issue #34, question 1; the report's question (a))

- **A class-chosen ending is one atom per ending as it sounds** (docs/explainers/issue-34-decisions.html, option C):
  the allomorphs of one lexeme with the same form are one atom, the union of their conditions its range, derived and
  never stored. Slovak's instrumental -ou is one atom, not eleven; *jar* (the course's one *kosť* noun) is no longer
  an atom's only possible host. A pattern (*žena*, *ulica*; -ar, -er) is a name shown to the learner, never a unit of
  memory. Sound-chosen courses (chg, uz, jv) are unchanged.
- Within it (the owner, 2026-12-15: the explainer's leans, as proposed): merged only within one gender (sk genitive
  -a on *brata* and *mesta* stay two); lesson coverage for a class-chosen atom is two member words of a pattern with
  every cell on one word (amending ruling 3 for these atoms); every course switched at once; apc's teens restated as
  one alternation (question (b), otherwise answered by ADR 0173 §5).
- Built (2026-12-15, issue #102), every course at once: core `allomorphAtom` names the allomorphs of one lexeme with
  one form (and one circumfix prefix) and one stated Gender (of `own` or `feats`, on either side; none stated is a
  gender of its own) as one atom, `lexeme:ins.sg|form=ou;Gender=Fem`; an allomorph whose form no other shares keeps
  its name by its conditions (`lexeme:dat|after.endsIn=k`), and a gap (`none`) stands alone. `atomInventory` gives
  each atom's `ranges` (its allomorphs' conditions: the union is its range) and, for an atom chosen by class (an
  allomorph of it names `class`, `own`, `pos` or the base's own form), its `patterns` (`allomorphPattern`: the
  conditions with the cell's `feats` left out, so a class reads alike in every cell); `realise-token` reports the
  pattern each such atom was taken in (`patterns`). `nabu atoms` counts such an atom covered in lessons where a word
  writes it and the track's lessons write its pattern (in any cell) on two words; `nabu gates` and the compiler's
  gate analysis read the new names unchanged (a gate still tests every distinct ending on a new host). Sound-chosen
  courses change only where one lexeme states one ending twice: chg's -lar after -ŋ and -ŋiz, its -Ŭm's two
  conditions; jv's voice prefixes and -nen before -i, -aké, -aken and elsewhere. No event is rewritten: a gate
  record under a name that is gone no longer counts (gates shipped days before). apc's teens are not restated (see
  #102: the rewrite statement cannot read the next word, and a shared -ta3sh(ar) lexeme is a call on the teens'
  segmentation for the owner); grouping already makes each teen's two allomorphs one atom.
- The teens (the owner, 2026-12-15, issue #123; replacing the lean "restated as one alternation" above): apc's
  -3sh(ar) is a lexeme of its own (`lexeme:ta3sh`, bound after a numeral: -3sh, -3shar before a noun or a numeral), and
  each teen a composite of its unit and it (ADR 0170: tleta3sh is `[tlete, ta3sh]`, its form, part of speech and
  NumType from its parts; the unit stands in a stem stored for what follows it, tleta- before -3sh). A teen's token
  lists -3sh (`{lexeme: tleta3sh, base: true}, {lexeme: ta3sh}`), so -3shar is one atom, `lexeme:ta3sh|form=عْشَر`,
  written on the nine teens of each track. Built 2026-12-17: core composes a base before its affix head in the form it
  stores for what follows (`forms` with `before`, packages/katantra/vectors/compose.json `compose/stem-before-affix`), and a token
  that lists all of a composite's parts but one realises that part merged with them (`realiseToken`,
  packages/katantra/vectors/realise.json `realise/token/composite-part-listed*`). The teens' forms, readings and clips are
  unchanged. Where the -ta- goes (stem or ending: 7da3sh and tna3sh have none) is REVIEW.

## Amendment of 2026-12-22 (Proposed; issue #242)

The owner's two answers to the questions on #242, as relayed by the session that asked them (no comment of the owner's
own says so yet): yes, state in the data that a final letter is a shape of its ordinary one, for all five (ך ם ן ף ץ of
כ מ נ פ צ); and yes, state that the reading of יהוה is that word's own quirk. The mechanism below is the proposal.

- **A letter in two shapes is one letter.** A profile's `shapes` gives each letter that is another shape of one its
  ordinary letter (`{ך: כ, …}`). A reading atom is named by the ordinary letter, so ך said k and כ said k are one atom,
  `reading:tiberian|כ=k`, and a word that shows either is its host. Nothing said it before: a profile's `spell` maps ך
  to כ and back, but says there where each is written, and a `map` may as well trade two letters.
- **Only the reading side.** `spell`'s atoms keep the shape they take (`…:ך`): each names a rule's place, and where a
  final form is written is what those atoms are. No two of them differ by shape alone.
- **One word's own quirk.** A lexeme's `quirks` lists the atoms that are its own though a rule or a scheme states them:
  יהוה's `rule:hbo-qere|adonay` and its two readings; and נתן's `rule:hbo-assimilation|nun` (its nun goes into the ת of
  its endings, נָתַתִּי), which the owner ruled an irregular verb's on 2026-12-23. It extends what already holds of a rule whose every host is
  closed-class or one lexeme (ADR 0173 §5) to a reading and to a word the owner names. `nabu atoms` calls such an atom
  `quirk`, which is not short, and no gate asks it of a second word. It holds only while no other word takes the atom:
  else the atom counts as any other, and the report notes it. A word gets one by the owner's call, never to make a
  count drop.
- **Nothing a learner has changes.** Neither key is in a bundle, and hbo's bundle came out the same byte for byte. The
  ids that are gone (`reading:tiberian|ך=k`, `=kk`, `=ḵ`) were never a gate's target, so no stored event names one and
  none needs an alias. An orthography whose reading atoms are gated would need one before it states `shapes`.
- **A pattern and an exception under one branch are two atoms.** For a day (#613) נתן's nun shared its branch with what
  every verb does, a last letter written once with the same letter of its ending (מַתִּי, כָּרַתָּ, נָתַנּוּ), so מַתִּי would have
  stood for נָתַתִּי. That is now `rule:hbo-ending-once|once`; the branch `nun` is נתן's alone, as it was before #613. No
  gate asked the shared branch and no memory per branch is kept yet (§8, step 5), so no stored event names either.
- **Greek's ς** is a shape of σ too, but states nothing yet: Attic's scheme has no relation (`of`), so no atom would
  read it.
- Built the same day for hbo: atoms short 4 → 0 (main) and 1 → 0 (closed-first). No other course states either key.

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

## Amendment of 2026-12-25 (Proposed; issue #242)

The owner's answers to two questions about Hebrew, as relayed by the session that asked them (no comment of the owner's
own says so yet). The mechanism is the proposal.

- **A quirk may be shared.** Two entries may state the same atom: `rule:hbo-short-tsere|suffix`, the vowel that בֵּן and
  שֵׁם lose before a suffix (בְּנִי, שְׁמִי), which no other noun of the course has. An atom is a quirk where every word that
  takes it states it; one word more, and it is a rule as any other, and the report notes it. Like one word's quirk it
  is set aside with its words until the composer gates open-class lexemes (ADR 0173 §5).
- **An ending that writes nothing, on words that never stand without it, has no gate.** מַיִם, שָׁמַיִם, פָּנִים and רַחֲמִים have
  no singular: nothing in them shows the plural that is merged, and there is nothing to choose, so no sentence could
  ask it. Core names the allomorphs that write nothing (`atomInventory`'s `silent`); a word that never stands without
  one is one whose every complete form has it, by its own cells (`cells`, a defective paradigm). The ending is asked of
  the words left: of none, it is no target; of one, it is that word's own (אֱלֹהִים, God or gods); of two or more, it is
  gated as before. Of the 15 courses' endings only this one changes.

What is left of §8 is [#600](https://github.com/iwsfutcmd/nabu/issues/600).
