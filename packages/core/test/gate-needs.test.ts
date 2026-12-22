/**
 * The gates nearest to opening and the skills they wait on (issue #160, `nearestGates`, `gateNeeds`): none before
 * any node is done; after a short walk at most `GATE.pull` targets, one sentence each, nearest first, on a node the
 * learner has done, waiting only on skills not yet shown; a target learned, waiting after a miss or on a bumped part
 * is left out, and the next nearest takes its place.
 */
import type { LearnerEvent } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { GATE } from "../src/learner/gate-settings.ts";
import { creditedKeys } from "../src/learner/due.ts";
import { cardKey, emptyLearnerState, gateIndex, gateNeeds, knownPart, learnedOf, nearestGates, PACE, plan, readyOf, replay, skillsAsked, type LearnerState, type NearGate } from "../src/learner/index.ts";
import { lessonNodes, onTrack, targetLexeme } from "../src/lesson/index.ts";
import { loadCourse } from "./learner-fixtures.ts";
import { simulate } from "./simulator.ts";

describe("nearestGates", () => {
  const course = onTrack(loadCourse("jv", undefined), "closed-first");
  const log: LearnerEvent[] = [];
  simulate("jv", undefined, 41, 1.3, (e) => log.push(e), { days: 7, gates: true, track: "closed-first" });
  const state = replay(log);
  const today = log.at(-1)?.localDate ?? "2026-01-07";
  const near = nearestGates(course, state, { today });
  const pool = new Map(gateIndex(course).pool.map((g) => [g.sentence.id, g.sentence]));

  it("asks nothing of a learner who has done no node", () => {
    expect(nearestGates(course, emptyLearnerState(), { today: "2026-01-01" })).toEqual([]);
    expect(gateNeeds(course, emptyLearnerState(), { today: "2026-01-01" }).size).toBe(0);
  });

  it("names at most GATE.pull targets, each once, nearest first", () => {
    // This walk is chosen to have more near targets than it takes, so the cut-off is exercised.
    expect(near.length).toBe(GATE.pull);
    expect(new Set(near.map((n) => n.target)).size).toBe(near.length);
    for (let i = 1; i < near.length; i++) expect((near[i] as (typeof near)[number]).keys.length).toBeGreaterThanOrEqual((near[i - 1] as (typeof near)[number]).keys.length);
  });

  it("puts each on a gate sentence that tests it, on a node done, waiting only on skills not shown", () => {
    const done = new Set(state.completedNodes);
    for (const n of near) {
      const sentence = pool.get(n.sentence);
      expect(sentence, n.sentence).toBeDefined();
      expect(sentence?.tests?.some((t) => t.target === n.target), n.target).toBe(true);
      expect(done.has(sentence?.node as string), n.sentence).toBe(true);
      expect(n.keys.length).toBeGreaterThan(0);
      for (const k of n.keys) expect(state.shown[k], k).toBeUndefined();
    }
  });

  it("counts the skills of another target its sentence lets stand at ready, where that target is a lexeme's own", () => {
    // Such a target is ready once its lexeme is known: its skills stand between the gate and opening as the rest do.
    const index = gateIndex(course);
    const asked = skillsAsked(course);
    let cases = 0;
    for (const n of near) {
      const sentence = pool.get(n.sentence);
      const test = sentence?.tests?.find((t) => t.target === n.target);
      for (const { atom } of sentence?.atoms ?? []) {
        if (atom === n.target || learnedOf(state, atom) || readyOf(course, state, atom)) continue;
        expect(test?.ready ?? [], `${n.sentence} ${atom}`).toContain(atom);
        const kind = index.targets.get(atom);
        expect(kind === "closed" || kind === "own", `${n.sentence} ${atom}`).toBe(true);
        const lexeme = targetLexeme(atom) as string;
        expect(knownPart(course, state, lexeme)).toBe(false);
        cases++;
        for (const skill of asked(lexeme)) {
          const k = cardKey(lexeme, skill, course.orthography);
          if (state.shown[k] === undefined) expect(n.keys, `${n.sentence} ${k}`).toContain(k);
        }
      }
    }
    // This walk has such targets (seed 41, day 7), so the check is exercised.
    expect(cases).toBeGreaterThan(0);
  });

  it("has a lesson planned with the gates give its skills a card (GATE.pullSlots)", () => {
    const node = lessonNodes(course).find((n) => !state.completedNodes.includes(n.node.id))?.node.id as string;
    const needs = gateNeeds(course, state, { today });
    const next = plan(course, state, { mode: "lesson", node }, { now: `${today}T12:00:00.000Z`, today, seed: 7, gates: true });
    // Skills of words met today wait for a later day (ADR 0100): only the rest can be shown now.
    const showable = [...needs].filter((k) => state.missed[k] !== today);
    expect(showable.length).toBeGreaterThan(0);
    expect(next.exercises.some((ex) => creditedKeys(course, ex).some((k) => showable.includes(k)))).toBe(true);
  });

  it("is what gateNeeds asks for", () => {
    expect(gateNeeds(course, state, { today })).toEqual(new Set(near.flatMap((n) => n.keys)));
  });

  const without = (changed: LearnerState): readonly string[] => nearestGates(course, changed, { today }).map((n) => n.target);
  const first = near[0] as (typeof near)[number];

  it("leaves out a target learned", () => {
    const passes = Array.from({ length: GATE.passes }, () => today);
    expect(without({ ...state, gates: { ...state.gates, [first.target]: { production: passes, understanding: passes } } })).not.toContain(first.target);
  });

  it("leaves out a target waiting after a miss today, and takes the next nearest", () => {
    expect(PACE.steady.gateRetry).toBeGreaterThan(0);
    const record = state.gates[first.target] ?? { production: [], understanding: [] };
    const targets = without({ ...state, gates: { ...state.gates, [first.target]: { ...record, missed: { date: today, at: `${today}T23:59:59Z` } } } });
    expect(targets).not.toContain(first.target);
    expect(targets).toEqual(expect.arrayContaining(near.slice(1).map((n) => n.target)));
  });

  it("leaves out a sentence with a part a gate bumped", () => {
    const sentence = pool.get(first.sentence);
    const part = sentence?.parts[0] as string;
    const changed = nearestGates(course, { ...state, suspended: { ...state.suspended, [part]: 0 } }, { today });
    expect(changed.map((n) => n.sentence)).not.toContain(first.sentence);
    for (const n of changed) expect(pool.get(n.sentence)?.parts, n.sentence).not.toContain(part);
  });
});

describe("nearestGates on a sentence resting on a bound lexeme not ready yet (#563)", () => {
  // mr's closed-first track on day 3 (seed 41): every gate rests on the present (lexeme:prs), which waits on being
  // produced. Left out, no gate was near and none opened for weeks; its skills count as the words' do.
  const course = onTrack(loadCourse("mr", "mr-Deva/standard"), "closed-first");
  const log: LearnerEvent[] = [];
  simulate("mr", "mr-Deva/standard", 41, 1.3, (e) => log.push(e), { days: 3, gates: true, track: "closed-first" });
  const state = replay(log);
  const today = log.at(-1)?.localDate ?? "2026-01-03";

  it("counts its skills with the rest", () => {
    const index = gateIndex(course);
    const asked = skillsAsked(course);
    const pool = new Map(index.pool.map((g) => [g.sentence.id, g.sentence]));
    let cases = 0;
    for (const n of nearestGates(course, state, { today })) {
      for (const { atom } of pool.get(n.sentence)?.atoms ?? []) {
        const kind = index.targets.get(atom);
        const lexeme = targetLexeme(atom);
        if (kind === "closed" || kind === "own" || lexeme === undefined || readyOf(course, state, atom)) continue;
        cases++;
        const lacking = asked(lexeme).map((skill) => cardKey(lexeme, skill, course.orthography)).filter((k) => state.shown[k] === undefined);
        expect(lacking.length, atom).toBeGreaterThan(0);
        for (const k of lacking) expect(n.keys, `${n.sentence} ${k}`).toContain(k);
      }
    }
    expect(cases).toBeGreaterThan(0);
  });
});

describe("nearestGates on a target several sentences could open", () => {
  // fa's main track on day 6 (seed 41): lexeme:kist is near on three sentences at once; one opening is enough.
  const course = loadCourse("fa", undefined);
  const log: LearnerEvent[] = [];
  simulate("fa", undefined, 41, 1.3, (e) => log.push(e), { days: 6, gates: true });
  const state = replay(log);
  const near = nearestGates(course, state, { today: log.at(-1)?.localDate ?? "2026-01-06" });

  it("takes the target once", () => {
    expect(near.map((n) => n.target)).toContain("lexeme:kist");
    expect(new Set(near.map((n) => n.target)).size).toBe(near.length);
  });
});

describe("nearestGates on a target that can open now", () => {
  // fa's main track on day 6 (seed 41): lexeme:kist is near on three sentences. Once the one taken waits on no
  // skill, that gate can open as it stands, and the target is asked of neither other sentence.
  const course = loadCourse("fa", undefined);
  const log: LearnerEvent[] = [];
  simulate("fa", undefined, 41, 1.3, (e) => log.push(e), { days: 6, gates: true });
  const state = replay(log);
  const today = log.at(-1)?.localDate ?? "2026-01-06";
  const kist = nearestGates(course, state, { today }).find((n) => n.target === "lexeme:kist") as NearGate;

  it("is left out", () => {
    expect(kist).toBeDefined();
    const shown = Object.fromEntries(kist.keys.map((k) => [k, today]));
    const after = nearestGates(course, { ...state, shown: { ...state.shown, ...shown } }, { today });
    expect(after.map((n) => n.target)).not.toContain("lexeme:kist");
  });
});
