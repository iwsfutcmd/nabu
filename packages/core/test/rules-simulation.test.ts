/**
 * A learner who has to learn the rules (ADR 0172 §8, step 7; `rules` of the simulator): what the app says they know of
 * them is so, and sessions find room to ask.
 */
import type { AnswerSubmitted, LearnerEvent } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { atomEstablished, replayAtoms } from "../src/learner/index.ts";
import { loadCourse } from "./learner-fixtures.ts";
import { simulate } from "./simulator.ts";

describe("a learner who learns uz's rules", () => {
  const uz = loadCourse("uz", "uz-Latn/standard");
  const runs = [41, 42, 43].map((seed) => {
    const log: LearnerEvent[] = [];
    const { knows } = simulate("uz", "uz-Latn/standard", seed, 1.3, (e) => log.push(e), { days: 24, gates: true, rules: 0.05 });
    const established = [...replayAtoms(uz, log)].filter(([, m]) => atomEstablished(m)).map(([atom]) => atom);
    return { log, knows: knows ?? new Set<string>(), established };
  });

  it("knows most of the rules the app calls established, and not only those", () => {
    const established = runs.flatMap((r) => r.established.map((atom) => r.knows.has(atom)));
    expect(established.length).toBeGreaterThan(2);
    expect(established.filter(Boolean).length).toBeGreaterThanOrEqual(0.7 * established.length);
    for (const r of runs) expect(r.knows.size).toBeGreaterThan(r.established.length);
  });

  it("is asked for one on a new word in a fair share of the sessions", () => {
    for (const { log } of runs) {
      const built = log.filter((e): e is AnswerSubmitted => e.type === "answer_submitted" && e.attempt === 1 && e.exercise.template === "word-build");
      expect(built.length).toBeGreaterThan(8);
    }
  });
});

describe("a learner who learns es's rules of phrases (#756)", () => {
  const es = loadCourse("es", "es-Latn/standard");
  const runs = [41, 42].map((seed) => {
    const log: LearnerEvent[] = [];
    const { knows, correct, firstTries } = simulate("es", "es-Latn/standard", seed, 1.3, (e) => log.push(e), { days: 30, gates: true, rules: 0.05 });
    const established = [...replayAtoms(es, log)].filter(([, m]) => m.phrase !== undefined && atomEstablished(m)).map(([atom]) => atom);
    return { log, knows: knows ?? new Set<string>(), established, rate: correct / firstTries };
  });

  it("is asked for one on words never seen together in a fair share of the sessions, at no cost to the target", () => {
    for (const { log, rate } of runs) {
      const said = log.filter((e): e is AnswerSubmitted => e.type === "answer_submitted" && e.attempt === 1 && e.exercise.template === "transform");
      expect(said.length).toBeGreaterThan(25);
      expect(rate).toBeGreaterThan(0.72);
    }
  });

  it("knows most of the rules the app calls established", () => {
    const established = runs.flatMap((r) => r.established.map((atom) => r.knows.has(atom)));
    expect(established.length).toBeGreaterThan(1);
    expect(established.filter(Boolean).length).toBeGreaterThanOrEqual(0.7 * established.length);
  });
});
