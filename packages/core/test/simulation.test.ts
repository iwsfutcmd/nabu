/**
 * Phase 4 acceptance (gameplan §16): in simulations of 30 days, the planner
 * holds observed success within ±5 percentage points of its target (0.85).
 * The simulated learners are in simulator.ts. Every course's months are in
 * simulation*.test.ts (simulation-months.ts): Spanish and Biblical Hebrew here,
 * with pacing and review, which simulate them too.
 */
import { describe, expect, it } from "vitest";
import type { LearnerEvent } from "@nabu/schema";
import { learnedWords, replay, wordCounts } from "../src/learner/index.ts";
import { loadCourse } from "./learner-fixtures.ts";
import { describeMonths, FULL_SIMULATION, SIMULATION_TIMEOUT_MS } from "./simulation-months.ts";
import { simulate } from "./simulator.ts";

describeMonths(
  [
    // Cuban Spanish (ADR 0076): thirty units; a month covers the first ten or so.
    ["es", undefined, 12, 1.0],
    // Biblical Hebrew (ADR 0082): Tiberian-pointed text, every word with a pinned reading.
    ["hbo", undefined, 14, 1.0],
  ],
  [
    ["es", undefined, 13, 2.0],
    ["hbo", undefined, 15, 2.0],
  ],
);

/**
 * Adaptive pacing (ADR 0105): learners who follow Continue, at their pace, against the same learners
 * taking the next lesson every time. A weak, slow learner is not crushed and knows more words by day
 * 30; a strong, fast one is neither held back nor drowned in easy review; the backlog stays lower.
 */
describe("pacing: 30 simulated days following Continue", () => {
  const END = "2026-01-31T08:00:00.000Z";
  const run = (course: string, ability: number, learning: number, follow: "path" | "continue", seed = 31) => {
    const log: LearnerEvent[] = [];
    const r = simulate(course, undefined, seed, ability, (e) => log.push(e), { follow, learning });
    const words = learnedWords(loadCourse(course), replay(log), END);
    return { rate: r.correct / r.firstTries, lessons: r.lessons, ...wordCounts(words) };
  };
  // Spanish on every push, Biblical Hebrew too in the full simulation.
  for (const course of FULL_SIMULATION ? ["es", "hbo"] : ["es"]) {
    it(`${course}: a weak, slow learner stays near the target and knows more words`, () => {
      const path = run(course, 0.5, 0.6, "path");
      const paced = run(course, 0.5, 0.6, "continue");
      // Success on three seeds, averaged, above where Continue starts consolidating (PACE_STRUGGLING in
      // learner/pacing.ts, 78%). A weak learner's success sits near 79% and one seed swings about 1.5
      // points: a content change (ADR 0132's Spanish agreement forms reshuffled every part's simulated
      // difficulty; es merging lexemes moved its seeds 31-33 from 80.0, 78.5, 79.1 to 80.4, 79.1, 77.0,
      // and seeds 34-35 give es 80.0, 77.7, hbo 78.9, 78.0) must not tip the check by one seed's luck,
      // so the line is PACE_STRUGGLING itself, not a point above it.
      const others = [32, 33].map((seed) => ({ path: run(course, 0.5, 0.6, "path", seed), paced: run(course, 0.5, 0.6, "continue", seed) }));
      const mean = (xs: readonly number[]): number => xs.reduce((a, x) => a + x, 0) / xs.length;
      expect(mean([paced.rate, ...others.map((o) => o.paced.rate)])).toBeGreaterThanOrEqual(0.78);
      // So are the words known: a weak learner knows a handful of some two hundred and fifty met by
      // day 30 (none to nine, on either path), and one seed's count says nothing. The same three
      // learners on each path; the backlog is far apart on every one of them.
      expect(mean([paced.known, ...others.map((o) => o.paced.known)])).toBeGreaterThanOrEqual(mean([path.known, ...others.map((o) => o.path.known)]));
      expect(paced.due).toBeLessThan(path.due);
      for (const o of others) expect(o.paced.due).toBeLessThan(o.path.due);
    }, 6 * SIMULATION_TIMEOUT_MS);
    it(`${course}: a strong, fast learner moves on and is not drowned in easy review`, () => {
      const path = run(course, 2.5, 1.5, "path");
      const paced = run(course, 2.5, 1.5, "continue");
      expect(paced.lessons).toBeGreaterThanOrEqual(30);
      expect(paced.rate).toBeLessThanOrEqual(0.92);
      expect(paced.known).toBeGreaterThanOrEqual(path.known);
      expect(paced.due).toBeLessThan(path.due);
    }, 2 * SIMULATION_TIMEOUT_MS);
  }
});

/**
 * Review spreads across what the learner has met (L1, L12): over a month of lessons, no earlier unit
 * takes more than 40% of the review a lesson brings back. Before ADR 0097 apc's unit 1 alone took 42%
 * (its "Thank you" sentences came back lesson after lesson).
 */
describe("review in lessons: 30 simulated days", () => {
  // apc (which once failed it) on every push, es and fa too in the full simulation.
  const courses = [["apc", "apc-Arab/standard"], ["es", undefined], ["fa", undefined]] as const;
  for (const [course, orthography] of FULL_SIMULATION ? courses : courses.slice(0, 1)) {
    it(`${course}: no earlier unit dominates a lesson's review`, () => {
      const view = loadCourse(course, orthography);
      const unitOf = new Map(view.units.flatMap((u, i) => u.sentences.map((s) => [s.id, i] as const)));
      const nodeUnit = new Map(view.units.flatMap((u, i) => u.nodes.map((n) => [n.id, i] as const)));
      const counts = new Map<number, number>();
      let node = "";
      simulate(course, orthography, 6, 1.3, (e) => {
        if (e.type === "session_started") node = e.mode === "lesson" ? (e.node ?? "") : "";
        if (e.type !== "answer_submitted" || node === "" || e.attempt !== 1) return;
        const unit = unitOf.get(e.exercise.item);
        const here = nodeUnit.get(node);
        if (unit !== undefined && here !== undefined && unit < here) counts.set(unit, (counts.get(unit) ?? 0) + 1);
      });
      const total = [...counts.values()].reduce((a, b) => a + b, 0);
      expect(total).toBeGreaterThan(50);
      expect(Math.max(...counts.values()) / total).toBeLessThanOrEqual(0.4);
    }, SIMULATION_TIMEOUT_MS);
  }
});
