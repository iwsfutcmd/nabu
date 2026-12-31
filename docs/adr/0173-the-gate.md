# 0173. The gate: learned only by producing a sentence never seen

- Status: Accepted (the owner, 2026-12-15, issue #34: with the build's readings 2-8 of docs/explainers/issue-34-decisions.html
  as built, a claim button on gate feedback, and a pass credited only where the answer writes what is tested: Rulings
  of 2026-12-15, below)
- Built (§9, steps 1 to 4, 2026-12-10 to 2026-12-13): `nabu gates`; gate sentences compiled and analysed (bundle
  formats 14 and 15, `gate.missing`, `gate.circular`); core's standings and gate cards; the gate card and its
  feedback in the web app, which plans with gates. Pools: chg's and jv's first, since every
  course's. The simulation does not
  yet reach every target learned (Open). Gate records under chg's and jv's target names from before ADR 0172's atoms
  by sound (#102) are not upgraded (issue #124): no learner's log held a gate then, so no upgrade step is kept.
- Date: 2026-12-10
- Amended by: [0181](0181-gate-cycles-in-course-order.md) (§6: a cycle is read in course order, a target stuck at
  a node standing at ready in the gates on or before it),
  [0185](0185-placement-from-gate-pools.md) (Placement probes from gate pools; a gate passed in placement is a gate pass)
- Builds on [0172](0172-knowing-a-rule.md) (atoms; shown on a new pair; established on two hosts; a lexeme's full
  knowledge derived), [0100](0100-known-words.md) (known: a first try right on a later local date),
  [0105](0105-learning-pace.md) (the pace bands), [0171](0171-composed-sentences.md) (composed sentences), 0085
  (accept sets take every form whose translation would be the prompt). Amends 0172 §2-§4: what 0172 calls known
  becomes "ready", and "learned" is only the gate's.
- The owner, 2026-12-10: the standard cards stay as they are, presenting a lexeme or rule in various ways, "but the
  lexeme itself or the rule itself is not fully learned until the user is given an entirely novel card or an
  entirely novel scenario of it, and they have to produce it completely with no hints other than what the sentence
  is supposed to mean", perhaps with a hint such as "kitab patterns with kalb for case". "If they get it wrong, it
  doesn't actually show them the right answer. The idea is this is sort of a gateway test." "They should know all
  of the parts, they should have seen all of the parts of it, and ideally have actually counted as knowing all of
  the atoms in there with the exception of the one that's being tested for." Understanding is tested separately,
  on another sentence never seen.

## Decision (proposed; the owner's rulings of 2026-12-10 in it)

### 1. Three standings

The gate is how one finishes learning an atom, a lexeme's or a rule's alike (the owner, 2026-12-10: "Each atom needs
a gate, yes. The gate is now defined as how one finishes learning an atom, for lexemes or for rules.").

Every atom (0172 §1: an allomorph, a rewrite branch, a spelling or reading rule's branch) and every lexeme atom (§5)
stands in one of three, each a projection of the log, never stored:

1. **Practising**: the ordinary cards (meet, tell apart, choose, build, type, listen, read), as now. They build
   memory (FSRS) and never complete anything.
2. **Ready**: 0172's "established" for a rule's atom (shown on two hosts, each on a later local date), 0100's
   "known" for a lexeme atom. Only now may the gate be offered.
3. **Learned**: the gate passed `GATE.passes` times (§2), each on a different sentence never seen, each on a later
   local date than the last (0100's rule). Nothing else gives it. The owner, 2026-12-10: start with one ("I want to
   start this with only one gate needed for learning"), but "we'll probably want that to be a higher number, so
   let's make that variable". `GATE.passes` is one setting in core (beside `PACE`), 1 to begin with, raised only
   against the simulation and real logs (REVIEW); every count of passes reads it, never a literal.

A rule is learned when every atom of it the course teaches is; a lexeme when every one of its forms the course
teaches is (§5). Memory and scheduling go on as before under all three: learned is a milestone, not the end of review.

### 2. The gate card

- **A sentence the learner has never seen** in the target language (the fold's `seen`, every sentence the log has
  displayed). The tested atom stands on a host the learner has never seen it on (0172 §2's new pair), or, for a
  lexeme atom, in a sentence never seen.
- **It does not say what it tests** (the owner, 2026-12-10: "maybe we don't need to tell the learner what they're
  being tested on"). A name would give the answer away: "the dative after k (-qa)" is the condition and the form.
- **Production**: the meaning (the sentence's English, its first accept-set line), and at most one hint: an
  analogy, a word the learner has learned that the atom treats alike, worded "*qishloq* works like *park*" (the
  owner, 2026-12-10; first "kitab patterns with kalb"), never shown in the tested form. Both words are quoted text
  of the course's orthography (ADR 0161: a token's `quote`, set apart in its face and direction), so a word spelled
  like an English one (uz *park*) is never read as English. **Shown only on the retry after a miss of the tested
  rule** (the owner, 2026-12-10: "retry only"): it names the tested word, so before the first try it would say more
  than the card does; after "The dative was wrong" it says nothing new. The learner types the whole sentence; the
  grader is the ordinary one, literal against the accept set (ADR 0085's every order and variant).
- **Understanding**: a separate gate card, another sentence never seen, shown in the target language, the learner
  types its meaning, graded against its translations. Every atom, a lexeme's or a rule's, needs both: it is learned
  when both its gates are passed (`GATE.passes` times each).
- **One pass counts for every target the sentence tests that is open** (the owner's answer C to #34's question 4;
  built 2026-12-15, issue #101): the card is planned for one target, and the plan lists the sentence's other tests
  whose targets are open in the same direction as that one is (ready, not learned or passed there, not waiting, the
  sentence new for each, its other parts as its own test needs: §6, read per test). A pass counts for each the answer
  writes on its own words (the card's `gate.also`, each with its `tested` words; the event's `exercise.gate.also`, the
  outcome's `gate.alsoUnwritten`); a miss is placed on each by the alignment (`gate.alsoMissed`: each missed waits as
  after a miss of it; one the alignment cannot place, or an understanding miss, misses them all). A claim or the
  judge's accept credits none the answer left out or missed. Nothing says which targets a card counted for.
- **It stands out** (the owner, 2026-12-10: "maybe a different color or something"): a gate card has its own
  colour (new tokens in both themes, their text pairings AA in tokens.test.ts; Themes notes) and, since colour
  alone tells no one who cannot see it, its own heading and an accessible name ("Test", a message in the catalogs).
  In the visual matrix (LTR, RTL, vertical) and the dark pass like every card.
- **Nothing reveals the answer, under any circumstance** (the owner): no right answer in feedback, no clip once
  answered (0064's `useSayWhenAnswered` is off), no tap-for-gloss, no word bank or options, no ruby on the tested
  word, no correction form that shows the sentence, and the sentence never enters the mistakes to practise
  (`practicableMistakes`) or the session-end summary. The card is not asked again in its session.
- **A claim still works** ("My answer should be accepted", the judge where AI is on): a learner must never be held
  back by a gap in an accept set. An accepted claim revises the outcome to passed (0113). `nabu reports promote`
  adds it as for any sentence.

### 3. After the answer

- **Passed**: it says what was learned, by the atom's name (§3a; the owner: "you've learned dative after k-"; and
  where that completes one,
  "You now know every form of qishloq", "You know the dative": the rule or lexeme it finishes). No sentence shown
  beyond what the learner typed.
- **Missed**: it says which of two things went wrong, never what is right (the owner: "you got the thing being
  tested for wrong, and/or you got something else wrong"):
  - *the tested atom*: the grade's alignment puts a competitor (or nothing) where the atom stands (0172 §2: the miss
    counts against the atom put in its place). It says so by the rule's name, never the atom's ("The dative was
    wrong": the owner, "if they get it wrong we can give the rule"). The atom returns to practising its memory as any miss does, and the
    gate waits a delay set by the learner's pace band (§4).
  - *something else*: any other part the alignment pins (a lexeme, another atom, a spelling, the order). Each such
    part is bumped: its memory takes the miss, it is due at once, and the planner puts a card for it first in the
    next session that can afford one. Its learned (or ready) standing is suspended until ordinary cards re-confirm
    it: `GATE.reconfirm` first tries right since the miss, on any day (the owner, 2026-12-10: "Reconfirming doesn't
    need a later day, just some number of cards"), on cards where the learner produces it (typed or built: 0172 §2's
    "supplied"; a choice card practises it and counts for nothing here, since a guess passes one); a miss on it in
    between starts the count again. `GATE.reconfirm` is a setting beside `GATE.passes`, 1 to begin with (the owner,
    the same day). The gate comes back once
    every suspended part is re-confirmed.
  - *both*: both of the above.
  - A miss the alignment cannot place (a sentence too far from any accepted answer to align) counts as both (the
    owner, 2026-12-10): the tested atom's, and something else's, with every other part of the sentence bumped and
    suspended, since nothing says which one went wrong. The gate waits for both: the delay and every re-confirmation.
- "Something else" does not name the part (the owner, 2026-12-10: naming it "might be difficult from an
  engineering perspective and may not give the learner much"). The bump practises it all the same.

### 3a. Names

Shown only after an answer, and only as above: the rule's name after a miss, the atom's after a pass. Internal ids
(`rule:chg-linking-vowel`, `lexeme:dat|after.endsIn=k`) are never shown, whatever they say (the owner).

- **A rule's name** says what it is for, never what it does: an ending's is its label in language.yaml ("the
  dative"); a word's own atoms are the word's ("the forms of su"); a sound or spelling rule gets a name stored with
  it (drafted, REVIEW), saying where it acts ("joining endings to words", "writing endings in Arabic script"), never
  a form, a letter or what happens ("drops", "fleeting"). A lint refuses target-script text in one.
- **An atom's name** is the rule's with its condition, derived (0172 ruling 2) and worded in the support language
  through the catalogs: "the dative after k", "joining endings: after a vowel", "the forms of män: before n". A
  stored branch name is only an override.

### 4. When a gate comes back

- A missed sentence is not used up: the learner never saw its target text (the owner, 2026-12-10). It may come
  again; another sentence is preferred where the pool has one, so a retry is not a guess against a remembered
  wrong answer.
- After a miss of the tested atom: a delay in local days from the pace band (`PACE.gateRetry`: consolidate 3, steady
  2, accelerate 1; REVIEW, tuned only against the simulation, as `PACE` is), and the atom ready again (a miss in
  practice in between keeps it waiting).
- A sentence is used up for production once the learner has seen it in the target language: an understanding gate
  shows it, and a passed production gate shows the learner's own text.

### 5. A lexeme's atoms are taught as rules are

The owner: "The atoms of a lexeme should be taught in the same way as rules. A lexeme is learned once all of its
forms are learned." A lexeme's atoms are what it lists (0172 §1): its own form, a stored or pinned form, its own
allomorphs (män's meṉ-, maṉ-; su's fleeting y; apc's teens). Each is practised, made ready and gated as a rule's
atom is, but needs no second host: knowing it is memory of the lexeme, not generalization, so ready is 0100's known
and the gate's novelty is the sentence. This answers 0172's open question (b): a base's own alternation is the
lexeme's atom, gated with it. So is a rule whose every host in the course is one lexeme, or closed-class lexemes
only (chg's fleeting n, which only ul, bu, män and sän have; su's fleeting y): no learner carries it to a word never
seen with it, so it is gated as those lexemes' own (anywhere, in a sentence never seen), and set aside where its one
host is open-class, with the open-class lexemes. (Amended 2026-12-22, Accepted by the owner 2026-12-31, [#552](https://github.com/iwsfutcmd/nabu/issues/552#issuecomment-8245152141): so is an atom that a word's entry states
as its own, `quirks`, a reading's too: ADR 0172's amendment. Amended 2026-12-25, accepted 2026-12-30: or that each of its words'
entries states; and an ending that writes nothing, on words that never stand without it, has no gate.)

A bound lexeme (an affix, or a word of its own that merges onto another: chg's copula) is used productively, so its
gate is a rule's: on a **new host**, a word it merges onto that the learner has never seen with it (the owner,
2026-12-10). A free lexeme's gate needs only a sentence never seen.

A form is learned when every atom that makes it is (the lexeme's own and the rules'); a lexeme when every form the
course teaches is (0172 §3, its derivation unchanged).

### 6. The other parts of a gate sentence

The owner, 2026-12-10: ideally learned, optionally ready "if we've gone circular".

- Every part of the sentence but the tested atom must be learned, and not suspended (§3). A pass that counts for
  several targets (§2) holds each to this on its own: each of the others is learned or, in a cycle, ready as that
  target's own test lets it stand.
- **Circular** is when waiting can never meet that: each gate sentence for an atom contains a part whose every gate
  sentence contains the atom (or a longer cycle). Whether a cycle exists depends on the course's gate sentences
  alone, never on the learner, so the compiler works it out per course: each gate sentence ships with the parts
  that may stand at ready (`gate.ready`), and every cycle is reported (`gate.circular`, info) so the course can add
  a sentence that breaks it (0172's ruling: the course gains sentences, never the rule bends). At the start nothing
  is learned: the first gates are those the analysis opens first.
- **Not yet** (a part simply not learned yet) is waited for.
- **Not gated yet**: a part the course has no gate for yet (an open-class lexeme until the composer writes its gates,
  §7) stands at ready; once its gate exists it is held to learned like every other part (the owner, 2026-12-10:
  "yep, precisely").

### 7. Where gate sentences come from

The owner: "Sentences can come from the reserve pool or the composer. The composer makes things easier, but as long
as the reserve pool is big enough we should be OK."

- **The reserve pool**: sentences a unit marks `gate: true`, compiled as any sentence (every orthography, accept
  sets, provenance), never shown by a lesson, a story, review, a word bank, a distractor or the Data page's lessons
  view: only by a gate. Big enough means each atom and lexeme atom the course teaches has, on each track, a gate
  sentence in each direction its facets allow, whose other parts the track teaches by then; a second where it can,
  for retries (`gate.missing`, a warning, then an error once a course is converted). A pool sentence pins its tested
  atoms nowhere: the compiler finds every atom it can test from its tokens.
  Built (2026-12-10, bundle format 14): a sentence marked `gate: true` compiles with its unit's sentences (every lint
  they pass) and ships in the unit's `gates`, never in its `sentences` or a node's, so no reader of lessons sees one;
  story options never come from one; it counts as no lesson's use of a part (`curriculum.unused`), and is held after
  its node's lessons to what they have used (`gate.new-part`, an error: a gate teaches nothing); none may say what a
  lesson sentence, a story line, a composed sentence or an earlier gate says, the same lexemes in the same order in
  some orthography, punctuation and capitals aside, across every track (`gate.seen`, an error); a release keeps a
  reviewed one on a node that ships.
- **Written by hand first** (the owner, 2026-12-10: "let's write by hand first"), the composer after. The first
  pools gate rule atoms (morphology, spelling and reading), bound lexemes and the closed-class lexemes (language.yaml's
  `closed`, ADR 0162); the open-class lexemes wait for the composer (the owner, 2026-12-10: "let's re-add spelling and
  reading, but we'll set lexemes aside until we get the composer", then the closed class back in).
- **A spelling or reading atom's new site** (REVIEW): a form of a word the track teaches that it never writes, in
  which the atom falls on more places than any written form of the word had it (a new ending). A stem's own letters
  are its lexeme's: an atom found only in stems is gated with the lexemes.
- **Not every lexeme need be gated** (the owner, 2026-12-10: "it's ok if certain lexemes aren't gated, if it doesn't
  make any sense for it to be so. But it should be kept to a minimum."): a lexeme left out is listed, with why, where
  the course says so, and the list is reviewed as the cycles are.
- **The composer** (0171) adds sentences once a composed sentence carries its meaning in the support language; until
  then it serves no gate (its Leipzig glosses would give the answer away).
- Release builds keep the pool as they keep lessons (reviewed only).

### 8. What it needs

- **Compiler**: the pool; per gate sentence the atoms it can test, on which hosts, and its `gate.ready` parts;
  `gate.missing`, `gate.circular`; the bundle carries them (a format raise).
- **Core**: the fold's standings (practising, ready, learned, suspended; the gate's retry date), from events as they
  are (a gate is a template; its outcome's parts and labels already say what was missed); the planner's gate slot
  (a session offers a gate where one is open and it can afford one; never in placement); the bump of §3; the
  analogy hint, chosen from the learner's learned hosts of the atom (0172 §4's meet data); a simulated learner that
  generalizes (0172 §6).
- **UI**: the gate card in both directions, its own colour tokens and heading, its feedback without the answer, the
  hint on a retry, the learned message; MF2 messages for
  each; nothing that renders the tested sentence after the answer.

### 9. Order of work

1. Measure: per course and track, the gate sentences the pool needs (atoms × directions, and the cycles), chg and
   uz first.
   Done 2026-12-10 for chg and uz: `nabu gates <course>`, docs/review-2026-12-10-gates.md (pools of 1.6 to 1.8 times
   the lessons, three quarters of them lexemes; spelling atoms inside a stem have no new host by construction; a few
   rule atoms need words). The cycles wait for a pool. Then spelling and reading measured at new sites, lexemes set
   aside: first pools of 174 and 170 sentences for chg's tracks, 58 and 74 for uz's; then the closed class and bound
   lexemes in: 416 and 454 for chg, 202 and 294 for uz.
2. chg's pool, drafted and compiled (its lints green); then the compiler's analysis. The pool's compilation is built
   (§7), and so is its analysis (2026-12-10, nabu.gates `analyse`, compiler/gates.py, for a course with gate
   sentences): each gate sentence ships what it tests (`tests`: a rule's atom or a bound lexeme on a host its track's
   texts never write with it, a spelling's or reading's atom at a new site, a closed-class lexeme or its own
   allomorph), each test the parts that may stand at ready for it (a fixed point over the pool finds the targets no
   gate can open while every other part must be learned; their gates let one another stand at ready, `gate.circular`,
   info); `gate.missing` (a warning) names each first-pool target that cannot have a gate sentence of its own per
   direction, one that asks production: a passed gate shows its sentence, so a sentence serves one gate, and the
   pool is matched to the slots (augmenting paths), never counted per target. A part no gate tests stands at ready by core's own reading of the pool.
   chg's pool, drafted 2026-12-10 (LLM, REVIEW; the builder and its specs are in the reference library,
   `nabu/notes/chg/gates`): 436 sentences on the main track and 455 on the closed-first, every target matched; a few
   words added where an atom had no new host (boǧuz, boyun, burun, orun, ʿumr for the fleeting vowel) and one lesson
   sentence (s.18.31, seniŋ).
3. Core: standings, the gate template, the bump and the retry; the simulation.
   Built 2026-12-10 (core; the app's plans have no gate until step 4: `plan`'s `gates` option, which the
   simulation turns on). The cards (`gate-produce`, `gate-understand`, @nabu/core/lesson gate.ts) carry no
   solution, no prompt after, are never retried in their session and never become mistakes to practise; the
   events say what a gate asked (`exercise.gate`) and, on a miss, what it missed (`outcome.gate`: the tested
   atom, the other parts), so the fold reads no bundle; standings and the gates open now are projections
   (@nabu/core/learner gate.ts). Where the build reads this ADR narrowly (REVIEW, for the owner):
   - *Ready* for a rule's atom or a bound lexeme is 0172's "established" read as **supplied**: the word it stands on
     (or the lexeme it is) typed or built right on a first try with no hint, or its form chosen where a card's
     options differ there only (a gap-fill or story question asking the form), on two words, the second on a later
     local date; on one word twice where the track writes it on one. 0172's "on a new pair" is not asked: no card
     aims at a pair yet, so any pair counts.
   - *Never seen*: a gate sentence is never shown outside a gate (`gate.seen`, `gate.new-part`), so the fold keeps
     only which gate sentences were shown (an understanding gate presented, a production gate passed).
   - *An understanding miss* counts as both (§3): its grade aligns English, which places no target atom.
   - *The bump*: a suspended part is due at once (its produce card first in the next session); its standing
     comes back after `GATE.reconfirm` cards supplying it.
   - *How many*: a lesson or review ends with at most `GATE.perSession` gates (2), one per target, a target's
     production before its understanding.
   - *Which sentence*: the pool is matched to every pass still needed (as `gate.missing` matches it); a gate takes
     its slot's sentence, else one no slot needs, else, last, one another slot is matched to (forbidding that last
     held gates back more than it saved: 83 targets learned in the run below against 102).

   The simulation (one chg learner, seed 41, ability 1.3, 300 days, gates on) does **not** reach every target
   learned, so this ADR's consequence is not met yet. The path is done by day 60; targets learned at days 60, 120,
   180, 240 and 300: 6, 34, 60, 73, 102 of 206 (174 ready); from day 210 on, no gate is open on most days. The
   stuck targets have run out of sentences: the pool was matched with one sentence a slot and no spare, a
   target's own production pass shows one of its two or three, and the other goes to a missed understanding gate
   (which shows it) or to another target's gate. The rest wait on another atom not yet learned or a part not
   known. What would finish it is the owner's call (Open, below).
4. UI; then uz.
   The UI built 2026-12-13: the web app and the e2e solver plan with gates. A gate card (`GateView`) shows a
   Checkpoint tag, the meaning or the sentence and the field, and on a retry the hint; no clip, no tappable words, no
   new words. Its feedback (`GateFeedback`) says passed or not and what it tested, never the answer, on a colour of
   its own (neither a mistake's nor a right answer's); a gate had no report or claim button then (added 2026-12-15:
   Rulings, below). Names (§3a) come from core `gateNames`, worded by the
   catalogs: "the dative ending", "the third person possessive ending: after a vowel", "the word من: before the
   dative", "the stems of ul, bu, män and sän: before an ending with n", "writing Arabic script", "reading in
   Transliteration (Schluessel)". Where this reads §3a narrowly (REVIEW):
   - A bound lexeme is named by its gloss label's abbreviations in words (`gloss.abbr.*`), not by "the dative"
     alone: a label is what the data has for every bound lexeme. One with none gets a `label` (chg ke: COMP).
   - A free word's atoms are "the word X" with their condition, not "the forms of X".
   - A spelling or reading atom is named as its rule (writing an orthography, reading by a scheme): their conditions
     are letter classes the data does not name yet.
   - An ending as it sounds (ADR 0172: `form=ou;Gender=Fem`) is named by the ending as the gate sentence writes it on
     a tested word (its token's `morphs`, in the orthography the gate asked in: "written -وم", "written -ou, in the
     feminine"), "with no ending" where its form is empty (jv `pass.kr`, mr `obl.sg`), and its gender by the
     language's own label for each value (`labelOf`; several joined as "masculine or neuter"). An ending no tested
     word parts out (mr's oblique) is left out, and so is a gender with a value the
     language labels nowhere on its own (sk's masculine; grc labels no gender alone): never an id (issue #124, REVIEW).
   - Stored names: language.yaml `rules[].name` and `branches` for the rewrites, `conditionNames` for condition
     values (chg's drafted). The lint refusing target-script text in a name is not built.
   - Pool reuse, the owner's open question answered by its own principle (§4, REVIEW): a sentence is used up for
     understanding only by a pass (the fold's `answered`), so a missed understanding sentence may come back for
     understanding (its meaning was never shown); never for production once shown. A word counts as shown with a
     target only by another gate sentence.

   The simulation with reuse (as above: seed 41, ability 1.3, 300 days): learned at days 60, 120, 180, 240 and 300:
   6, 39, 82, 110, 132 of 206 (185 ready), against 6, 34, 60, 73, 102 before. Still not every target. What stops the
   rest is the pool, not the planner: for nearly every stuck target and direction every candidate sentence is used up
   (passed for some target it tests, or shown), or its word was shown with the target by another sentence. A pass
   uses a sentence up for every target it tests, and the pool was matched one sentence a slot with none to spare.
   Matched two a slot (one spare), the main track's pool is 389 sentences short and the closed-first's 446 (lexemes
   171 and 226, reading 72 and 74, spelling 112 on each, rules 34 on each): about double the pool.

## Rulings of 2026-12-15 (the owner, issue #34)

- **Accepted**, with the narrow readings of step 3 and step 4 as built (ready read as supplied on two words with no new
  pair asked; an understanding miss as both; `GATE.passes` 1, `GATE.reconfirm` 1, `GATE.perSession` 2, `PACE.gateRetry`
  3/2/1; names by gloss label, spelling and reading by their rule; "Checkpoint"; a missed understanding sentence may
  return for understanding; the new-site rule for spelling and reading atoms as a working rule).
- **A claim button on gate feedback**, as §2 says (the build had none). Built 2026-12-15 (issue #100): the report
  button beside a gate's feedback offers "My answer should have been accepted" and nothing else (no correction, no
  explanation, no claim that a right answer was wrong).
- **An accepted answer is not evidence of what it leaves out** (the owner: "while the learner may be submitting an
  accepted answer, it may not be a sign they actually learned the atom"). A gate's accept set is the sentence's, with
  every variant ADR 0085 and the phrase rules allow, and some lines leave the tested word out: s.cv07.20 *biz
  šahardä·miz* tests `lexeme:biz` and takes *šahardä·miz* (pro-drop), and tests the copula `-miz` and takes *biz
  šahardä* (the copula left out beside its pronoun). So (REVIEW; built 2026-12-15, issue #100: core `gateWrites`, the
  answer's `outcome.gate.unwritten`, which a claim or the judge's accept keeps): a pass, or a claim accepted by the judge
  or a report, credits a target only where the learner's answer, aligned against the line it matched, writes the
  target on its tested words (`testedTokens`); an answer accepted that does not is neither a pass nor a miss of that
  target (nothing bumped, no delay), and the gate comes back on another sentence. The learner is told it was right,
  never that it missed something. A string check over chg's and jv's pools finds about one lexeme test in eight with
  some accept-set line lacking its word (an overcount).
- **How the pool finishes every target** (Open, below): one pass counts for every target its sentence tests that is
  ready and whose own other parts stand as its test needs, the sentence new for each; then the simulation, and spares
  written only for the targets it still shows stuck (the owner's answer C). The first part is built (2026-12-15, issue
  #101: §2): with one simulated learner, chg's main track learns 146 of 204 targets by day 300 (117 before) and jv's
  100 of 195 (81 before). The targets still stuck are listed per course and track in docs/parity/gate-spares.md, for
  the gate builder (#33) to write spares for those alone.
- **Releases keep gates reviewed only**, as §7 says (issue #34, question 5): a release has no gate until its pool is
  read.

## Consequences

- "Learned" means one thing everywhere: produced and understood, unaided, in a sentence never seen. The word list,
  progress and the course page can count it.
- Courses grow a reserve pool: a unit's worth of sentences per track at least, written so that every taught atom can
  be tested.
- A learner who never meets a gate's conditions never learns anything: the cycle analysis and the pool lint are what
  keep that from happening, and the simulation must show every atom reaching learned on every course's path.
- The gate's delay and the bump make missing a gate cheap and informative without ever handing over the answer.

## Open (REVIEW)

- A spelling or reading atom's new site (§7), as measured: whether a site past the most the word's written forms had
  is the right test, and whether stem-only atoms gated with their lexemes is enough.

- `GATE.passes` above 1, once the simulation and real logs say so.
- `GATE.reconfirm` above 1, if one production card proves too little.
- `PACE.gateRetry`'s numbers.
- Step 3's narrow readings (above): "supplied" for 0172's "established", no new pair asked, an understanding miss as
  both, `GATE.perSession` 2.
- How the pool lets every target be learned. Reuse is built (step 4) and is not enough (132 of 206); a pass counting
  for every open target is built (#101) and is not enough either (docs/parity/gate-spares.md). Left: spares
  (about double the pool, step 4's numbers), or a pass counting for every ready target its sentence tests, not one
  (fewer sentences used up; a change to §2 and §6), or both.
