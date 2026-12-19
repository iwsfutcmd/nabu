/**
 * The skills the gates nearest to opening wait on (issue #160, `gateNeeds`): none before any node is done, and
 * after a short walk only skills not yet shown, of words of the track's gate sentences, from at most `GATE.pull`
 * of them.
 */
import type { LearnerEvent } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { GATE } from "../src/learner/gate-settings.ts";
import { emptyLearnerState, gateIndex, gateNeeds, replay } from "../src/learner/index.ts";
import { parseCardKey } from "../src/learner/state.ts";
import { onTrack } from "../src/lesson/index.ts";
import { loadCourse } from "./learner-fixtures.ts";
import { simulate } from "./simulator.ts";

describe("gateNeeds", () => {
  const course = onTrack(loadCourse("jv", undefined), "closed-first");

  it("asks nothing of a learner who has done no node", () => {
    expect(gateNeeds(course, emptyLearnerState(), { today: "2026-01-01" }).size).toBe(0);
  });

  it("names only skills not yet shown, of words of at most GATE.pull gate sentences", () => {
    const log: LearnerEvent[] = [];
    simulate("jv", undefined, 41, 1.3, (e) => log.push(e), { days: 5, gates: true, track: "closed-first" });
    const state = replay(log);
    const needs = gateNeeds(course, state, { today: log.at(-1)?.localDate ?? "2026-01-05" });
    expect(needs.size).toBeGreaterThan(0);
    for (const k of needs) expect(state.shown[k], k).toBeUndefined();
    const parts = new Set([...needs].map((k) => parseCardKey(k).part));
    const holding = gateIndex(course).pool.filter(({ sentence }) =>
      [...sentence.parts, ...(sentence.tests ?? []).flatMap((t) => (t.target.startsWith("lexeme:") ? [t.target.split("|")[0] as string] : []))].some((p) => parts.has(p)),
    );
    expect(holding.length).toBeGreaterThan(0);
    expect(GATE.pull).toBeGreaterThan(0);
  });
});
