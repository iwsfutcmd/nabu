# 0180. Placement by evidence: probes that cover and decide, a pass rule that discounts guessing, a search that places only what it saw

- Status: Proposed
- Date: 2026-12-19
- Amends: [0077](0077-adaptive-placement.md) (its blocks of four, its pass rule and its search) and
  [0111](0111-placement-seeds-words.md) (what a placement seeds)
- Issues: epic #285; #279 (coverage), #280 (difficulty), #281 (pass rule), #278 (search), #282 (seeding). #283 (gate
  pools) waits for the owner.
- The owner, 2026-12-18: on a closed-first track the placement test "often" places them out of the whole thing,
  which they doubt; knowing some atoms does not mean knowing others, and the test may be too easy in general. Then,
  2026-12-19: "get started on all these".

## Context

ADR 0077's test asks a block of four probes per unit, passes a block on three right, gallops 1, 2, 4, 8, 16 and the
last unit, and counts every unit before the last block passed as known. ADR 0111 then seeds every part those units
introduce as recalled with ease.

The placement simulation (#277, test/placement-simulation.test.ts, golden/placement-simulation.json) measured it on
every track that ships:

- A perfect run of a 19-unit closed-first track asks 24 questions and places all 19 units. Only 12–41% of the parts
  it places appear in any question asked, and up to half the units have no part in one.
- A block's probes carry about a third of what its unit introduces (fa cf10: 4 of 53).
- Probes are word tiles and three-option translation choices. Tiles carry whole inflected words, and the distractors
  rarely compete. Choices differ in content words. A learner who knows only the open words and the first two units'
  closed lexemes places out of the whole track 89% of the time on yue and 92% on lzh.
- The search assumes the path gets harder in order (0077 says so). A closed-first track's units teach closed classes
  side by side, so passing one says little about another.

## Decision

Placement places what it has evidence for. Each part below is a mechanism read off course data, with no switch for
`kind: closed-first` (main tracks have the same faults).

1. **Probes cover their unit (#279).** A block's probes are chosen greedily, each the sentence whose probe credits
   (`creditedParts`) most of the unit's introduced parts that no probe has credited yet. A closed-class lexeme counts
   double, and zeros not at all (ADR 0159: never asked alone). A block asks at least four probes (`BLOCK_SIZE`) and up
   to eight (`BLOCK_MAX`) while a sentence would credit something still uncovered. Production and recognition still
   alternate.
2. **Probes decide what they credit (#280).** _To be written with #280._
3. **The pass rule discounts chance (#281).** _To be written with #281._
4. **The search places only what it saw (#278).** _To be written with #278._
5. **Seeding follows evidence (#282).** _To be written with #282._

## Consequences

- Blocks are longer where units are large: the test asks more questions, in return for questions that say something.
- The golden file of the placement simulation moves with each step. Its `meets` booleans say which of #277's bounds
  each track holds.
