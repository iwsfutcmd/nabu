# 0181. A gate's cycles are read in course order

- Status: Accepted (the owner, 2026-12-22,
  [#552](https://github.com/iwsfutcmd/nabu/issues/552#issuecomment-7967359776): "Accept … 0181 …")
- Date: 2026-12-20
- Amends: [0173](0173-the-gate.md) §6 (which other targets of a gate sentence may stand at ready)
- Issues: #414 (the ruling), #389 (hbo main's first gate), #160 (the first gate within 14 days on every track)
- The owner, 2026-12-20, on #414: "read 'cycle' in course order (option 1). A target counts as stuck at a node when no
  gate on or before that node can open it. Gates on or before that node then list it in their test's `ready`. It
  still waits on its own readiness (`readyOf`: supplied on two words, a day apart)." General, for every course; it
  does not loosen the #160 ruling of the same day: a gate sentence's other *words* keep ADR 0100's full *known*.

## Context

ADR 0173 §6 holds every other gated target of a gate sentence to learned, except in a cycle: where no gate can ever
open a target while the others must be learned, its gates let those others stand at ready (`gate.ready`). The
compiler (`nabu.gates._settle`) found cycles by one fixed point over the whole pool.

A target taken by nearly every sentence but tested late is no cycle in that reading. hbo's stress atom
(`rule:hbo-stress|stress`) stands on nearly every word; its one gate on a new host is at lesson node 32 of 90. Every
earlier gate held stress, and stress was not stuck, so every earlier gate waited until that gate had been passed in
both directions: no hbo main gate could open before node 32, and the simulated learner's first gate came on day 18.

## Decision

A target is **stuck at a node** when no gate on or before that node (in its track's lesson order: units in path
order, nodes in unit order) can open it, by the same fixed point as before over those gates alone. Each test of a
gate sentence on that node lists in `ready` every target stuck there that the sentence takes. A target listed so
still waits on its own readiness (`readyOf`), as every `ready` target does.

- What is stuck over the whole pool is stuck at every node, so `ready` only grows: every list the old reading wrote
  stays.
- `gate.circular` still reports the whole pool's cycles (no gate anywhere opens them): those are what the course
  should break with a sentence. A target stuck only before its own gate needs nothing from the course.
- Nothing changes in core: `openGates` reads the shipped `ready` lists as before.

hbo main gains two starters on its first node (הָעֶרֶב טוֹב, הַלַּיְלָה טוֹב, testing the article;
`llm:claude@hbo-gates-v4`), whose tests now let stress and the article's spelling stand at ready.

## Consequences

- The gate simulation (packages/core/test/gate.test.ts, seed 41, ability 1.3) offers the first gate within 14 days on
  every track (2026-12-20): hbo main on day 7 (18 before), yue/closed-first 6 (25), grc/closed-first 7 (19),
  uz/closed-first 12 (15); the slowest is uz/closed-first. `HORIZON` is 14.
- A learner may meet a gate whose other targets they hold only at ready, as in a cycle. Those targets are still
  learned only by their own gates.
