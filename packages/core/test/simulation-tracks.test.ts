/**
 * The planner's 30 simulated days (simulation-months.ts) on every closed-first track (ADR 0162, 9): the closed
 * classes first, in units of their own. fa's are in simulation-lzh-apc-fa.test.ts.
 */
import { describe, expect, it } from "vitest";
import { describeMonths, SIMULATION_TIMEOUT_MS } from "./simulation-months.ts";
import { simulate } from "./simulator.ts";

describeMonths([
  ["apc", "apc-Arab/standard", 40, 1.3, "closed-first"],
  ["chg", "chg-Arab/standard", 41, 1.3, "closed-first"],
  ["uz", "uz-Latn/standard", 42, 1.3, "closed-first"],
  ["hbo", undefined, 43, 1.0, "closed-first"],
  ["sk", undefined, 44, 1.3, "closed-first"],
  ["es", undefined, 45, 1.3, "closed-first"],
  ["yue", undefined, 46, 1.3, "closed-first"],
  ["lzh", undefined, 47, 1.3, "closed-first"],
  ["mnc", "mnc-Mong/standard", 48, 1.3, "closed-first"],
  ["mr", undefined, 49, 1.3, "closed-first"],
  ["jv", "jv-Java/simplified", 50, 1.3, "closed-first"],
  ["grc", undefined, 52, 1.3, "closed-first"],
]);

/**
 * A learner starts typing where no listening slot shares the session (issue #119, ADR 0101 amendment): hbo's voice
 * is iffy (ADR 0091), so its lessons have one typing slot, and a learner who has never typed predicts too low on it
 * for a ten-card lesson to afford it. Three learners of ability exactly 1.0 typed 0, 2 and 30 sentences in a month;
 * with a skill's first cards taken until three words have shown it, 10, 20 and 30.
 */
describe("a weak learner starts typing on hbo's closed-first track", () => {
  for (const seed of [43, 143, 243]) {
    it(`θ 1.0, seed ${seed}`, () => {
      const r = simulate("hbo", undefined, seed, 1.0, undefined, { track: "closed-first", spread: 0 });
      const typed = (r.templates["translate-type.l1-l2"] ?? 0) + (r.templates["complete-translation"] ?? 0);
      expect(typed).toBeGreaterThanOrEqual(5);
    }, SIMULATION_TIMEOUT_MS);
  }
});
