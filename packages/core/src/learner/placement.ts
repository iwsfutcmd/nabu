/**
 * Placement (gameplan §9.5; ADR 0039, adaptive since ADR 0077). A test that finds how far into
 * the path a learner already is, in a few dozen questions however long the course.
 *
 * - **A block per unit**: probes from the unit's lesson sentences, alternating production and
 *   recognition, chosen to cover what the unit introduces (#279, ADR 0180): each probe the one deciding
 *   most of the unit's parts no probe has decided yet (`decidedParts`, #280), closed-class lexemes
 *   counting double: fill-ins, typed gaps and tiles with rival forms of the answer's words. At least four probes, more (up to eight) while some part is left uncovered and a
 *   sentence credits it. A block is passed with three quarters right the first time, or more where a guesser would get
 *   three quarters right one time in twenty (`needOf`, #281), and with one of its production probes right.
 * - **The search** (lesson/adaptive.ts): units 1, 2, 4, 8, 16, … until one is not passed, then
 *   bisection between the last passed and the first not passed. A unit up to the last one passed
 *   counts as known, its lessons and its story, where right answers wrote half of what it introduces
 *   or it passes a check of two probes (#278); the first failing its check is the first not passed.
 * - **Gate sentences first** (ADR 0185, the owner's rulings of 2026-12-20 on #283): where a unit's targets have gate
 *   sentences (ADR 0173), its block probes with them before any lesson sentence: a production gate on the production
 *   slots, an understanding gate on the others, each sentence once, each asking a target and direction no probe has
 *   asked yet, or the most of what is uncovered. Asked once, with no hint. Its answer counts as any gate's (the owner,
 *   2026-12-22, #602): a pass can finish learning a target, a miss waits, and the sentence is used up. So the test takes
 *   gate sentences from the pool as sessions do (`takeGate`): only ones new to the learner, and none a target still to
 *   pass would be left without. Lesson sentences take the slots left, as elsewhere.
 * - **Inside the first unit not passed**, one production probe per lesson node, in order, until
 *   one is missed: the learner also places out of the nodes before it.
 *
 * Each question is asked once. Which of a node's good probes is asked follows the seed, so a test taken
 * again asks other sentences where the course has them. Production is checked with tiles or a typed gap by default; a course whose
 * learners most need spelling checked (heritage speakers) asks for it typed
 * (`placement: {production: typed}`).
 */
import type { BundleGateTest, BundleSentence } from "@nabu/schema";
import { placedBy, type AdaptiveTest, type TestBlock } from "../lesson/adaptive.ts";
import { lessonNodes, sentencesOf, type LessonNode } from "../lesson/nodes.ts";
import type { CourseView } from "../lesson/course.ts";
import type { Exercise, GateProduce, GateUnderstand, TemplateId } from "../lesson/exercise.ts";
import { seededRng } from "../lesson/rng.ts";
import { SENTENCE_TEMPLATES, type MakeContext } from "../lesson/templates.ts";
import type { TaggedText, Token } from "@nabu/schema";
import { baseIdOf, partIdsOf } from "../lesson/lexemes.ts";
import { askedParts, creditedParts } from "./credit.ts";
import { gateSentences, makeGate } from "../lesson/gate.ts";
import { gateReserve, takeGate, untaken } from "./gate.ts";
import { emptyLearnerState, type LearnerState } from "./state.ts";
import { pathNodes } from "./path.ts";

/** Probe templates, most preferred first. */
const RECOGNIZE: readonly TemplateId[] = ["gap-fill", "choose-translation", "translate-tap.l2-l1"];
const PRODUCE_TILES: readonly TemplateId[] = ["translate-tap.l1-l2", "complete-translation"];
const PRODUCE_TYPED: readonly TemplateId[] = ["translate-type.l1-l2", "complete-translation", "translate-tap.l1-l2"];
/** Gate cards (ADR 0185): a production gate probes production. */
const GATE_PRODUCE: TemplateId = "gate-produce";

/** Probes a block asks at least, and at most while its unit has parts no probe credits yet; the share it needs right. */
export const BLOCK_SIZE = 4;
export const BLOCK_MAX = 8;
export const PASS_SHARE = 0.75;

/** A block a learner who knows nothing would pass by guessing at most this often (ADR 0180 #281). */
export const GUESS_PASS = 0.05;

/**
 * A unit the search skips counts as known only where right answers wrote this share of what it introduces, or its
 * check is passed: its first `CHECK` probes, all right (ADR 0180 #278).
 */
export const EVIDENCED = 0.5;
export const CHECK = 2;

/** Sentences a slot weighs, best first, before it settles on a probe. */
const SCAN = 4;

/** k-permutations of n: the orders an answer of k tiles could be built in from n. */
const orders = (n: number, k: number): number => Array.from({ length: k }, (_, i) => n - i).reduce((a, b) => a * b, 1);

/** The chance of getting a probe right knowing nothing of it: a choice one in its options, tiles one in their orders, typing none. */
export const chanceOf = (ex: Exercise): number => {
  if ("tiles" in ex) return 1 / orders(ex.tiles.length, ex.solution.length);
  if ("options" in ex && ex.options.length > 0) return 1 / ex.options.length;
  return 0;
};

/**
 * The right answers a block of these probes needs (ADR 0180 #281): the `share` of them, or more while a learner who
 * knows nothing, guessing each at its chance (`chanceOf`), would get that many right `GUESS_PASS` of the time or more.
 */
export const needOf = (probes: readonly Exercise[], share: number): number => {
  const n = probes.length;
  // dist[r]: the chance a guesser gets exactly r right (Poisson binomial).
  let dist = [1];
  for (const ex of probes) {
    const p = chanceOf(ex);
    dist = Array.from({ length: dist.length + 1 }, (_, r) => (dist[r] ?? 0) * (1 - p) + (dist[r - 1] ?? 0) * p);
  }
  let need = Math.min(n, Math.max(1, Math.ceil(share * n - 1e-9)));
  const atLeast = (r: number): number => dist.slice(r).reduce((a, b) => a + b, 0);
  while (need < n && atLeast(need) >= GUESS_PASS) need++;
  return need;
};

const wordsOf = (t: TaggedText | undefined): readonly Token[] => (t?.tokens ?? []).filter((k) => k.kind === "lexical");

/**
 * What a probe decides (ADR 0180 #280): the parts an answer cannot get right without knowing them.
 *
 * - A typed translation decides what it credits: nothing is shown.
 * - Tiles in the language taught decide a word only where a distractor is another form of it (another word with its
 *   base): then the parts that tell the two apart. A word whose tile has no rival is given away by the tiles.
 * - A choice of translations, and tiles in the support language, decide nothing of the language taught: their options
 *   differ in what they say, which one known word settles.
 * - A fill-in and a typed gap decide what they ask (`askedParts`).
 */
export const decidedParts = (ex: Exercise): readonly string[] => {
  if (ex.template === "translate-type.l1-l2") return creditedParts(ex);
  if (ex.template === "choose-translation" || ex.template === "translate-tap.l2-l1") return [];
  if (ex.template === "translate-tap.l1-l2") {
    const taught = new Set(ex.parts);
    const solution = new Set(ex.solution);
    const bases = (t: TaggedText | undefined): readonly string[] => wordsOf(t).flatMap((k) => baseIdOf(k) ?? []);
    const ids = (t: TaggedText | undefined): readonly string[] => wordsOf(t).flatMap((k) => partIdsOf(k));
    const distractors = ex.tiles.filter((_, i) => !solution.has(i));
    return [
      ...new Set(
        ex.solution.flatMap((i) => {
          const tile = ex.tiles[i];
          const rivals = distractors.filter((d) => bases(d).some((b) => bases(tile).includes(b)));
          return ids(tile).filter((p) => taught.has(p) && rivals.some((r) => !ids(r).includes(p)));
        }),
      ),
    ];
  }
  return askedParts(ex) ?? creditedParts(ex);
};

type GateDirection = "production" | "understanding";

/** A gate sentence a block may probe with, in one direction: its card, its node and the tests it asks. */
interface GateProbe {
  readonly ex: GateProduce | GateUnderstand;
  readonly n: LessonNode | undefined;
  readonly sentence: BundleSentence;
  readonly direction: GateDirection;
  readonly tests: readonly BundleGateTest[];
}

export interface PlacementTest {
  readonly test: AdaptiveTest;
}

/** The test for a learner in `state` (what gate sentences they have seen; nothing else of it is read). */
export const placementTest = (course: CourseView, seed: number, exclude: ReadonlySet<TemplateId> = new Set(), state: LearnerState = emptyLearnerState()): PlacementTest => {
  const rng = seededRng(seed);
  const produce = course.placement?.production === "typed" ? PRODUCE_TYPED : PRODUCE_TILES;
  const used = new Set<string>();
  // The sentences that use most of what a node introduces probe it best. Those using at least half
  // as much as the best come first, in the seed's order: a learner who takes the test again is asked
  // other sentences where the node has them, never the same ones to learn by heart.
  const rankings = new Map<string, readonly BundleSentence[]>();
  const ranked = ({ unit, node }: LessonNode): readonly BundleSentence[] => {
    const known = rankings.get(node.id);
    if (known !== undefined) return known;
    const score = (s: BundleSentence): number => node.introduces.filter((k) => s.parts.includes(k)).length;
    const sorted = [...sentencesOf(course, unit, node)].sort((a, b) => score(b) - score(a));
    const best = sorted[0] === undefined ? 0 : score(sorted[0]);
    const good = sorted.filter((s) => 2 * score(s) >= best);
    const order = [...rng.shuffle(good), ...sorted.slice(good.length)];
    rankings.set(node.id, order);
    return order;
  };
  const probe = (n: LessonNode, templates: readonly TemplateId[], fresh: boolean): Exercise | undefined => {
    const ctx: MakeContext = { course, rng, introduced: [] };
    const sentences = ranked(n);
    return templates
      .filter((t) => !exclude.has(t))
      .flatMap((t) => sentences.map((s) => SENTENCE_TEMPLATES[t]?.(ctx, s)))
      .find((ex): ex is Exercise => ex !== undefined && (!fresh || !used.has(ex.id)));
  };

  // What a unit's block should ask: the parts its lessons introduce, but zeros (ADR 0159: never asked alone). A
  // closed-class lexeme weighs double: a closed unit is its closed lexemes.
  const lexemes = new Map(course.lexicon.lexemes.map((l) => [l.id, l]));
  const weight = (part: string): number => (lexemes.get(part)?.closed === true ? 2 : 1);
  const byUnit = new Map<string, LessonNode[]>();
  for (const n of lessonNodes(course)) byUnit.set(n.unit.id, [...(byUnit.get(n.unit.id) ?? []), n]);
  const nodeOf = new Map(lessonNodes(course).map((n) => [n.node.id, n]));
  // Each unit's gate sentences (ADR 0185) in each direction they can be asked, with the tests still new to the learner.
  // A card's first test is its target and the rest what a pass also counts for; no hint.
  const cardOf = (sentence: BundleSentence, direction: GateDirection, [test, ...also]: readonly BundleGateTest[]): GateProbe["ex"] | undefined =>
    test === undefined ? undefined : makeGate(course, sentence, test, direction, undefined, also);
  const gateProbes = new Map<string, GateProbe[]>();
  let reserve = gateReserve(course, state);
  for (const { sentence, unit } of gateSentences(course))
    for (const direction of ["production", "understanding"] as const) {
      const tests = untaken(reserve, sentence, direction);
      const ex = cardOf(sentence, direction, tests);
      if (ex === undefined || exclude.has(ex.template)) continue;
      gateProbes.set(unit.id, [...(gateProbes.get(unit.id) ?? []), { ex, n: nodeOf.get(sentence.node), sentence, direction, tests }]);
    }
  const blocks: TestBlock[] = [];
  for (const [unit, nodes] of byUnit) {
    const covers = [...new Set(nodes.flatMap((n) => n.node.introduces).filter((p) => lexemes.get(p)?.zero !== true))];
    const uncovered = new Set(covers);
    const gain = (parts: readonly string[]): number => parts.filter((p) => uncovered.has(p)).reduce((a, p) => a + weight(p), 0);
    // Each sentence once, with the node it is taught at, later nodes first.
    const seen = new Set<string>();
    const pool = [...nodes].reverse().flatMap((n) => ranked(n).flatMap((s) => (seen.has(s.id) ? [] : (seen.add(s.id), [{ s, n }]))));
    const exercises: Exercise[] = [];
    const produced = new Map<string, Exercise>();
    // A sentence is asked once a block: a second card of it would show what the first asks.
    const asked = new Set<string>();
    // Probes made so far, by template and sentence, and for a fill-in or a typed gap by what of the sentence is left
    // uncovered (its focus): a slot weighs again much of what the slot before weighed.
    const cache = new Map<string, Exercise | undefined>();
    const made = (t: TemplateId, s: BundleSentence, ctx: MakeContext): Exercise | undefined => {
      const focused = t === "gap-fill" || t === "complete-translation";
      const key = `${t}\n${s.id}${focused ? `\n${s.parts.filter((p) => uncovered.has(p)).join(" ")}` : ""}`;
      if (!cache.has(key)) cache.set(key, SENTENCE_TEMPLATES[t]?.(ctx, s));
      return cache.get(key);
    };
    // Gate cards first, while one asks a target in a direction no probe of the block has, or decides what is uncovered.
    // In the seed's order, so a test taken again asks other gate sentences where the unit has them.
    const gates = rng.shuffle(gateProbes.get(unit) ?? []);
    const probed = new Set<string>();
    const pairsOf = (g: GateProbe, tests: readonly BundleGateTest[]): readonly string[] => tests.map((t) => `${t.target} ${g.direction}`);
    const gatePick = (production: boolean): GateProbe | undefined => {
      for (const want of [production, !production]) {
        const scored = gates.flatMap((g) => {
          if (asked.has(g.ex.item) || used.has(g.ex.id) || (g.direction === "production") !== want) return [];
          const tests = untaken(reserve, g.sentence, g.direction);
          if (tests.length === 0) return [];
          // Pairs no probe has asked first; with none, what is left uncovered. On a tie, the first in the seed's order.
          const unasked = pairsOf(g, tests).filter((p) => !probed.has(p)).length;
          const score = unasked > 0 ? 1000 * unasked : gain(decidedParts(g.ex));
          return score > 0 ? [{ g, tests, score }] : [];
        });
        // The best the pool can spare.
        for (const { g, tests } of scored.sort((a, b) => b.score - a.score)) {
          const next = takeGate(reserve, g.sentence, g.direction);
          if (next === undefined) continue;
          const ex = tests.length === g.tests.length ? g.ex : cardOf(g.sentence, g.direction, tests);
          if (ex === undefined) continue;
          reserve = next;
          return { ...g, ex, tests };
        }
      }
      return undefined;
    };
    for (let slot = 0; slot < BLOCK_MAX; slot++) {
      const gate = gatePick(slot % 2 === 0);
      if (gate !== undefined) {
        asked.add(gate.ex.item);
        used.add(gate.ex.id);
        exercises.push(gate.ex);
        for (const p of decidedParts(gate.ex)) uncovered.delete(p);
        for (const p of pairsOf(gate, gate.tests)) probed.add(p);
        if (gate.ex.template === GATE_PRODUCE && gate.n !== undefined && !produced.has(gate.n.node.id)) produced.set(gate.n.node.id, gate.ex);
        continue;
      }
      const wanted = slot % 2 === 0 ? produce : RECOGNIZE;
      const other = slot % 2 === 0 ? RECOGNIZE : produce;
      // The sentences carrying most of what is left, best first; those carrying at least half as much as the best in
      // the seed's order, so a test taken again asks other sentences where it can.
      const sorted = [...pool].sort((x, y) => gain(y.s.parts) - gain(x.s.parts));
      const best = sorted[0] === undefined ? 0 : gain(sorted[0].s.parts);
      const good = sorted.filter(({ s }) => 2 * gain(s.parts) >= best);
      const order = [...rng.shuffle(good), ...sorted.slice(good.length)];
      // The probe deciding most of what is left (`decidedParts`), among the first sentences of that order and the slot's
      // templates; a typed gap or a fill-in goes for a part still uncovered (`focus`), tiles bring rival forms (`compete`).
      const ctx: MakeContext = { course, rng, introduced: [], focus: new Set(uncovered), compete: true };
      let pick: { readonly ex: Exercise; readonly n: LessonNode; readonly gain: number } | undefined;
      for (const templates of [wanted, other]) {
        for (const { s, n } of order.filter(({ s }) => !asked.has(s.id)).slice(0, SCAN)) {
          // A probe decides at most what its sentence carries.
          const most = gain(s.parts);
          if (pick !== undefined && most <= pick.gain) continue;
          for (const t of templates) {
            if (exclude.has(t)) continue;
            const ex = made(t, s, ctx);
            if (ex === undefined || used.has(ex.id)) continue;
            const g = gain(decidedParts(ex));
            if (pick === undefined || g > pick.gain) pick = { ex, n, gain: g };
            if (g === most) break;
          }
        }
        if (pick !== undefined && (pick.gain > 0 || uncovered.size === 0)) break;
      }
      if (pick === undefined) break;
      // Past the least, a probe must decide something no probe has.
      if (slot >= BLOCK_SIZE && pick.gain === 0) break;
      asked.add(pick.ex.item);
      used.add(pick.ex.id);
      exercises.push(pick.ex);
      for (const p of decidedParts(pick.ex)) uncovered.delete(p);
      if (produce.includes(pick.ex.template) && !produced.has(pick.n.node.id)) produced.set(pick.n.node.id, pick.ex);
    }
    // One production probe per node, in order: the block's own where it has one, so its answer counts.
    const steps = nodes.flatMap((n) => {
      const ex = produced.get(n.node.id) ?? probe(n, produce, true);
      if (ex === undefined) return [];
      used.add(ex.id);
      return [{ id: n.node.id, exercise: ex }];
    });
    // A unit passed places out of its whole path: its lessons and its story, so the next unit opens.
    const places = pathNodes(course).filter((p) => p.unit.id === unit).map((p) => p.node.id);
    // Enough right that guessing seldom gets there, and one production probe right: a block of choices alone is not
    // passed by ruling options out (ADR 0180 #281).
    const need = needOf(exercises, PASS_SHARE);
    const productions = exercises.filter((ex) => produce.includes(ex.template) || ex.template === GATE_PRODUCE).map((ex) => ex.id);
    if (exercises.length > 0) blocks.push({ id: unit, exercises, places, steps, need, produce: productions, covers });
  }
  return { test: { blocks, pass: PASS_SHARE, check: CHECK, evidenced: EVIDENCED } };
};

/** The lesson nodes a placement test's first-try answers (exercise id → right) place the learner out of. */
export const placementOf = (test: PlacementTest, firstTry: ReadonlyMap<string, boolean>): readonly string[] => placedBy(test.test, firstTry);

/**
 * The parts a placement test's right first-try answers wrote (ADR 0180 #282): its evidence. The fold seeds a placed part
 * it holds with ease, any other placed part as recalled.
 */
export const placementEvidence = (test: PlacementTest, firstTry: ReadonlyMap<string, boolean>): readonly string[] => {
  const asked = new Map(test.test.blocks.flatMap((b) => [...b.exercises, ...b.steps.map((s) => s.exercise)]).map((ex) => [ex.id, ex]));
  return [...new Set([...firstTry].flatMap(([id, right]) => (right ? (asked.get(id)?.parts ?? []) : [])))];
};
