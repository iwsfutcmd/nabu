/**
 * Placement from gate pools (ADR 0185, the owner's rulings of 2026-12-20 on #283): where a unit's targets have gate
 * sentences, its placement block probes with them, once each, with no hint; a gate passed in placement counts as a
 * gate pass; nothing else is kept of it (its sentence is not seen or used up, a miss neither waits nor bumps).
 */
import type { LearnerEvent } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { placementTest } from "../src/learner/placement.ts";
import { learnedOf, replay } from "../src/learner/index.ts";
import { gateSentences, onTrack, type GateProduce, type GateUnderstand } from "../src/lesson/index.ts";
import { eventFactory, loadCourse } from "./learner-fixtures.ts";

const course = onTrack(loadCourse("chg", "chg-Arab/standard"), "closed-first");
const test = placementTest(course, 4).test;
const gates = test.blocks.flatMap((b) => b.exercises).filter((ex): ex is GateProduce | GateUnderstand => ex.template === "gate-produce" || ex.template === "gate-understand");

describe("a placement test on a track with gate pools", () => {
  it("probes with gate sentences, in both directions, marked as placement's and with no hint", () => {
    expect(gateSentences(course).length).toBeGreaterThan(0);
    expect(gates.length).toBeGreaterThan(0);
    expect(new Set(gates.map((g) => g.template))).toEqual(new Set(["gate-produce", "gate-understand"]));
    for (const g of gates) {
      expect(g.gate.placement).toBe(true);
      expect("hint" in g && g.hint !== undefined).toBe(false);
    }
  });

  it("asks a sentence once a block, and only gate sentences of the block's own unit", () => {
    const unitOf = new Map(gateSentences(course).map((g) => [g.sentence.id, g.unit.id]));
    for (const block of test.blocks) {
      const items = block.exercises.map((ex) => ex.item);
      expect(new Set(items).size).toBe(items.length);
      for (const ex of block.exercises) if (ex.template.startsWith("gate")) expect(unitOf.get(ex.item)).toBe(block.id);
    }
  });

  it("counts a production gate among a block's production probes", () => {
    for (const block of test.blocks) for (const ex of block.exercises) if (ex.template === "gate-produce") expect(block.produce).toContain(ex.id);
  });
});

describe("a gate answered in placement", () => {
  const events = eventFactory(course, "b");
  const produce = gates.find((g) => g.template === "gate-produce") as GateProduce;
  const understand = gates.find((g) => g.template === "gate-understand" && g.gate.target === produce.gate.target) ?? ({ ...produce, template: "gate-understand", id: `gate-understand:${produce.item}`, gate: { ...produce.gate, direction: "understanding" } } as unknown as GateUnderstand);

  it("counts as a gate pass in its direction: passed both ways, its target is learned at once", () => {
    const log: LearnerEvent[] = [events.answer(produce, true, 1), events.presented(understand), events.answer(understand, true, 1)];
    const state = replay(log);
    expect(state.gates[produce.gate.target]?.production).toHaveLength(1);
    expect(state.gates[produce.gate.target]?.understanding).toHaveLength(1);
    expect(learnedOf(state, produce.gate.target)).toBe(true);
    // Its sentences are not seen: they stay in the pool for later gates.
    expect(state.gateSentences[produce.item]).toBeUndefined();
    expect(state.gateSentences[understand.item]).toBeUndefined();
  });

  it("missed or skipped, keeps nothing: no wait, nothing bumped, the sentence fresh", () => {
    const missed = { ...events.answer(produce, false, 1) } as LearnerEvent;
    if (missed.type !== "answer_submitted") throw new Error("not an answer");
    const state = replay([{ ...missed, outcome: { ...missed.outcome, gate: { tested: false, others: ["lexeme:x"] } } }]);
    expect(state.gates[produce.gate.target]).toBeUndefined();
    expect(state.suspended["lexeme:x"]).toBeUndefined();
    expect(state.gateSentences[produce.item]).toBeUndefined();
  });

  it("is logged as placement's: a gate a session offers is not", () => {
    const e = events.answer(produce, true, 1);
    expect(e.type === "answer_submitted" && e.exercise.gate?.placement).toBe(true);
    const offered = events.answer({ ...produce, gate: { ...produce.gate, placement: undefined } }, true, 1);
    expect(offered.type === "answer_submitted" && "placement" in (offered.exercise.gate ?? {})).toBe(false);
    // A session's gate passed is the sentence used up, as before.
    expect(replay([offered]).gateSentences[produce.item]?.answered).toBeDefined();
  });
});
