/**
 * The gate (ADR 0173) on chg's pool: its cards show nothing of their answer, a miss is placed on what the
 * gate tests or on the rest, the fold keeps the standings, and a learner who follows the app gets gates.
 */
import type { LearnerEvent } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { gateMissOf } from "../src/learner/credit.ts";
import { gateIndex, learnedOf, openGates, readyOf, replay } from "../src/learner/index.ts";
import { createGrader, gateSentences, gradeExercise, isCorrect, makeGate, solutionOf, promptOf, type GateProduce } from "../src/lesson/index.ts";
import { surfaceOf } from "../src/text/index.ts";
import { loadCourse } from "./learner-fixtures.ts";
import { simulate } from "./simulator.ts";

const chg = loadCourse("chg", "chg-Arab/standard");
const grader = createGrader(chg);
const pool = gateSentences(chg);
const productions = pool.flatMap(({ sentence }) =>
  (sentence.tests ?? []).flatMap((test) => {
    const card = makeGate(chg, sentence, test, "production");
    return card?.template === "gate-produce" ? [card] : [];
  }),
);

describe("gate cards on chg's pool", () => {
  it("are made for every test, in both directions where the sentence can be produced", () => {
    expect(pool.length).toBeGreaterThan(400);
    expect(productions.length).toBeGreaterThan(400);
    for (const { sentence } of pool) for (const test of sentence.tests ?? []) expect(makeGate(chg, sentence, test, "understanding"), sentence.id).toBeDefined();
  });

  it("find the words a production gate tests", () => {
    const placed = productions.filter((c) => c.tested.length > 0);
    expect(placed.length / productions.length).toBeGreaterThan(0.95);
  });

  it("grade the sentence typed as written right, and show no solution and no prompt after", () => {
    for (const card of productions.slice(0, 120)) {
      const outcome = gradeExercise(card, { tag: "text", text: surfaceOf(card.canonical) }, grader);
      expect(isCorrect(outcome.verdict), card.item).toBe(true);
      expect(outcome.solution).toBeUndefined();
      expect(solutionOf(card)).toBeUndefined();
      expect(promptOf(card)).toBeUndefined();
    }
  });

  it("place a miss on the tested word, or on the rest", () => {
    const card = productions.find((c) => c.tested.length === 1 && c.canonical.tokens.filter((t) => t.kind === "lexical").length >= 2) as GateProduce;
    const words = card.canonical.tokens.map((t, i) => ({ t, i })).filter(({ t }) => t.kind === "lexical");
    const typed = (wrong: number): string => card.canonical.tokens.map((t, i) => (i === wrong ? "قققق" : t.surface)).join("");
    const testedWord = card.tested[0] as number;
    const other = (words.find(({ i }) => i !== testedWord) as { i: number }).i;
    const atTested = gateMissOf(card, gradeExercise(card, { tag: "text", text: typed(testedWord) }, grader), chg.profiles);
    expect(atTested?.tested).toBe(true);
    expect(atTested?.others).toEqual([]);
    const elsewhere = gateMissOf(card, gradeExercise(card, { tag: "text", text: typed(other) }, grader), chg.profiles);
    expect(elsewhere?.tested).toBe(false);
    expect(elsewhere?.others.length).toBeGreaterThan(0);
    const nothing = gateMissOf(card, gradeExercise(card, { tag: "text", text: "قققق ببببب" }, grader), chg.profiles);
    expect(nothing?.tested).toBe(true);
  });
});

describe("a learner who follows the app", () => {
  it("is offered gates, passes some and keeps the standings in the fold", () => {
    const log: LearnerEvent[] = [];
    const r = simulate("chg", "chg-Arab/standard", 41, 1.3, (e) => log.push(e), { days: Number(process.env.NABU_GATE_DAYS ?? 30), gates: true });
    const state = replay(log);
    const index = gateIndex(chg);
    const targets = [...index.targets.keys()];
    const learned = targets.filter((t) => learnedOf(state, t));
    const ready = targets.filter((t) => readyOf(chg, state, t));
    const today = (log.at(-1)?.localDate ?? "2026-01-31");
    console.log(
      `chg gates: ${targets.length} targets, ${ready.length} ready, ${learned.length} learned; gate cards ${r.templates["gate-produce"] ?? 0} produce, ${r.templates["gate-understand"] ?? 0} understand; open now ${openGates(chg, state, { today }).length}; suspended ${Object.keys(state.suspended).length}`,
    );
    expect((r.templates["gate-produce"] ?? 0) + (r.templates["gate-understand"] ?? 0)).toBeGreaterThan(0);
    expect(Object.keys(state.gates).length).toBeGreaterThan(0);
    // Only a pass uses a sentence up (§4): a missed understanding gate's sentence is shown but never answered, so it
    // may come back for understanding; a passed one is answered.
    for (const e of log) {
      if (e.type !== "answer_submitted" || e.exercise.gate === undefined) continue;
      const record = state.gateSentences[e.exercise.item];
      expect(record?.tried, e.exercise.item).toBeDefined();
      if (e.exercise.gate.direction === "understanding") expect(record?.shown).toBeDefined();
      if (e.outcome.kind.startsWith("CORRECT")) expect(record?.answered, e.exercise.item).toBeDefined();
    }
    // An understanding gate passed uses its sentence up; missed, it is shown and never answered.
    const any = log.find((e) => e.type === "answer_submitted" && e.exercise.gate !== undefined);
    if (any?.type !== "answer_submitted" || any.exercise.gate === undefined) throw new Error("no gate answered");
    const understood = (kind: string): LearnerEvent => ({ ...any, exercise: { ...any.exercise, template: "gate-understand", gate: { ...any.exercise.gate!, direction: "understanding" } }, outcome: { ...any.outcome, kind, ...(kind === "WRONG" && { gate: { tested: true, others: [] } }) } } as LearnerEvent);
    const missed = replay([understood("WRONG")]).gateSentences[any.exercise.item];
    expect(missed?.shown).toBeDefined();
    expect(missed?.answered).toBeUndefined();
    expect(replay([understood("CORRECT")]).gateSentences[any.exercise.item]?.answered).toBeDefined();
  });
});
