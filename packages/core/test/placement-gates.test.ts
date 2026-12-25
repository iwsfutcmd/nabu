/**
 * Placement from gate pools (ADR 0185, amended 2026-12-23): where a unit's targets have gate sentences, its placement
 * block probes with them, once each, with no hint. Their answers count as any gate's (the owner, #602), so the test
 * asks only sentences new to the learner, and none that could leave a target without one, however it is answered.
 */
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { LearnerEvent } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { placementTest } from "../src/learner/placement.ts";
import { gateReserve } from "../src/learner/gate.ts";
import { emptyLearnerState, learnedOf, replay } from "../src/learner/index.ts";
import { gateSentences, onTrack, runTest, seededRng, type CourseView, type GateProduce, type GateUnderstand } from "../src/lesson/index.ts";
import { eventFactory, loadCourse } from "./learner-fixtures.ts";

const course = onTrack(loadCourse("chg", "chg-Arab/standard"), "closed-first");
const test = placementTest(course, 4).test;
const gates = test.blocks.flatMap((b) => b.exercises).filter((ex): ex is GateProduce | GateUnderstand => ex.template === "gate-produce" || ex.template === "gate-understand");

describe("a placement test on a track with gate pools", () => {
  it("probes with gate sentences, in both directions and with no hint", () => {
    expect(gateSentences(course).length).toBeGreaterThan(0);
    expect(gates.length).toBeGreaterThan(0);
    expect(new Set(gates.map((g) => g.template))).toEqual(new Set(["gate-produce", "gate-understand"]));
    for (const g of gates) expect("hint" in g && g.hint !== undefined).toBe(false);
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
    // Its sentences are used up, as a session's are.
    expect(state.gateSentences[produce.item]?.answered).toBeDefined();
    expect(state.gateSentences[understand.item]?.answered).toBeDefined();
  });

  it("missed, waits and bumps as a session's does; a production gate's sentence may come back", () => {
    const missed = events.answer(produce, false, 1);
    if (missed.type !== "answer_submitted") throw new Error("not an answer");
    const state = replay([{ ...missed, outcome: { ...missed.outcome, gate: { tested: true, others: ["lexeme:x"] } } }]);
    expect(state.gates[produce.gate.target]?.missed).toBeDefined();
    expect(state.suspended["lexeme:x"]).toBe(0);
    expect(state.gateSentences[produce.item]).toMatchObject({ tried: missed.localDate });
    expect(state.gateSentences[produce.item]?.shown).toBeUndefined();
  });

  it("logged before 2026-12-23 (marked as placement's), keeps the rule it was taken under: a pass counts, nothing else", () => {
    const old = (correct: boolean): LearnerEvent => {
      const e = events.answer(produce, correct, 1);
      if (e.type !== "answer_submitted" || e.exercise.gate === undefined) throw new Error("not a gate");
      expect("placement" in e.exercise.gate).toBe(false);
      return { ...e, exercise: { ...e.exercise, gate: { ...e.exercise.gate, placement: true } } };
    };
    expect(replay([old(true)]).gates[produce.gate.target]?.production).toHaveLength(1);
    expect(replay([old(true)]).gateSentences[produce.item]).toBeUndefined();
    expect(replay([old(false)]).gates[produce.gate.target]).toBeUndefined();
    expect(replay([old(false)]).gateSentences[produce.item]).toBeUndefined();
  });
});

const ROOT = resolve(import.meta.dirname, "../../..");
const index = JSON.parse(readFileSync(join(ROOT, "apps/web/public/bundles/index.json"), "utf8")) as { courses: readonly { id: string; orthographies: readonly string[] }[] };
/** Every track whose bundle ships gate sentences. */
const POOLS = index.courses.flatMap(({ id, orthographies }) => {
  const whole = loadCourse(id, orthographies[0]);
  return [undefined, ...(whole.tracks ?? []).map((t) => t.id)].flatMap((track) => {
    const view = track === undefined ? whole : onTrack(whole, track);
    return gateSentences(view).length === 0 ? [] : [{ label: `${id}${track === undefined ? "" : `/${track}`}`, view }];
  });
});

describe.each(POOLS)("placement on $label", ({ view }: { view: CourseView }) => {
  // Passes no sharing-out of the sentences left can give.
  const unserved = (state: ReturnType<typeof replay>): number => {
    const { graph, owner } = gateReserve(view, state);
    return graph.slots.length - owner.size;
  };

  it("leaves every target a sentence the pool had for it, however it is answered, and asks no gate sentence twice over three tests", () => {
    const before = unserved(emptyLearnerState());
    // The share of questions answered right: all, none, and between.
    for (const [trial, share] of [1, 0, 0.8, 0.5].entries()) {
      const rng = seededRng(100 + trial);
      const log: LearnerEvent[] = [];
      const answered = new Set<string>();
      for (const sitting of [1, 2, 3]) {
        const state = replay(log);
        const { test: taken } = placementTest(view, 10 * trial + sitting, new Set(), state);
        const events = eventFactory(view, "b");
        events.at(`2026-0${sitting}-01T09:00:00.000Z`);
        const firstTry = new Map<string, boolean>();
        for (let run = runTest(taken, firstTry); !run.done; run = runTest(taken, firstTry))
          for (const ex of run.next) {
            const right = rng.next() < share;
            firstTry.set(ex.id, right);
            if (ex.template !== "gate-produce" && ex.template !== "gate-understand") continue;
            expect(answered.has(ex.item), ex.item).toBe(false);
            if (right) answered.add(ex.item);
            // The factory numbers its events afresh: ids of their own for each sitting.
            for (const e of [events.presented(ex), events.answer(ex, right, 1)]) log.push({ ...e, id: `0000000${sitting}${e.id.slice(8)}` });
          }
        expect(unserved(replay(log)), `share ${share}, sitting ${sitting}`).toBeLessThanOrEqual(before);
      }
    }
  });
});
