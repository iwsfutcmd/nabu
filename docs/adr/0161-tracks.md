# 0161. Tracks: a second order of one course, and a closed-classes-first track (fa first)

- Status: Proposed
- Date: 2026-11-29
- Amends: [0050](0050-ten-unit-courses.md) (distractors from the item's unit or an earlier one: earlier on the
  learner's track), [0077](0077-adaptive-placement.md) (a block per unit: per unit of the track),
  [0088](0088-script-tracks.md) (the script row stays one row beside every track), [0120](0120-where-to-go-next.md)
  (where the learner left off is on their track)
- Builds on [0158](0158-morphology-is-merging-lexemes.md) and [0159](0159-learning-merged-lexemes.md) (endings are
  lexemes, and lexemes are what is learned), and on decision 10 of docs/lexemes.md (the owner, 2026-11-19: "closed
  classes are taught early").
- The owner, 2026-11-29: "an alternative track for each of the courses that first teaches all of the closed classes of
  each language, before attempting to expand vocabulary. […] we'll need a few open-class lexemes like verbs and nouns to
  teach all of the relevant closed-class forms, but it'll be kept to a minimum. We'd also want some of the important
  closed-class-ish words like copulas, to have, etc. (esp. if they're irregular)". Then, asked: a second path inside
  one course (not a sibling course), the language's whole closed inventory (not only what the course uses), one course
  first, and that course fa.

## Context

A course has one order, and it is implicit: `course.units[]` × `unit.nodes[]`. The compiler reads it once (`_taught`,
pipeline/src/nabu/compiler/build.py); core derives it again in `introducedAt`, `unitIndexOf`, `lexemesInOrder`,
`lessonNodes`, `pathNodes` (packages/core/src/lesson/course.ts, nodes.ts, learner/path.ts). No bundle field states a
position; the schema says the manifest's `units` are "in path order". What depends on the order:

- **Compiled facts.** A sentence's `parts` hold the feature values its node has taught by then (`parts_of`); the lints
  `curriculum.i-plus-one`, `curriculum.introduced-late`, `story.ahead`, `script.untaught-letter`; the pool a story's
  `complete` distractors are checked against (`a.unit <= p.unit`).
- **Runtime.** Distractors from the item's unit or an earlier one (`unitOf`, `known()` in lesson/templates.ts, used by
  some twenty templates); a lesson's review from earlier lessons (`past`, planner.ts); the strictly linear gate
  (`pathOf`); placement's blocks per unit, which assume later is harder (placement.ts, adaptive.ts); `continueOf`; the
  word list's and the Data page's order.
- **What does not.** The fold: `completedNodes` is a set of node ids and every memory is keyed by part and skill.
  Learner state therefore carries over between two orders of the same nodes unchanged.

The lexicons hold only what their courses use. fa's has 8 prepositions, no subordinating conjunction, two of the six
possessive clitics (poss-1sg, poss-2sg), no reflexive or reciprocal pronoun, no future auxiliary and no perfect. Taught
first, "all the closed classes" means the language's inventory, from the references, so the lexicon grows.

## Decision

1. **A track is another order of the same course.** course.yaml keeps `units` as the course's main track and may add
   `tracks`, each an id, its `names` (course data, ADR 0109) and its `units` in order:

   ```yaml
   tracks:
   - id: closed-first
     kind: closed-first
     names: {en: {track: Grammar words first, blurb: …}}
     units: [cc01, cc02, cc03, cc04, cc05, cc06, cc07, cc08, intro, u02, u03, u04, u05, u06, u07, u08, u09, u10]
   ```

   A track lists the main track's units **in the main track's order**, with units of its own (on no other track) put
   before or among them. It never reorders, drops or splits a main-track unit. This keeps every check of the main track
   true of the shared units on the track (a part introduced earlier only shrinks i+1, and a story's word taught earlier
   is not taught later), so the compiler checks again only what the track adds. Units of a track's own live in
   courses/<id>/units/ like the others; their sentences, stories and nodes are ordinary.
2. **What a node introduces depends on the track.** On a track, a node introduces what no node before it on that track
   has introduced (the rule `_taught` already applies to a later duplicate). A main-track node whose `introduces` the
   track has wholly introduced before it is **not on that track's path**: its sentences remain the course's (review,
   practice, mistakes, the sentence list), but it is no lesson there. Its story node stays. REVIEW: the alternative is
   to keep such a node as a practice lesson.
3. **The bundle states the orders.** The manifest carries `tracks: [{id, kind, names, units}]`; the main track is its
   `units`. Each node of a track that introduces something else there ships `introducesOn: {<track>: […]}`, and a
   sentence or story line whose `parts` differ on a track ships `partsOn: {<track>: […]}` (a merged language's parts
   are lexemes and never differ; fa ships none). `BUNDLE_FORMAT` and `FORMAT_VERSION` go to 7.
4. **Core reads a course on a track as a view.** `onTrack(course, track): CourseView` returns the units in the track's
   order with each node's introduces and each sentence's parts for that track, its main-track nodes that introduce
   nothing left out of `lessonNodes`. Every function that reads the order (the list in Context) then reads it right
   without change; a function never takes a track id of its own. The planner's request names the track, and `plan`
   plans on its view; placement, `continueOf`, the session end's names ("Unit 3, lesson 2" numbers the track's units),
   the word list's order and the Data page follow the view. The script row (ADR 0088) is one row beside every track.
5. **The learner chooses the track, and the choice is logged.** A `track_chosen` event (`{course, track}`; the main
   track's id is `main`) is the learner's; the fold keeps each course's latest (`state.tracks`), so a choice syncs and a
   replay agrees. Nothing else changes on a switch: every node done stays done, every memory stays. On the new track
   the path shows those nodes done and its own units open where the gate allows. The course page offers the choice
   (a course with no `tracks` shows none) and says what each track does before the learner picks.
6. **Closed classes are language data.** language.yaml states `closed: {pos: [ADP, AUX, CCONJ, DET, NUM, PART, PRON,
   SCONJ], also: [lexeme ids], except: [lexeme ids]}`. Every bound lexeme (`realises`) is closed. `also` names the open
   lexemes the owner counts with them: copulas, *have*, modals, light verbs, pronominal adverbs (fa: داشتن, خواستن,
   توانستن, بایَد, کردن, شدن; کجا, اینجا, آنجا, چطور; REVIEW). Core's `isClosed(lexicon, lexeme)` and the compiler's
   twin read it; no list of parts of speech in code.
7. **A `kind: closed-first` track is checked as one.**
   - `track.closed-late` (error): a closed lexeme first introduced on the track after its first main-track unit.
   - `track.open-lexeme` (info, one per lexeme): an open lexeme introduced in the track's own units, so the open
     budget is a list a reviewer reads. No number is fixed: a lexeme is there because some closed form needs a host.
   - `track.closed-untaught` (warning): a closed lexeme of the lexicon the track never introduces. The inventory is
     the lexicon, and the lexicon grows to the language's inventory (8).
   - `curriculum.i-plus-one`, `curriculum.introduced-late`, `story.ahead` and the story distractors' pool run over the
     track's own units in the track's order.
8. **fa first.** fa's closed inventory is written from Yousef, *Persian: A Comprehensive Grammar* (2018), as its rules
   are (docs/rules/fa.md), in the standard written register (formal first, decision 15). A list in
   docs/rules/fa-closed.md gives each lexeme its class, its page and whether a course unit teaches it; new lexemes get
   lexical forms and pass the token check like the others (Rules notes). The track's own units, a draft for the owner
   (`llm:` provenance, status draft), in about this order:
   1. personal pronouns and the copula (من … ایشان, آنها; -am … -and; است, هست, نیست); این, آن; the ezafe;
   2. the noun's closed morphology: -hā, -ān, the indefinite -i, یک, را; the possessive clitics (all six) beside the
      ezafe + pronoun; خود, همدیگر;
   3. prepositions, simple and ezafe-taking (از, به, با, در, برای, بی, تا, روی, زیرِ, پیشِ, پشتِ, کنارِ, بینِ, قبل از,
      بعد از, …);
   4. question words, pronominal adverbs and quantifiers (کی (who), چه, کجا, کِی (when), چرا, چطور, چند, کدام, چقدر; هیچ, همه,
      هر, دیگر, چند);
   5. the present: mi-, the person endings, na-, the subjunctive be-, the imperative; داشتن (no mi-), خواستن,
      توانستن, بایَد;
   6. the past stem, the simple and continuous past, the perfect, the pluperfect, the future with خواه-;
   7. light verbs and compound verbs (کردن, شدن, دادن, زدن, گرفتن, داشتن), the passive with شدن;
   8. conjunctions and clauses (و, یا, اما, ولی, که, اگر, چون, وقتی که, تا, هم … هم, نه … نه, بلکه, پس, برای اینکه);
      numerals beyond the course's, and the ordinals -om, -omin.

   Open lexemes only as hosts: a few nouns (one animate, for -ān), the verbs whose stems show each present-stem pattern,
   the course's names. Then the ten main-track units follow, their nodes introducing what is still new. fa's clips come
   from its Piper voice (ADR 0065) as before.
9. **Tests.** The simulation (test/simulation.test.ts) and the planner's golden files run per track of every course that
   has one; the e2e solver plans with the learner's track; a fold test switches tracks mid-course and checks that
   nothing done is undone. The fixture courses stay green on their main tracks, which do not change.

## Consequences

- One course, one learner state: a learner can start on the closed-first track and move to the main one (or back)
  without losing anything, and the memory of a word learned on either counts on both.
- The compiler and core gain one concept and no second mechanism: the order becomes explicit (a track's units),
  and every order-dependent function reads a view. Code that reads `course.units` directly for order and is handed the
  unprojected course would read the main track: the view must be made where the course is loaded for a session.
- The main track's bundles change only by the new manifest field and the format number; their lessons and goldens do
  not.
- The closed-first track front-loads grammar. Its i+1 holds per sentence, but its units are denser than the main
  track's, and its sentences say less (few nouns to say things with). Whether learners keep going is a question for
  real logs, as `PACE` is.
- fa's lexicon grows by perhaps 80 to 120 closed lexemes; every one is an LLM draft until reviewed.
- Each of the eleven other courses needs its own inventory and own units. Courses not yet merged (es, grc) keep their
  endings as feature values: a closed-first track there teaches feature values, not lexemes, until they merge.
- Not decided here: tracks of other kinds (a track by topic, a reading-only track), a track that reorders main-track
  units, and colloquial fa's closed forms (-ro, mi-ram), which wait for the colloquial register.
