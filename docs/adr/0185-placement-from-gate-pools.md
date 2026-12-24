# 0185. Placement probes from gate pools; a gate passed in placement is a gate pass

- Status: Accepted (the owner, 2026-12-22,
  [#552](https://github.com/iwsfutcmd/nabu/issues/552#issuecomment-7967359776): "Accept … 0185 …"; "Yes, placement
  tests shouldn't really "count" in memory, other than determining placement.")
- Date: 2026-12-20
- Amends: [0077](0077-adaptive-placement.md) and [0180](0180-placement-by-evidence.md) (where a block's probes come
  from) and [0173](0173-the-gate.md) (what counts as a gate pass, and what uses a gate sentence up)
- Issue: #283 (epic #285)
- The owner's rulings of 2026-12-20 on #283: "1. Probes come from gate pools. Where a unit's targets have gate
  sentences, placement probes with them; elsewhere it falls back to lesson sentences. 2. A gate passed in placement
  counts as a gate pass. It counts toward `GATE.passes`, as any gate pass does, so a test-out can finish learning a
  target. This is the most permissive choice, and it was chosen on purpose. 3. Single try, no hint. 4. No answer
  shown, so nothing is used up. [...] A sentence asked in placement is therefore not seen. It stays in the pool for
  later gates and is not retired (`gate.seen`)."
- Amended 2026-12-23 (#602, below): placement's gates count as a lesson's in every way

## Context

A gate sentence (ADR 0173) is new, tests a named target on a new host and credits it only where the answer writes it:
what a placement probe should be. Placement asked lesson sentences only, and supplied nothing to gates: a learner
placed halfway into a closed-first track waited 10 (chg) to 75 (yue) days for a gate on a placed part (#283, measured
in #351).

## Decision

- **Probes** (core `placementTest`): a unit's block takes its gate cards first. Each of the unit's gate sentences is a
  card in each direction it can be asked (`makeGate`: production needs the sentence's `production`), its first test
  the card's target and its other tests what a pass also counts for; no hint. Each slot takes, of the cards not yet
  asked, the one asking the most target and direction pairs no probe of the block has asked (a production gate on the
  block's production slots, an understanding gate on the others, the other direction where none is left), then the
  one deciding the most of what is uncovered (`decidedParts`). A sentence is asked once a block. Lesson sentences take
  the slots left, as before (ADR 0180's coverage, at least four probes and at most eight); a unit with no gate
  sentences is probed as before. A production gate is one of the block's production probes, and may be a node's step.
- **Marked as placement's**: the card's `gate.placement` (and the logged exercise's, schemas/learner-event.schema.json).
  The player shows gate feedback, never the answer (`GateFeedback`), as for any gate.
- **The fold** (learner/state.ts, mirrored in test/fold-before-r2.ts): a gate passed in placement adds a pass in its
  direction for its target and the others its answer writes, as any pass does; with `GATE.passes` of one, a target
  passed both ways in placement is learned. Nothing else is kept: its sentence is not tried, shown or answered (it
  stays fresh for later gates), a miss neither waits nor bumps a part, a skip records nothing. Placement only adds.

A reading of the rulings (REVIEW): a miss in placement is not a gate miss. The rulings rule on passes; a single
unhinted try in a test-out is weak evidence against a target, and placement only ever adds.

## Consequences

- The placement simulation's bounds (#277, test/placement-simulation.test.ts) hold on every track built here; none
  was loosened.
- `NABU_GATE_PLACED` ("placed halfway", test/gate.test.ts), which now logs a simulated placement's answers as the app
  does: a learner placed halfway is first offered a session gate on a placed part after 2 days (chg/closed-first, was
  10) and 3 (apc/closed-first, was 5); the placement itself passes 45 of chg's 112 placed targets in a direction and
  leaves 13 learned (apc: 53 and 21 of 123). A search asks only some blocks, so most placed targets still wait on
  readiness.
- Gate sentences are drawn on by placement and gates both; since placement uses nothing up, the pool sizes `nabu gates`
  measures are unchanged.

## Amendment (2026-12-23, #602): placement's gates count as a lesson's

The owner, 2026-12-22, withdrawing the comment on accepting quoted above: "Oh yeah, a passed gate counts as a pass. I
actually recind what I said. A placement should be counted as any other question as if during a lesson"; and on how to
build it, 2026-12-23: "just do whatever is principled and logical re: gates on placement tests."

- **One rule for a gate's answer.** An ordinary question in placement already folded as a lesson's does. Now a gate does
  too: a pass counts; a miss waits and bumps what it names (ADR 0173 §3, §4); a skip waits; its sentence is tried, shown
  and answered, so it is used up. This replaces "The fold" above, the REVIEW reading under it, and ruling 4's "nothing is
  used up". Still one try, no hint and no answer shown.
- **The test spends the pool as sessions do** (`takeGate`). It asks only gate sentences new to the learner, on words no
  other sentence it takes shows with the target. It takes one only while the pool can still give every pass left to earn a
  sentence, however the test is answered: a sentence taken may serve only the direction it is asked in, and the matching
  sessions use (ADR 0173 §7) must stay as large. Where it can take none, a lesson sentence probes.
- **Tests already logged keep the rule they were taken under.** Their gates are marked `gate.placement`, which is no
  longer written: they asked sentences without minding what the pool had left.
- **What stays different** is what makes it a test: it may ask a gate before its target is ready, since it looks for where
  the learner's knowledge stops; a miss does not come back at the end; what it places is done and seeded (ADR 0111, 0180).

**Measured** (three simulated learners a track, placed halfway, 28 days; targets learned by then, before → after): chg
closed-first 99 → 93, apc closed-first 67 → 52, uz closed-first 49 → 41, es 72 → 61. The first gate a session offers still
comes by day 4. Fewer targets are learned early, because a miss is now earned back and no pass counts on a word the test
showed already. In return no target is stranded: folding the old tests by the new rule alone left up to 8 without a
sentence after three tests; now none is, on every track with gates, whatever is answered (test/placement-gates.test.ts).
The test asks almost as many gates as before (chg 123 of 150 questions, was 124; es 224 of 240, was 227), and the bounds
of #277 hold on every track.
