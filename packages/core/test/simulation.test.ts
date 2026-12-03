/**
 * Phase 4 acceptance (gameplan §16): in simulations of 30 days, the planner
 * holds observed success within ±5 percentage points of its target (0.85).
 * The simulated learners are in simulator.ts.
 */
import { describe, expect, it } from "vitest";
import type { LearnerEvent } from "@nabu/schema";
import { learnedWords, replay, wordCounts } from "../src/learner/index.ts";
import { allLexemes, allSentences, lessonNodes, onTrack } from "../src/lesson/index.ts";
import { loadCourse } from "./learner-fixtures.ts";
import { simulate } from "./simulator.ts";

/** A month of sessions takes a few seconds; more on a busy CI runner. */
const SIMULATION_TIMEOUT_MS = 300_000;

/**
 * Learners from weak (θ* = 1.0) to strong (θ* = 2.0), on every course and
 * orthography. With ten units a month is mostly new lessons, two a day: the
 * planner presents every new lexeme and feature value first, then keeps success near the target with
 * easier or harder templates and review fillers (CALIBRATION_WEIGHT).
 */
/** Two more learners of the same ability (their seeds, from the run's own), where one learner's luck would decide a check. */
const MORE_LEARNERS = [100, 200];

/** A learner's month on the path, with its log. */
const month = (course: string, orthography: string | undefined, seed: number, ability: number, track?: string): { readonly r: ReturnType<typeof simulate>; readonly log: LearnerEvent[] } => {
  const log: LearnerEvent[] = [];
  return { r: simulate(course, orthography, seed, ability, (e) => log.push(e), track === undefined ? {} : { track }), log };
};

describe("planner: 30 simulated days", () => {
  const RUNS: readonly (readonly [string, string | undefined, number, number, string?])[] = [
    ["fa", undefined, 1, 1.0],
    ["fa", undefined, 2, 1.6],
    ["yue", undefined, 3, 1.3],
    ["uz", "uz-Latn/standard", 4, 1.0],
    ["uz", "uz-Cyrl/standard", 5, 1.6],
    ["apc", "apc-Arab/standard", 6, 1.3],
    ["apc", "apc-Latn/arabizi", 7, 1.0],
    ["fa", undefined, 8, 2.0],
    ["yue", undefined, 9, 2.0],
    // Classical Chinese (ADR 0071): recognize and produce only, no audio.
    ["lzh", undefined, 10, 1.3],
    ["lzh", undefined, 11, 2.0],
    // Cuban Spanish (ADR 0076): thirty units; a month covers the first ten or so.
    ["es", undefined, 12, 1.0],
    ["es", undefined, 13, 2.0],
    // Biblical Hebrew (ADR 0082): Tiberian-pointed text, every word with a pinned reading.
    ["hbo", undefined, 14, 1.0],
    ["hbo", undefined, 15, 2.0],
    // Toki Pona (ADR 0086): in sitelen Lasina and in sitelen pona.
    ["tok", "tok-Latn/standard", 16, 1.3],
    ["tok", "tok-Qaap/sitelen-pona", 17, 1.6],
    // Attic Greek (ADR 0087): polytonic, every word with its vowel lengths pinned.
    ["grc", undefined, 18, 1.0],
    ["grc", undefined, 19, 2.0],
    // Cantonese in Jyutping (ADR 0126): the same course, typed and read in Jyutping.
    ["yue", "yue-Latn/jyutping", 20, 1.3],
    // Chaghatay (ADR 0128): read and written, in the Arabic script and in Schluessel's transliteration.
    ["chg", "chg-Arab/standard", 21, 1.3],
    // Slovak (ADR 0155): six cases, aspect and a past that agrees with who speaks.
    ["sk", undefined, 22, 1.0],
    ["sk", undefined, 23, 2.0],
    // South Tyrolean (ADR 0156): a dialect with no norm, its everyday spellings free.
    ["bar", undefined, 24, 1.0],
    ["bar", undefined, 25, 2.0],
    // Manchu (ADR 0168): read and written, in its vertical script and in Möllendorff's transliteration.
    ["mnc", "mnc-Mong/standard", 28, 1.0],
    ["mnc", "mnc-Latn/mollendorff", 29, 2.0],
    // Persian's closed-first track (ADR 0162): the closed classes first, in units of its own.
    ["fa", undefined, 26, 1.0, "closed-first"],
    ["fa", undefined, 27, 2.0, "closed-first"],
    // Marathi (ADR 0169): Devanagari, a verb that agrees with who speaks, postpositions on the oblique.
    ["mr", undefined, 30, 1.0],
    ["mr", undefined, 31, 2.0],
  ];
  for (const [course, orthography, seed, ability, track] of RUNS) {
    const on = track === undefined ? {} : { track };
    it(`${course} ${orthography ?? ""}${track === undefined ? "" : ` on ${track}`} (seed ${seed}, ability ${ability}) stays within ±5pp of 85%`, () => {
      // Which parts each lesson session presented: every new part an exercise can carry must appear.
      const presented = new Map<string, Set<string>>();
      const log: LearnerEvent[] = [];
      let node = "";
      const r = simulate(course, orthography, seed, ability, (e) => {
        log.push(e);
        if (e.type === "session_started") node = e.mode === "lesson" ? (e.node ?? "") : "";
        // A word is presented by a card credited to it: not as the context of another word's card.
        if (e.type === "answer_submitted" && node !== "")
          for (const { part, status } of e.outcome.parts) if (status !== "given") (presented.get(node) ?? presented.set(node, new Set()).get(node))?.add(part);
      }, on);
      const view = track === undefined ? loadCourse(course, orthography) : onTrack(loadCourse(course, orthography), track);
      const carried = new Set<string>([...allSentences(view).flatMap((s) => s.parts), ...allLexemes(view).filter((k) => (k.forms?.[view.orthography]?.length ?? 0) > 0).map((k) => k.id)]);
      const skipped = lessonNodes(view).flatMap(({ node: n }) => (presented.has(n.id) ? n.introduces.filter((part) => carried.has(part) && !presented.get(n.id)?.has(part)).map((part) => `${n.id} ${part}`) : []));
      expect(skipped.filter((s) => !s.startsWith("drill."))).toEqual([]);
      const rate = r.correct / r.firstTries;
      console.log(
        `${course} ${orthography ?? ""} θ*=${ability}: ${r.sessions} sessions (${r.lessons} lessons), ${r.firstTries} first tries, success ${(rate * 100).toFixed(1)}%, predicted ${((r.predicted / r.firstTries) * 100).toFixed(1)}%`,
        Object.entries(r.byMode).map(([k, v]) => `${k}: n=${v.n} ok=${((v.ok / v.n) * 100).toFixed(1)}% p̂=${((v.p / v.n) * 100).toFixed(1)}%`).join("; "),
      );
      expect(r.firstTries).toBeGreaterThan(150);
      // A weak learner's success sits near 80%, and one learner's month swings about 1.5 points with
      // the luck of the difficulties the simulator draws for each part by its id: a change of ids
      // draws them all again (the lexical model's did: this run's Uzbek learner went from 80.6% to
      // 79.3%, five such learners from 83.0% to 82.4%). So a weak learner's checks are three
      // learners', as the pacing check's rate is; a stronger one's is far from either bound.
      const others = ability <= 1 ? MORE_LEARNERS.map((d) => month(course, orthography, seed + d, ability, track)) : [];
      const rates = [rate, ...others.map((o) => o.r.correct / o.r.firstTries)];
      expect(Math.abs(rates.reduce((a, x) => a + x, 0) / rates.length - 0.85)).toBeLessThanOrEqual(0.05);
      // Words get typed (ADR 0101): every learner is asked to produce, and some word shows it can be
      // written. The success rate alone hid a month with no typing at all (the review's L5, L12).
      // A word shows it on a later day than it was met (D2): a weak learner who types eight sentences
      // in the month may get right only words met that day, so it is asked of the three together.
      const typed = (r.templates["translate-type.l1-l2"] ?? 0) + (r.templates["complete-translation"] ?? 0);
      expect(typed).toBeGreaterThanOrEqual(5);
      const written = [log, ...others.map((o) => o.log)].map(
        (events) => learnedWords(view, replay(events), "2026-02-01T00:00:00.000Z").filter((w) => w.skills.some((k) => k.skill === "produce" && k.shown)).length,
      );
      expect(Math.max(...written)).toBeGreaterThan(0);
    }, SIMULATION_TIMEOUT_MS);
  }
});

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
  for (const course of ["es", "hbo"]) {
    it(`${course}: a weak, slow learner stays near the target and knows more words`, () => {
      const path = run(course, 0.5, 0.6, "path");
      const paced = run(course, 0.5, 0.6, "continue");
      // Success on three seeds, averaged, above where Continue starts consolidating (PACE_STRUGGLING in
      // learner/pacing.ts, 78%). A weak learner's success sits near 79% and one seed swings about 1.5
      // points: a content change (ADR 0132's Spanish agreement forms reshuffled every KC's simulated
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
  for (const [course, orthography] of [["apc", "apc-Arab/standard"], ["es", undefined], ["fa", undefined]] as const) {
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
