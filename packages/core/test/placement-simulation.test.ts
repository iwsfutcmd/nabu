/**
 * Where simulated learners place (#277, epic #285): the placement test (ADR 0077) run against learners of known
 * knowledge, on every course and track whose bundle ships, in the course's first orthography. A course joins by
 * shipping: no list here.
 *
 * Learners answer a question right where they know every part it carries, and otherwise guess at the question's
 * chance rate (`chanceOf`). They are:
 *
 * - **first k units**: knows what the first k units introduce. With no guessing the search should place exactly k
 *   (`meets.firstKExact`); it must never place fewer.
 * - **holes**: knows each part with probability 0.85, independently: the knowledge a closed-first track's units
 *   give, which do not imply one another.
 * - **open words**: knows every open part and the closed lexemes of the first two units. A tile question is right
 *   where no distractor tile carries a lexeme of the answer (the content words decide it); a choice rules out one
 *   option by its content words, then guesses.
 * - **guesser**: knows nothing.
 *
 * Each track must meet the bounds #277 names that placement meets on every track (`BOUNDS`): a guesser places
 * nowhere, the holes learner rarely places whole, the open-words learner stops by the first closed unit, and the
 * first-k learner places exactly k. They are properties, not pins (#404): a lesson edit moves the numbers behind
 * them, never a bound that holds. A track that fails one is a placement weakness on that course: make the probes
 * decide what its units teach, or, only where it cannot, list it in `UNMET` with the reason.
 *
 * Half evidenced (`halfEvidenced`: at least half of what a perfect run places appears in a question asked) is a
 * goal, not yet a bound: it holds on some tracks and hovers near half on others, flipping with lesson edits, so it
 * is reported, not asserted. NABU_PLACEMENT_REPORT=<file> writes every track's numbers (questions, evidence,
 * coverage, each learner's spread, `meets`) there.
 *
 * The learners are crude (a question is right only where every part is known), so real learners pass more often.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { chanceOf, decidedParts, GUESS_PASS, placementTest } from "../src/learner/placement.ts";
import { runTest, type AdaptiveTest, type TestBlock } from "../src/lesson/adaptive.ts";
import type { Exercise } from "../src/lesson/exercise.ts";
import { lessonNodes, onTrack, type CourseView } from "../src/lesson/index.ts";
import { seededRng, type Rng } from "../src/lesson/rng.ts";
import { loadCourse } from "./learner-fixtures.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const index = JSON.parse(
  readFileSync(join(ROOT, "apps/web/public/bundles/index.json"), "utf8"),
) as { courses: readonly { id: string; orthographies: readonly string[] }[] };

/** Tests built per track (one a seed) and the trials each learner takes over them. */
const SEEDS = 3;
const TRIALS = 1000;
/** The holes learner's share of parts known. */
const HOLES = 0.85;
/** Units whose closed lexemes the open-words learner knows. */
const OPEN_KNOWS = 2;

const TRACKS = index.courses.flatMap(({ id, orthographies }) => {
  const course = loadCourse(id, orthographies[0]);
  return [undefined, ...(course.tracks ?? []).map((t) => t.id)].map(
    (track) => ({
      label: `${id}${track === undefined ? "" : `/${track}`}`,
      view: track === undefined ? course : onTrack(course, track),
    }),
  );
});

type Learner = (ex: Exercise, rng: Rng) => boolean;

/** Knows the parts `known` says, guessing the rest at the question's chance (scaled by `guess`: 0 never guesses). */
const knower =
  (known: (part: string) => boolean, guess = 1): Learner =>
  (ex, rng) =>
    ex.parts.every(known) || rng.next() < guess * chanceOf(ex);

const lexemesOfTile = (tile: {
  readonly tokens?: readonly unknown[];
}): readonly string[] =>
  (tile.tokens ?? []).flatMap((t) => {
    const token = t as {
      readonly lexeme?: string;
      readonly lexemes?: readonly { readonly lexeme: string }[];
    };
    return [
      ...(token.lexeme === undefined ? [] : [token.lexeme]),
      ...(token.lexemes ?? []).map((l) => l.lexeme),
    ];
  });

interface Spread {
  readonly p10: number;
  readonly median: number;
  readonly p90: number;
  /** Per cent of trials placing out of every unit. */
  readonly whole: number;
}

/**
 * The chance a learner who knows nothing passes a block, guessing each probe at its chance: `need` right and, where
 * the block names production probes, one of them (exact, over right answers so far and whether one was production).
 */
const guessPass = (block: TestBlock, pass: number): number => {
  const n = block.exercises.length;
  const need = Math.min(n, Math.max(1, block.need ?? Math.ceil(pass * n - 1e-9)));
  const produce = new Set(block.produce ?? []);
  // [r][produced]
  let dist: number[][] = [[produce.size === 0 ? 0 : 1, produce.size === 0 ? 1 : 0]];
  for (const ex of block.exercises) {
    const p = chanceOf(ex);
    const next = Array.from({ length: dist.length + 1 }, () => [0, 0]);
    for (const [r, [no, yes]] of dist.map((d, r) => [r, d] as const)) {
      const row = next[r] as number[];
      const up = next[r + 1] as number[];
      row[0] = (row[0] ?? 0) + (no ?? 0) * (1 - p);
      row[1] = (row[1] ?? 0) + (yes ?? 0) * (1 - p);
      if (produce.has(ex.id)) up[1] = (up[1] ?? 0) + ((no ?? 0) + (yes ?? 0)) * p;
      else {
        up[0] = (up[0] ?? 0) + (no ?? 0) * p;
        up[1] = (up[1] ?? 0) + (yes ?? 0) * p;
      }
    }
    dist = next;
  }
  return dist.slice(need).reduce((a, d) => a + (d[1] ?? 0), 0);
};

const measure = (view: CourseView) => {
  const nodes = lessonNodes(view);
  const units = [...new Set(nodes.map((n) => n.unit.id))];
  const closed = new Set(
    view.lexicon.lexemes.filter((l) => l.closed === true).map((l) => l.id),
  );
  const unitOf = new Map<string, number>();
  for (const n of nodes)
    for (const part of n.node.introduces)
      if (!unitOf.has(part)) unitOf.set(part, units.indexOf(n.unit.id));
  /** The unit introducing a part; −1 where no lesson node does (known to every learner). */
  const unit = (part: string): number => unitOf.get(part) ?? -1;
  const tests: readonly AdaptiveTest[] = Array.from(
    { length: SEEDS },
    (_, i) => placementTest(view, 1 + i).test,
  );

  const run = (
    test: AdaptiveTest,
    learner: Learner,
    rng: Rng,
  ): { readonly placed: number; readonly asked: readonly Exercise[] } => {
    const answers = new Map<string, boolean>();
    const asked: Exercise[] = [];
    for (;;) {
      const next = runTest(test, answers);
      if (next.done) return { placed: next.passed + 1, asked };
      for (const ex of next.next) {
        answers.set(ex.id, learner(ex, rng));
        asked.push(ex);
      }
    }
  };
  const spread = (make: (trial: number) => Learner): Spread => {
    const placed = Array.from(
      { length: TRIALS },
      (_, t) =>
        run(tests[t % SEEDS] as AdaptiveTest, make(t), seededRng(1000 + t))
          .placed,
    ).sort((a, b) => a - b);
    const at = (q: number): number =>
      placed[Math.floor(q * (placed.length - 1))] as number;
    return {
      p10: at(0.1),
      median: at(0.5),
      p90: at(0.9),
      whole: Math.round(
        (100 * placed.filter((u) => u === units.length).length) / TRIALS,
      ),
    };
  };
  const share = (a: number, b: number): number =>
    b === 0 ? 1 : Math.round((100 * a) / b) / 100;

  // A perfect run, on the first test: how much it asks, and how much of what it places a question carries.
  const test = tests[0] as AdaptiveTest;
  const perfect = run(test, () => true, seededRng(1));
  const asked = new Set(perfect.asked.flatMap((ex) => ex.parts));
  const placedParts = [...new Set(nodes.flatMap((n) => n.node.introduces))];
  const placedClosed = placedParts.filter((p) => closed.has(p));
  const untouched = units.filter(
    (u) =>
      !nodes.some(
        (n) => n.unit.id === u && n.node.introduces.some((p) => asked.has(p)),
      ),
  );
  // What a block's probes carry of what its unit introduces.
  let introduced = 0;
  let probed = 0;
  let closedIntroduced = 0;
  let closedProbed = 0;
  let decided = 0;
  let closedDecided = 0;
  for (const block of test.blocks) {
    const intro = [
      ...new Set(
        nodes
          .filter((n) => n.unit.id === block.id)
          .flatMap((n) => n.node.introduces),
      ),
    ];
    const carried = new Set(block.exercises.flatMap((ex) => ex.parts));
    introduced += intro.length;
    probed += intro.filter((p) => carried.has(p)).length;
    closedIntroduced += intro.filter((p) => closed.has(p)).length;
    closedProbed += intro.filter((p) => closed.has(p) && carried.has(p)).length;
    // What the probes decide of it (ADR 0180 #280): an answer cannot be right without knowing it.
    const decides = new Set(block.exercises.flatMap(decidedParts));
    decided += intro.filter((p) => decides.has(p)).length;
    closedDecided += intro.filter((p) => closed.has(p) && decides.has(p)).length;
  }

  const openWords: Learner = (ex, rng) => {
    if (ex.parts.every((p) => !closed.has(p) || unit(p) < OPEN_KNOWS))
      return true;
    if ("options" in ex)
      return rng.next() < 1 / Math.max(1, ex.options.length - 1);
    if (!("tiles" in ex)) return false;
    const solution = new Set(ex.solution);
    const answer = new Set(
      ex.solution.flatMap((i) => lexemesOfTile(ex.tiles[i] ?? {})),
    );
    return !ex.tiles.some(
      (tile, i) =>
        !solution.has(i) && lexemesOfTile(tile).some((l) => answer.has(l)),
    );
  };
  const holes = (trial: number): Learner => {
    const rng = seededRng(5000 + trial);
    const knows = new Map<string, boolean>();
    return knower((p) => {
      if (unit(p) < 0) return true;
      if (!knows.has(p)) knows.set(p, rng.next() < HOLES);
      return knows.get(p) as boolean;
    });
  };
  // The first unit after the open-words learner's whose lessons introduce a closed lexeme: they should stop there.
  const firstClosed = units.findIndex(
    (u, i) =>
      i >= OPEN_KNOWS &&
      nodes.some(
        (n) => n.unit.id === u && n.node.introduces.some((p) => closed.has(p)),
      ),
  );
  const openStop = firstClosed < 0 ? units.length : firstClosed;

  const half = Math.floor(units.length / 2);
  const learners = {
    firstTwo: spread(() => knower((p) => unit(p) < 2)),
    firstHalf: spread(() => knower((p) => unit(p) < half)),
    holes: spread(holes),
    openWords: spread(() => openWords),
    guesser: spread(() => knower(() => false)),
  };
  // Knows the first k units and never guesses: placement should place exactly k. More means some block passed
  // on probes that carry nothing its unit introduces.
  const firstK = [0, 2, half].map((k) => ({
    k,
    ...spread(() => knower((p) => unit(p) < k, 0)),
  }));
  const evidence = share(
    placedParts.filter((p) => asked.has(p)).length,
    placedParts.length,
  );
  return {
    units: units.length,
    perfect: {
      questions: perfect.asked.length,
      blocksAsked: test.blocks.flatMap((b, i) =>
        b.exercises.some((ex) => perfect.asked.includes(ex)) ? [i] : [],
      ),
      placed: perfect.placed,
      evidence,
      closedEvidence: share(
        placedClosed.filter((p) => asked.has(p)).length,
        placedClosed.length,
      ),
      untouchedUnits: untouched.length,
    },
    coverage: {
      probed: share(probed, introduced),
      closed: share(closedProbed, closedIntroduced),
      decided: share(decided, introduced),
      closedDecided: share(closedDecided, closedIntroduced),
    },
    templates: Object.fromEntries(
      [
        ...new Set(
          test.blocks.flatMap((b) => b.exercises.map((ex) => ex.template)),
        ),
      ]
        .sort()
        .map((t) => [
          t,
          test.blocks
            .flatMap((b) => b.exercises)
            .filter((ex) => ex.template === t).length,
        ]),
    ),
    learners,
    firstK,
    openStop,
    /** The most often a guesser passes one block of these tests, per cent. */
    guessedBlock: Math.round(1000 * Math.max(0, ...tests.flatMap((t) => t.blocks.map((b) => guessPass(b, t.pass))))) / 10,
    // The bounds #277 sets: false where placement does not meet them yet.
    meets: {
      guesserPlacesNothing:
        learners.guesser.median === 0 && learners.guesser.whole === 0,
      holesRarelyWhole: learners.holes.whole < 2,
      openWordsStop: learners.openWords.p90 <= openStop + 1,
      halfEvidenced: evidence >= 0.5,
      firstKExact: firstK.every(({ k, p90 }) => p90 === k),
    },
  };
};

type Bound = keyof ReturnType<typeof measure>["meets"];

/** #277's bounds that placement meets on every track: each track must keep meeting them. */
const BOUNDS: readonly Bound[] = ["guesserPlacesNothing", "holesRarelyWhole", "openWordsStop", "firstKExact"];

/** Tracks excused from a bound, with the reason (an issue to fix it). None now. */
const UNMET: Readonly<Record<string, Partial<Record<Bound, string>>>> = {};

describe("placement: simulated learners (#277)", () => {
  const results = new Map(
    TRACKS.map(({ label, view }) => [label, measure(view)]),
  );

  it("covers every course and track that ships, closed-first tracks among them", () => {
    expect(TRACKS.length).toBeGreaterThan(index.courses.length);
    expect([...results.keys()].some((l) => l.endsWith("/closed-first"))).toBe(
      true,
    );
  });

  for (const [label, r] of results) {
    describe(label, () => {
      it("places a learner who answers everything right out of every unit", () => {
        expect(r.perfect.placed).toBe(r.units);
      });
      it("never places a learner who knows the first k units, and never guesses, short of k", () => {
        for (const { k, p10 } of r.firstK)
          expect(p10, `k = ${k}`).toBeGreaterThanOrEqual(k);
      });
      it("lets a guesser pass no block one time in twenty (#281)", () => {
        expect(r.guessedBlock).toBeLessThan(100 * GUESS_PASS);
      });
      it("places a guesser nowhere at the median", () => {
        expect(r.learners.guesser.median).toBe(0);
      });
      for (const bound of BOUNDS) {
        const excused = UNMET[label]?.[bound];
        it(`meets #277's bound ${bound}${excused === undefined ? "" : ` (excused: ${excused})`}`, () => {
          if (excused === undefined) expect(r.meets[bound], bound).toBe(true);
          // An excused bound that now holds is stale: take it out of UNMET.
          else expect(r.meets[bound], `${bound} holds now: take ${label} out of UNMET`).toBe(false);
        });
      }
    });
  }

  it("excuses only tracks and bounds that exist", () => {
    for (const [label, bounds] of Object.entries(UNMET)) {
      expect(results.has(label), label).toBe(true);
      for (const bound of Object.keys(bounds)) expect(BOUNDS, `${label}: ${bound}`).toContain(bound);
    }
  });

  it("writes every track's numbers where NABU_PLACEMENT_REPORT says", () => {
    const report = process.env["NABU_PLACEMENT_REPORT"];
    if (report !== undefined && report !== "") writeFileSync(report, `${JSON.stringify(Object.fromEntries(results), null, 2)}\n`);
    expect(results.size).toBe(TRACKS.length);
  });
});
