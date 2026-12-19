/**
 * Adaptive tests (ADR 0077): blocks of questions asked in an order the answers decide. The
 * placement test is one: a block per unit of the path, searched for the first unit the learner
 * does not pass, then stepped through node by node inside that unit.
 *
 * The test is data and `runTest` is a pure function of it and the first-try answers so far, so
 * the player, the shell that records where the learner placed, and the tests all replay it the
 * same way.
 *
 * The search assumes blocks get harder in path order. It gallops (blocks 0, 1, 3, 7, 15, … and
 * the last) until a block is not passed, then bisects between the last block passed and the first
 * not passed. Every block before the last one passed counts as passed. A block passes with `need`
 * right the first time (by default the test's `pass` share) and, where it names production probes
 * (`produce`), one of them right. A block is decided as soon as its outcome is certain, so a learner
 * answers only as many of its questions as it takes.
 *
 * The search takes blocks before the last one passed on trust, which holds only where a path gets harder in order
 * (ADR 0180 #278). Where blocks say what they claim (`covers`) and the test sets `check`, every block the search
 * skipped is confirmed once it ends, first to last: by evidence (right answers so far wrote at least `evidenced` of
 * what it claims) or by a check (its first `check` exercises, all right). The first block failing its check is the
 * first not passed, and the steps run in it. Stopped while confirming, the test places only the blocks confirmed.
 */
import type { Exercise } from "./exercise.ts";

export interface TestStep {
  /** What passing the step places (a lesson node). */
  readonly id: string;
  readonly exercise: Exercise;
}

export interface TestBlock {
  /** The block (a unit). */
  readonly id: string;
  readonly exercises: readonly Exercise[];
  /** What passing the block places (its lesson nodes), with every earlier block's. */
  readonly places: readonly string[];
  /**
   * Asked one at a time, in order, once the search ends on this block (the first not passed),
   * until one is missed. A step whose exercise is one of the block's reuses its answer.
   */
  readonly steps: readonly TestStep[];
  /** The first-try right answers the block needs (ADR 0180 #281); absent: the test's `pass` share of its exercises. */
  readonly need?: number | undefined;
  /** Exercise ids of which one at least must be right for the block to pass (its production probes); absent: none. */
  readonly produce?: readonly string[] | undefined;
  /**
   * What passing the block claims the learner knows (its unit's parts; ADR 0180 #278). A block the search skips counts
   * as passed only where right answers wrote at least the test's `evidenced` share of these, or its check is passed.
   * Absent: a skipped block counts as passed, as before.
   */
  readonly covers?: readonly string[] | undefined;
}

export interface AdaptiveTest {
  readonly blocks: readonly TestBlock[];
  /** The share of a block's exercises that must be right the first time (0.75: three of four). */
  readonly pass: number;
  /** Questions checking a skipped block without evidence: its first `check` exercises, every one right (#278). */
  readonly check?: number | undefined;
  /** The share of a skipped block's `covers` that right answers must write for it to pass unchecked (#278). */
  readonly evidenced?: number | undefined;
}

export interface TestRun {
  /** The exercises to ask next, in order; empty once the test is over. */
  readonly next: readonly Exercise[];
  /** At most this many more exercises after `next`: for the progress bar. */
  readonly later: number;
  /** The index of the last block passed (−1: none). Every earlier block counts as passed. */
  readonly passed: number;
  /** The ids of the steps passed, in order, in the block after `passed`. */
  readonly stepped: readonly string[];
  readonly done: boolean;
}

type Outcome = { readonly tag: "pass" } | { readonly tag: "fail" } | { readonly tag: "open"; readonly rest: readonly Exercise[] };

const outcomeOf = (block: TestBlock, pass: number, answers: ReadonlyMap<string, boolean>): Outcome => {
  const n = block.exercises.length;
  if (n === 0) return { tag: "pass" };
  const need = Math.min(n, Math.max(1, block.need ?? Math.ceil(pass * n - 1e-9)));
  const produce = new Set(block.produce ?? []);
  let right = 0;
  let wrong = 0;
  // A production probe right so far; one right or still to ask.
  let produced = produce.size === 0;
  let producible = produce.size === 0;
  for (const ex of block.exercises) {
    const a = answers.get(ex.id);
    if (a === true) right++;
    else if (a === false) wrong++;
    if (produce.has(ex.id) && a !== false) {
      producible = true;
      if (a === true) produced = true;
    }
  }
  if (right >= need && produced) return { tag: "pass" };
  if (wrong > n - need || !producible) return { tag: "fail" };
  const rest = block.exercises.filter((ex) => !answers.has(ex.id));
  // Enough right but no production yet: only a production probe can decide it.
  return { tag: "open", rest: right >= need ? rest.filter((ex) => produce.has(ex.id)) : rest };
};

/** The galloping probe after the last block passed: 0, 1, 3, 7, 15, …, then the last block. */
const gallop = (lo: number, n: number): number => {
  let g = 0;
  while (g <= lo) g = 2 * g + 1;
  return Math.min(g, n - 1);
};

const log2ceil = (x: number): number => (x <= 1 ? 0 : Math.ceil(Math.log2(x)));

/** Where the test stands after these first-try answers (exercise id → right), and what to ask next. */
export const runTest = (test: AdaptiveTest, answers: ReadonlyMap<string, boolean>): TestRun => {
  const { blocks, pass } = test;
  const n = blocks.length;
  const perBlock = Math.max(0, ...blocks.map((b) => b.exercises.length));
  const perSteps = Math.max(0, ...blocks.map((b) => b.steps.length));
  let lo = -1;
  let hi = n;
  // The blocks the search decided: what they asked was answered, and passed blocks among them need no confirming.
  const searched = new Set<number>();
  const check = test.check ?? 0;
  for (;;) {
    let b: number;
    if (hi === n) {
      if (lo === n - 1) break;
      b = gallop(lo, n);
    } else {
      if (hi - lo <= 1) break;
      b = (lo + hi) >> 1;
    }
    const outcome = outcomeOf(blocks[b] as TestBlock, pass, answers);
    searched.add(b);
    if (outcome.tag === "open") {
      // At most: the rest of the gallop, a bisection of the widest gap it can leave, and the steps.
      let left = 0;
      if (hi === n) {
        for (let g = b; g < n - 1; ) {
          g = gallop(g, n);
          left++;
        }
        left += log2ceil(Math.max(b - lo, Math.ceil((n - 1 - b) / 2)));
      } else {
        left = log2ceil(Math.max(b - lo, hi - b)) - 1;
      }
      // And a check of every block below that the search may skip.
      const checks = check * Math.max(0, Math.min(n, hi) - 1 - searched.size);
      return { next: outcome.rest, later: Math.max(0, left) * perBlock + perSteps + checks, passed: lo, stepped: [], done: false };
    }
    if (outcome.tag === "pass") lo = b;
    else hi = b;
  }
  if (check > 0) {
    // What right answers have written so far: the search's, then each check's as it is passed.
    const written = new Set<string>();
    const write = (ex: Exercise): void => {
      if (answers.get(ex.id) === true) for (const p of ex.parts) written.add(p);
    };
    for (const b of searched) for (const ex of (blocks[b] as TestBlock).exercises) write(ex);
    const share = test.evidenced ?? 0.5;
    const unconfirmed = (from: number): number => {
      let k = 0;
      for (let j = from; j < lo; j++) if (!searched.has(j) && (blocks[j] as TestBlock).covers !== undefined) k++;
      return k;
    };
    for (let i = 0; i < lo; i++) {
      const block = blocks[i] as TestBlock;
      if (searched.has(i) || block.covers === undefined || block.covers.length === 0) continue;
      if (block.covers.filter((p) => written.has(p)).length >= share * block.covers.length) continue;
      const probes = block.exercises.slice(0, check);
      const unanswered = probes.find((ex) => !answers.has(ex.id));
      if (probes.every((ex) => answers.get(ex.id) !== false) && unanswered !== undefined) {
        const left = probes.length - probes.indexOf(unanswered) - 1 + check * unconfirmed(i + 1) + perSteps;
        return { next: [unanswered], later: left, passed: i - 1, stepped: [], done: false };
      }
      if (probes.some((ex) => answers.get(ex.id) === false)) {
        lo = i - 1;
        hi = i;
        break;
      }
      for (const ex of probes) write(ex);
    }
  }
  // Every block passed: nothing to step through.
  if (hi === n) return { next: [], later: 0, passed: lo, stepped: [], done: true };
  const stepped: string[] = [];
  const steps = (blocks[hi] as TestBlock).steps;
  for (const [i, s] of steps.entries()) {
    const a = answers.get(s.exercise.id);
    if (a === undefined) return { next: [s.exercise], later: steps.length - i - 1, passed: lo, stepped, done: false };
    if (!a) break;
    stepped.push(s.id);
  }
  return { next: [], later: 0, passed: lo, stepped, done: true };
};

/** What a test's answers place: every passed block's `places`, then the steps passed after them. */
export const placedBy = (test: AdaptiveTest, answers: ReadonlyMap<string, boolean>): readonly string[] => {
  const run = runTest(test, answers);
  return [...test.blocks.slice(0, run.passed + 1).flatMap((b) => b.places), ...run.stepped];
};
