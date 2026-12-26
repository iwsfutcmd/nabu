# 0162. Tracks: a second path of one course, and a closed-classes-first track (fa first)

- Status: Accepted (2026-11-29, the owner: "Accepted, go ahead and build the engine"); the engine built the same day
- Drafted as 0161, renumbered 0162 when it was merged into main, where 0161 (quoted words) had landed first
- Date: 2026-11-29
- Amends: [0050](0050-ten-unit-courses.md) (distractors from the item's unit or an earlier one: of its track),
  [0077](0077-adaptive-placement.md) (a block per unit: per unit of the learner's track),
  [0088](0088-script-tracks.md) (the script row stays one row beside every track), [0120](0120-where-to-go-next.md)
  (where the learner left off is on their track)
- Builds on [0158](0158-morphology-is-merging-lexemes.md) and [0159](0159-learning-merged-lexemes.md) (endings are
  lexemes, and lexemes are what is learned), and on decision 10 of docs/lexemes.md (the owner, 2026-11-19: "closed
  classes are taught early").
- The owner, 2026-11-29: "an alternative track for each of the courses that first teaches all of the closed classes of
  each language, before attempting to expand vocabulary. […] we'll need a few open-class lexemes like verbs and nouns to
  teach all of the relevant closed-class forms, but it'll be kept to a minimum. We'd also want some of the important
  closed-class-ish words like copulas, to have, etc. (esp. if they're irregular)". Then, asked:
  - a second path inside one course, not a sibling course;
  - the language's whole closed inventory, not only what the course uses;
  - one course first, and that course fa;
  - "this track should have entirely new lessons", going on to vocabulary lessons of its own, with all new sentences;
  - no stories in the closed-class phase;
  - the host words "new, chosen for the forms";
  - light verbs, pronominal adverbs, every numeral, and have, want, can, must count with the closed classes.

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
- **What does not.** The fold: `completedNodes` is a set of node ids, and every memory is keyed by part and skill.

The lexicons hold only what their courses use. fa's has 8 prepositions, no subordinating conjunction, two of the six
possessive clitics (poss-1sg, poss-2sg), no reflexive or reciprocal pronoun, no future auxiliary and no perfect. A track
that teaches "all the closed classes" first needs the language's inventory, from the references, so the lexicon grows.

A sibling course (a second course.yaml with the same `lexicon`) would have worked with today's code. The owner chose one
course instead: one course page, one bundle, one audio index, and one learner state, so a word learned on either path
is known on both.

## Decision

1. **A track is a path of its own through one course.** course.yaml keeps `units` as the main track and may add
   `tracks`, each with an id, a `kind`, its `names` (course data, ADR 0109) and its `units` in order:

   ```yaml
   tracks:
   - id: closed-first
     kind: closed-first
     names: {en: {track: Grammar words first, blurb: …}}
     units: [cf01, cf02, …]
   ```

   Every unit is on exactly one track. A track's units, nodes, sentences, stories and scenarios are its own and are
   ordinary course sources in courses/<id>/units/. Ids are unique across the course (the closed-first units of fa
   use `cf` in their unit, node and sentence ids). What the tracks share is the course: its lexicon, profiles, schemes,
   voices and audio index (items said alike share a clip, as now), `facets`, `iPlusOne`, `wordParts`, and the learner's
   state.
2. **The compiler compiles each track in its own order.** `_taught`, `parts_of`, `curriculum.*`, `story.*`'s pools and
   `script.untaught-letter` run once per track over that track's units. A lexeme may be introduced once on each track.
   Distractors, review and every other "earlier" rule look only at the item's own track.
3. **The bundle states the tracks.** The manifest's `tracks: [{id, kind, names, units}]` lists the other tracks; the
   main track is the units that no track lists, in `units` order. Each unit says its `track` (absent: main).
   `BUNDLE_FORMAT` and `FORMAT_VERSION` go to 8 (7 is ADR 0161's, the quoted words, which reached main
   first); a course without `tracks` changes only in that number.
4. **Core reads a course on a track as a view.** `onTrack(course, track): CourseView` returns only that track's units,
   in its order. Every function that reads the order (the list in Context) then reads it right without change, and
   none takes a track id of its own: the caller passes the view, and `plan` plans on it. Placement, `continueOf`, the
   session end's names ("Unit 3, lesson 2" numbers the track's units) and the word list's order follow it; the debug
   pages (Data, rules explorer, sentence list, audio check) show the whole course. The view is made where the course is
   loaded for a session or a page (web: `onLearnersTrack`, apps/web/src/track.ts): code handed the main track's course
   reads the main track. The script row (ADR 0088) is one row beside every track: a track's view begins with the main
   track's script nodes, in units of their own, and a track's own units have none (`track.script-node`).
5. **The learner chooses the track, and the choice is logged.** A `track_chosen` event (`{course, track}`, the main
   track's id being `main`) is the learner's. The fold keeps the latest (`state.track`; a state is one course's), so a choice syncs
   and a replay agrees. A switch changes nothing else: every memory stays, and so do the nodes done, which are the other
   track's. The new track's path starts at its first unit, and placement is offered on it as on any path that is not
   done (ADR 0077). Since the memories carry over, a learner who knows the words places quickly. The course page offers
   the choice, and says what each track does before the learner picks; a course with no `tracks` shows none.
6. **Closed classes are language data.** language.yaml states `closed: {pos: […], also: [lexeme ids], except: [lexeme
   ids]}`. Every value or function head (`realises`, `head`) is closed. The compiler reads it (`Language.is_closed`);
   bundles do not carry it, since no device needs it yet. No list of parts of speech is kept in code. For fa (REVIEW):
   - `pos`: ADP, AUX, CCONJ, DET, NUM, PART, PRON, SCONJ, every numeral and the ordinals;
   - `also`: داشتن, خواستن, توانستن, بایَد; the light verbs کردن, شدن, دادن, زدن, گرفتن; and the pronominal adverbs
     کجا, اینجا, آنجا, چطور, کِی, چرا, حالا.
7. **A `kind: closed-first` track is checked as one.** (A `phase` on a unit of no closed-first track, or a closed-first
   track that begins with its vocabulary phase, is `track.phase`; a closed-first track in a language with no `closed`
   is `track.no-closed-classes`.)
   - `track.closed-late` (error): a closed lexeme first introduced on the track after its closed phase. The closed phase
     is the units before the first one marked `phase: vocabulary`.
   - `track.open-lexeme` (info, one per lexeme): an open lexeme introduced in the closed phase. The open budget is a list
     a reviewer reads, not a number: a lexeme is there because some closed form needs a host.
   - `track.closed-untaught` (warning): a closed lexeme of the lexicon that the closed phase never introduces. The
     inventory is the lexicon, and the lexicon grows to the language's inventory (8).
8. **fa first.** fa's closed inventory is written from Yousef, *Persian: A Comprehensive Grammar* (2018), as its rules
   are (packages/katantra/languages/fa/notes/rules.md), in the standard written register (formal first, decision 15). A list in
   docs/rules/fa-closed.md gives each lexeme its class and its page. New lexemes get lexical forms and pass the token
   check like the others (Rules notes). Every unit, sentence and story is an LLM draft for the owner (`llm:`
   provenance, status draft). In about this order:
   1. **The closed phase.** Lessons only, with no stories (the owner, 2026-11-29): with few nouns to say things with,
      a story would need open words the phase leaves out. Its units' paths are lessons, and the stories start in the
      vocabulary phase.
      1. personal pronouns and the copula (من … ایشان, آنها; -am … -and; است, هست, نیست); این, آن; the ezafe;
      2. the noun's closed morphology: -hā, -ān, the indefinite -i, یک, را; the possessive clitics (all six) beside the
         ezafe + pronoun; خود, همدیگر;
      3. prepositions, simple and ezafe-taking (از, به, با, در, برای, بی, تا, روی, زیرِ, پیشِ, پشتِ, کنارِ, بینِ, قبل از,
         بعد از, …);
      4. question words, pronominal adverbs and quantifiers (کی "who", چه, کجا, کِی "when", چرا, چطور, چند, کدام,
         چقدر; هیچ, همه, هر, دیگر);
      5. the present: mi-, the person endings, na-, the subjunctive be-, the imperative; داشتن (no mi-), خواستن,
         توانستن, بایَد;
      6. the past stem, the simple and continuous past, the perfect, the pluperfect, the future with خواه-;
      7. light verbs and compound verbs (کردن, شدن, دادن, زدن, گرفتن), the passive with شدن;
      8. conjunctions and clauses (و, یا, اما, ولی, که, اگر, چون, وقتی که, تا, هم … هم, نه … نه, بلکه, پس, برای اینکه);
      9. numerals in full: units, teens, tens, hundreds, هزار, میلیون, the ordinals -om and -omin.
   2. **Host words.** These are open lexemes chosen for the forms they show, not taken from the main track:
      - an animate noun and an inanimate one (-ān and -hā);
      - nouns ending in a vowel and in a consonant (the ezafe's ـِ and ـیِ, the indefinite and the clitics after a vowel);
      - a verb for each present-stem pattern of Yousef's list (regular -idan and -andan, and the listed irregular stems);
      - a few names.

      Each appears in `track.open-lexeme`.
   3. **The vocabulary phase.** These are units of the track's own, marked `phase: vocabulary`, by topic, as the main
      track's are. Their sentences are new; they may use every closed lexeme from the first unit, so each sentence's
      new parts are open words. Each has its story, as the main track's units do. They follow ADR 0085 and ADR 0075 (every person exercised) like any other unit.

   fa's clips come from its Piper voice (ADR 0065), as before.
9. **Tests.** The simulation (test/simulation.test.ts) and the planner's golden files run per track of every course that
   has one. The e2e solver plans with the learner's track. A fold test switches tracks mid-course and checks that
   nothing done is undone and every memory stays. The fixture courses stay green on their main tracks, which do not
   change.
   Built (2026-12-13): a month on every closed-first track (test/simulation-tracks.test.ts; fa's in
   simulation-lzh-apc-fa.test.ts), the fold's switch (tracks.test.ts), the solver on the session's track and an e2e
   test that picks fa's (path.spec.ts). No golden plan per track: the simulations cover the planner on each. They
   found two nodes of sk's track introducing a zero none of their sentences heard (inan, anim), moved to where it is.

## Consequences

- One course, one learner state. A learner can start on the closed-first track and move to the main one (or back)
  without losing a memory; the other track's path shows its own nodes, and placement can skip what is known.
- The compiler and core gain one concept and no second mechanism. The order becomes explicit (a track's units), and
  every order-dependent function reads a view. The risk is a caller that forgets the view; a lint rule or a type that
  only a view has (a branded `TrackView`) should make that a type error.
- The main track's bundles change only by the format number; their lessons and goldens do not.
- The closed-first track front-loads grammar. Its units are denser than the main track's, and its closed-phase
  sentences say less (few nouns to say things with). Whether learners keep going is a question for real logs, as
  `PACE` is.
- fa gains a second course's worth of content: the lexicon grows by perhaps 80 to 120 closed lexemes and a few dozen
  hosts, plus perhaps 300 new sentences. Every one is an LLM draft until reviewed, and the reviewer's load doubles.
- Each of the eleven other courses needs its own inventory and its own track. Courses not yet merged (es, grc) keep
  their endings as feature values: a closed-first track there teaches feature values, not lexemes, until they merge.
- Not decided here: tracks of other kinds (by topic, reading only), a track that shares units with another, and
  colloquial fa's closed forms (-ro, mi-ram), which wait for the colloquial register.

## Amendment (2026-11-30): the grammar words page, and apc's track

- Status: Accepted (the owner asked for the page, 2026-11-30: "build away"; built, and recorded Accepted 2026-12-13).
- A closed-first track has a definite end: the closed inventory. A course with one links a page, "Grammar words"
  (`#/<course>/<orth>/grammar`, apps/web/src/Grammar.tsx), from its course page. It lists every closed lexeme, grouped by
  part of speech (bound lexemes together) in the order the learner's track teaches them, each known, being learned
  or not met yet, and counts how many are known of all of them. A lexeme is known as the word list counts one (ADR
  0100: every skill the course asks of it shown); a zero (ADR 0159) is listed as shown with its word and never
  counted, since it is never asked alone. The page also counts the closed phase's lessons done, unit by unit. Core
  `closedProgress` lays it out from the log; nothing is recorded.
- The bundle says which lexemes are closed: a bundle lexeme's `closed` (the compiler's `Language.is_closed`), format
  10. Inferring it from the units of the closed phase would count the hosts.
- apc is the second course with a closed-first track (thirteen closed units, eight of vocabulary;
  docs/rules/apc-closed.md).
- chg is the third (2026-11-30: eleven closed units, eight of vocabulary; docs/rules/chg-closed.md). Its vocabulary
  units take the course's public-domain passages for their stories, as chg's own units do, never drafted ones.
- uz is the fourth (2026-11-30: eleven closed units, eight of vocabulary with drafted stories; docs/rules/uz-closed.md).
  Its infinitive is a lexeme (-moq) that brings the verb's citation cell, so a token of a verb and -moq is the lemma:
  `lexeme.inflected-form` passes over a token whose other lexemes bring exactly its base's citation cell.
- hbo is the fifth (2026-12-01: eleven closed units, eight of vocabulary with drafted stories; docs/rules/hbo-closed.md).
  The owner allowed drafted sentences for it, not Bible passages, and readings from a paradigm table where the Codex
  has no such form.
- sk is the sixth (2026-12-01: twelve closed units, eight of vocabulary with drafted stories; docs/rules/sk-closed.md).
- es is the seventh (2026-12-01: thirteen closed units, eight of vocabulary with drafted stories;
  docs/rules/es-closed.md). No grammar of Spanish is in the reference library, so its inventory is uncited.
- yue is the eighth (2026-12-03: twelve closed units, eight of vocabulary with drafted stories;
  docs/rules/yue-closed.md, from Matthews & Yip). lzh is the ninth (2026-12-03: eleven closed units, eight reading a
  public-domain passage each; docs/rules/lzh-closed.md, from Pulleyblank). tok has none: its whole lexicon is closed (the
  owner, 2026-12-03).
