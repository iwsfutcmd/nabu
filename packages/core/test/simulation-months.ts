/**
 * Phase 4 acceptance (gameplan §16): in simulations of 30 days, the planner holds observed success
 * within ±5 percentage points of its target (0.85). The simulated learners are in simulator.ts.
 * The runs are split over simulation*.test.ts by course, so that Vitest runs them side by side (a
 * file's tests run one after another); each file lists its own.
 */
import { describe, expect, it } from "vitest";
import type { LearnerEvent } from "@nabu/schema";
import { learnedWords, replay } from "../src/learner/index.ts";
import { allLexemes, allSentences, lessonNodes, onTrack } from "../src/lesson/index.ts";
import { loadCourse } from "./learner-fixtures.ts";
import { simulate } from "./simulator.ts";

/**
 * Every learner's month, or those `describeMonths` runs on every push. CI runs the full set nightly
 * (NABU_FULL_SIMULATION=1, .github/workflows/ci.yml); run it yourself before re-tuning CALIBRATION_WEIGHT
 * or the pace.
 */
export const FULL_SIMULATION = process.env["NABU_FULL_SIMULATION"] === "1";

/** A month of sessions takes a few seconds; more on a busy CI runner. */
export const SIMULATION_TIMEOUT_MS = 300_000;

/** A learner's month: course, orthography, seed, ability (θ*) and, off the main track, the track. */
export type MonthRun = readonly [string, string | undefined, number, number, string?];

/**
 * Four more learners of the run's ability (their seeds from the run's own), where one learner's luck would decide a
 * check: their true abilities stand at the quartiles' midpoints of the learners' spread (the normal's 12.5th, 37.5th,
 * 62.5th and 87.5th percentiles, in standard deviations), so their mean is that of learners of the nominal ability.
 */
const MORE_LEARNERS: readonly { readonly seed: number; readonly spread: number }[] = [
  { seed: 100, spread: -1.1503 },
  { seed: 200, spread: -0.3186 },
  { seed: 300, spread: 0.3186 },
  { seed: 400, spread: 1.1503 },
];

/**
 * Runs known to miss the ±5pp, each with its issue and the least success its four learners may show, so that it
 * gets no worse unnoticed. An entry goes when its issue is settled; none is added to let a change through.
 */
const UNMET: Readonly<Record<string, { readonly floor: number; readonly why: string }>> = {
  // 79.0% over the four learners before #640 and 79.3% with it; the one learner of seed 46 had 81.7%, by luck.
  "yue closed-first": { floor: 0.77, why: "the track is too hard (#641)" },
};

/** A learner's month on the path, with its log. */
const month = (course: string, orthography: string | undefined, seed: number, ability: number, spread: number, track?: string): { readonly r: ReturnType<typeof simulate>; readonly log: LearnerEvent[] } => {
  const log: LearnerEvent[] = [];
  return { r: simulate(course, orthography, seed, ability, (e) => log.push(e), { spread, ...(track === undefined ? {} : { track }) }), log };
};

/**
 * Learners from weak (θ* = 1.0) to strong (θ* = 2.0), on every course and
 * orthography. With ten units a month is mostly new lessons, two a day: the
 * planner presents every new lexeme and feature value first, then keeps success near the target with
 * easier or harder templates and review fillers (CALIBRATION_WEIGHT). `runs` are checked on every push;
 * `nightly` (another, stronger learner of a course `runs` has: far from either bound) only in the full
 * simulation.
 */
export const describeMonths = (runs: readonly MonthRun[], nightly: readonly MonthRun[] = []): void => {
  describe("planner: 30 simulated days", () => {
    for (const run of [...runs, ...nightly]) {
      const [course, orthography, seed, ability, track] = run;
      const on = track === undefined ? {} : { track };
      const unmet = UNMET[`${course} ${track ?? "main"}`];
      it.runIf(FULL_SIMULATION || runs.includes(run))(`${course} ${orthography ?? ""}${track === undefined ? "" : ` on ${track}`} (seed ${seed}, ability ${ability}) ${unmet === undefined ? "stays within ±5pp of 85%" : `stays above ${unmet.floor * 100}%: ${unmet.why}`}`, () => {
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
        // A weak learner's success sits near 80%, and one learner's month swings about 2 points with
        // its luck: its true ability (θ* + 0.2·z, z drawn) and each part's difficulty, drawn as the
        // learner first meets it (a change of ids or of order draws them again: the lexical model's
        // did, this run's Uzbek learner going from 80.6% to 79.3%). So a weak learner's success is
        // checked over four more learners (MORE_LEARNERS) spread evenly about the nominal ability, not
        // drawn; a stronger one's is far from either bound. Of the two lucks the ability drawn weighs
        // most (issue #113: over 16 learners of each closed-first track at θ* 1.0, it and the parts'
        // mean difficulty explain three quarters of the spread, success rising about 6 points a unit
        // of θ). Drawn, hbo's closed-first learners at seeds 43 to 443 had a mean θ of 0.93 and their
        // parts +0.04, and scored 81.7% (seeds 43 and 143: 79.0%, 77.8%): luck, not the track, which
        // at θ 1.0 scores about 82.9%, above apc's (81.5%) and fa's (81.9%) closed-first tracks and
        // below uz's, sk's and es's (83.2–83.6%). Spread evenly they score 83.5%; the lowest weak run
        // is now jv's main track (81.4%, drawn 80.3%; 2026-12-15).
        const others = ability <= 1 || unmet !== undefined ? MORE_LEARNERS.map((m) => month(course, orthography, seed + m.seed, ability, m.spread, track)) : [];
        const rates = others.length > 0 ? others.map((o) => o.r.correct / o.r.firstTries) : [rate];
        if (others.length > 0) console.log(`${course} ${orthography ?? ""} θ*=${ability}, four learners spread evenly: success ${((rates.reduce((a, x) => a + x, 0) / rates.length) * 100).toFixed(2)}% (${rates.map((x) => (x * 100).toFixed(1)).join(", ")})`);
        const mean = rates.reduce((a, x) => a + x, 0) / rates.length;
        if (unmet === undefined) expect(Math.abs(mean - 0.85)).toBeLessThanOrEqual(0.05);
        else expect(mean).toBeGreaterThanOrEqual(unmet.floor);
        // Words get typed (ADR 0101): every learner is asked to produce, and some word shows it can be
        // written. The success rate alone hid a month with no typing at all (the review's L5, L12).
        // A word shows it on a later day than it was met (D2): a weak learner who types eight sentences
        // in the month may get right only words met that day, so it is asked of the five together.
        const typed = (r.templates["translate-type.l1-l2"] ?? 0) + (r.templates["complete-translation"] ?? 0);
        expect(typed).toBeGreaterThanOrEqual(5);
        const written = [log, ...others.map((o) => o.log)].map(
          (events) => learnedWords(view, replay(events), "2026-02-01T00:00:00.000Z").filter((w) => w.skills.some((k) => k.skill === "produce" && k.shown)).length,
        );
        expect(Math.max(...written)).toBeGreaterThan(0);
      }, SIMULATION_TIMEOUT_MS);
    }
  });
};
