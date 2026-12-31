/**
 * The gate (ADR 0173) on every course whose bundle ships gate sentences (#32): its cards show nothing of their
 * answer, a miss is placed on what the gate tests or on the rest, the fold keeps the standings, and a learner who
 * follows the app gets gates. A course joins by shipping gates: no list here. Each track with a pool is
 * simulated until its learner has tried a gate (at most `HORIZON` days); NABU_GATE_DAYS runs every track that
 * many days, for the standings at a given day (`NABU_GATE_DAYS=300 pnpm --filter @nabu/core exec vitest run test/gate.test.ts`).
 * NABU_GATE_PLACED=<file> also walks each closed-first track from a placement halfway into it and appends to the file
 * the days until a gate first tests a part the placement placed (ADR 0180 #282), and how many placed targets the
 * placement's own gate probes left learned (ADR 0185: a gate passed in placement counts as a gate pass).
 */
import { appendFileSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { LearnerEvent } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { gateAlsoOf, gateMissOf } from "../src/learner/credit.ts";
import { gateIndex, learnedOf, openGates, placedParts, readyOf, replay, type LearnerState } from "../src/learner/index.ts";
import { createGrader, gateSentences, gradeExercise, isCorrect, lessonNodes, makeGate, onTrack, solutionOf, promptOf, targetLexeme, type CourseView, type GateProduce } from "../src/lesson/index.ts";
import { graphemes, surfaceOf } from "../src/text/index.ts";
import { loadCourse } from "./learner-fixtures.ts";
import { simulate } from "./simulator.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const index = JSON.parse(readFileSync(join(ROOT, "apps/web/public/bundles/index.json"), "utf8")) as { courses: readonly { id: string; orthographies: readonly string[] }[] };

/** Every (course, track) whose bundle ships gate sentences, in the course's first orthography. */
const POOLS = index.courses.flatMap(({ id, orthographies }) => {
  const orthography = orthographies[0] as string;
  const course = loadCourse(id, orthography);
  const tracks = [undefined, ...(course.tracks ?? []).map((t) => t.id)];
  return tracks.flatMap((track) => {
    const view = track === undefined ? course : onTrack(course, track);
    const kind = course.tracks?.find((t) => t.id === track)?.kind;
    return gateSentences(view).length === 0 ? [] : [{ id, orthography, track, kind, label: `${id}${track === undefined ? "" : `/${track}`}`, view }];
  });
});

describe("gate pools", () => {
  it("include chg and jv (a course joins by shipping gates)", () => {
    const ids = new Set(POOLS.map((p) => p.id));
    expect(ids.has("chg")).toBe(true);
    expect(ids.has("jv")).toBe(true);
  });
});

/**
 * The longest a learner may take to be offered gates: the owner wants the first gate within 14 days on every track
 * (#160). Met since lessons give the nearest gates' skills slots of their own (`GATE.pullSlots`) and cycles are read in
 * course order (ADR 0181, #414), and since those slots stand outside a lesson's review cap, the nearest gate's skills
 * first, an unready bound lexeme's counted (#563): the slowest walk is uz/closed-first's (day 13, seed 41, 2026-12-21;
 * over seeds 1-5 too, no track is later than day 14).
 */
const HORIZON = 14;
/** A placed learner's walk (#282) waits on reviews and later lessons for a placed part: as long as the walks once were. */
const PLACED_HORIZON = 240;
// A walk runs until its learner first tries a gate (within 14 days; once lzh/closed-first's on day 56, some 110 s in CI), so a walk
// has more than the suite's 120 s.
const WALK_TIMEOUT = 300_000;
const FULL = process.env.NABU_GATE_DAYS === undefined ? undefined : Number(process.env.NABU_GATE_DAYS);
/** A gate tried, which the checks below need: the early stop of a CI run. */
const gatesTried = (state: LearnerState): boolean => Object.values(state.gateSentences).some((r) => r.tried !== undefined);

/**
 * A word of the text's own script that no course writes: its first letter four times over. Where the orthography's units
 * are graphemes (spaces do not survive its normalization: lzh), the answer is aligned grapheme by grapheme: there it is
 * as long as the word, each grapheme the one after its first letter (我 → 戒戒 for a word of two), so it shares no
 * letter and shifts nothing.
 */
const nonsense = (course: CourseView, surface: string): string => {
  const first = graphemes(surface)[0] ?? "x";
  if (course.profiles.get(course.orthography)?.unitKind !== "grapheme") return first.repeat(4);
  return String.fromCodePoint((first.codePointAt(0) ?? 0x78) + 1).repeat(graphemes(surface).length);
};

const productionsOf = (course: CourseView): readonly GateProduce[] =>
  gateSentences(course).flatMap(({ sentence }) =>
    (sentence.tests ?? []).flatMap((test) => {
      const card = makeGate(course, sentence, test, "production");
      return card?.template === "gate-produce" ? [card] : [];
    }),
  );

describe.each(POOLS)("gate cards on $label's pool", ({ view: course }) => {
  const grader = createGrader(course);
  const pool = gateSentences(course);
  const productions = productionsOf(course);

  it("are made for every test, in both directions where the sentence can be produced", () => {
    expect(pool.length).toBeGreaterThan(0);
    expect(productions.length).toBeGreaterThan(0);
    for (const { sentence } of pool) for (const test of sentence.tests ?? []) expect(makeGate(course, sentence, test, "understanding") !== undefined, sentence.id).toBe(test.kind !== "phrase");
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
    const typed = (wrong: number): string => card.canonical.tokens.map((t, i) => (i === wrong ? nonsense(course, t.surface) : t.surface)).join("");
    const testedWord = card.tested[0] as number;
    const other = (words.find(({ i }) => i !== testedWord) as { i: number }).i;
    const atTested = gateMissOf(card, gradeExercise(card, { tag: "text", text: typed(testedWord) }, grader), course.profiles);
    expect(atTested?.tested).toBe(true);
    expect(atTested?.others).toEqual([]);
    const elsewhere = gateMissOf(card, gradeExercise(card, { tag: "text", text: typed(other) }, grader), course.profiles);
    expect(elsewhere?.tested).toBe(false);
    expect(elsewhere?.others.length).toBeGreaterThan(0);
    const first = (words[0] as { t: { surface: string } }).t.surface;
    const nothing = gateMissOf(card, gradeExercise(card, { tag: "text", text: `${nonsense(course, first)} ${nonsense(course, first)}${nonsense(course, first)}` }, grader), course.profiles);
    expect(nothing?.tested).toBe(true);
  });

  it("say of a pass's other targets which the answer writes, and place a miss on theirs (#101)", () => {
    const placed = pool.flatMap(({ sentence }) => {
      const tests = sentence.tests ?? [];
      return tests.flatMap((test) => {
        const card = makeGate(course, sentence, test, "production", undefined, tests);
        if (card?.template !== "gate-produce") return [];
        const other = card.gate.also?.find((a) => (a.tested?.length ?? 0) === 1 && a.tested?.[0] !== undefined && !card.tested.includes(a.tested[0]));
        return other === undefined ? [] : [{ card, other }];
      });
    });
    expect(placed.length).toBeGreaterThan(0);
    const { card, other } = placed[0] as (typeof placed)[number];
    expect(card.gate.also?.map((a) => a.target)).not.toContain(card.gate.target);
    const right = gradeExercise(card, { tag: "text", text: surfaceOf(card.canonical) }, grader);
    expect(gateAlsoOf(card, right, course.profiles)).toEqual({ unwritten: [], missed: [] });
    const wrongAt = other.tested?.[0] as number;
    const typed = card.canonical.tokens.map((t, i) => (i === wrongAt ? nonsense(course, t.surface) : t.surface)).join("");
    const miss = gateAlsoOf(card, gradeExercise(card, { tag: "text", text: typed }, grader), course.profiles);
    expect(miss.missed).toContain(other.target);
    expect(gateMissOf(card, gradeExercise(card, { tag: "text", text: typed }, grader), course.profiles)?.tested).toBe(false);
  });
});

describe.each(POOLS)("a learner of $label who follows the app", ({ id, orthography, track, label, view: course }) => {
  it("is offered gates, passes some and keeps the standings in the fold", () => {
    const log: LearnerEvent[] = [];
    const r = simulate(id, orthography, 41, 1.3, (e) => log.push(e), { days: FULL ?? HORIZON, gates: true, ...(FULL === undefined && { until: gatesTried }), ...(track === undefined ? {} : { track }) });
    const state = replay(log);
    const index = gateIndex(course);
    const targets = [...index.targets.keys()];
    const learned = targets.filter((t) => learnedOf(state, t));
    const ready = targets.filter((t) => readyOf(course, state, t));
    const today = (log.at(-1)?.localDate ?? "2026-01-31");
    console.log(
      `${label} gates after ${r.days} days: ${targets.length} targets, ${ready.length} ready, ${learned.length} learned; gate cards ${r.templates["gate-produce"] ?? 0} produce, ${r.templates["gate-understand"] ?? 0} understand; open now ${openGates(course, state, { today }).length}; suspended ${Object.keys(state.suspended).length}`,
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
    // One pass counts for every target the plan found open on the sentence, each where the answer writes it (#101).
    const withAlso = (kind: string, gate: object): LearnerEvent => ({ ...any, exercise: { ...any.exercise, gate: { ...any.exercise.gate!, also: ["x:one", "x:two"] } }, outcome: { ...any.outcome, kind, gate } } as LearnerEvent);
    const direction = any.exercise.gate.direction;
    const passed = replay([withAlso("CORRECT", { tested: false, others: [], alsoUnwritten: ["x:two"] })]).gates;
    expect(passed["x:one"]?.[direction]).toHaveLength(1);
    expect(passed["x:two"]).toBeUndefined();
    expect(passed[any.exercise.gate.target]?.[direction]).toHaveLength(1);
    const missedAlso = replay([withAlso("WRONG", { tested: false, others: [], alsoMissed: ["x:two"] })]).gates;
    expect(missedAlso["x:two"]?.missed).toBeDefined();
    expect(missedAlso["x:one"]).toBeUndefined();
    expect(missedAlso[any.exercise.gate.target]).toBeUndefined();
  }, WALK_TIMEOUT);
});

const PLACED = process.env.NABU_GATE_PLACED;

describe.each(POOLS.filter((p) => p.kind === "closed-first"))("a learner placed halfway into $label (#282)", ({ id, orthography, track, label, view: course }) => {
  it.skipIf(PLACED === undefined || PLACED === "")("reports the days until a gate tests a part the placement placed", () => {
    const units = new Set(lessonNodes(course).map((n) => n.unit.id)).size;
    let placed = new Set<string>();
    const log: LearnerEvent[] = [];
    const onEvent = (e: LearnerEvent): void => {
      log.push(e);
      if (e.type === "session_completed" && e.mode === "placement") placed = new Set(placedParts(course, e.placed ?? []));
    };
    // A gate a session offered on a placed target: its sentence tried since the placement, which the walk takes before its first day.
    const pool = gateIndex(course).pool;
    const tested = (state: LearnerState): readonly string[] =>
      pool.flatMap(({ sentence }) => ((state.gateSentences[sentence.id]?.tried ?? "") < "2026-01-01" ? [] : (sentence.tests ?? []).map((t) => t.target))).filter((t) => placed.has(targetLexeme(t) ?? t));
    const r = simulate(id, orthography, 41, 1.3, onEvent, { days: PLACED_HORIZON, gates: true, placed: Math.floor(units / 2), until: (state) => tested(state).length > 0, ...(track === undefined ? {} : { track }) });
    const state = replay(log);
    const index = gateIndex(course);
    const targets = [...index.targets.keys()].filter((t) => placed.has(targetLexeme(t) ?? t));
    // What the placement itself left (ADR 0185): its gate probes' passes.
    const atPlacement = replay(log.slice(0, log.findIndex((e) => e.type === "session_completed" && e.mode === "placement") + 1));
    const line = {
      track: label,
      units,
      placedParts: placed.size,
      placedTargets: targets.length,
      readyAtEnd: targets.filter((t) => readyOf(course, state, t)).length,
      learnedAtEnd: targets.filter((t) => learnedOf(state, t)).length,
      passedByPlacement: targets.filter((t) => (atPlacement.gates[t]?.production.length ?? 0) + (atPlacement.gates[t]?.understanding.length ?? 0) > 0).length,
      learnedByPlacement: targets.filter((t) => learnedOf(atPlacement, t)).length,
      days: tested(state).length > 0 ? r.days : null,
      anyGate: gatesTried(state),
    };
    console.log(JSON.stringify(line));
    appendFileSync(PLACED as string, `${JSON.stringify(line)}\n`);
    expect(placed.size).toBeGreaterThan(0);
  }, WALK_TIMEOUT);
});
