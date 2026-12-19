/**
 * Placement (gameplan §9.5; ADR 0039, adaptive since ADR 0077). A test that finds how far into
 * the path a learner already is, in a few dozen questions however long the course.
 *
 * - **A block per unit**: probes from the unit's lesson sentences, alternating production and
 *   recognition, chosen to cover what the unit introduces (#279, ADR 0180): each probe the sentence
 *   crediting most of the unit's parts no probe has credited yet, closed-class lexemes counting
 *   first. At least four probes, more (up to eight) while some part is left uncovered and a
 *   sentence credits it. A block is passed with three quarters right the first time.
 * - **The search** (lesson/adaptive.ts): units 1, 2, 4, 8, 16, … until one is not passed, then
 *   bisection between the last passed and the first not passed. Every unit up to the last one
 *   passed counts as known: its lessons and its story.
 * - **Inside the first unit not passed**, one production probe per lesson node, in order, until
 *   one is missed: the learner also places out of the nodes before it.
 *
 * Each question is asked once. Which of a node's good probes is asked follows the seed, so a test taken
 * again asks other sentences where the course has them. Production is checked with word tiles by default; a course whose
 * learners most need spelling checked (heritage speakers) asks for it typed
 * (`placement: {production: typed}`).
 */
import type { BundleSentence } from "@nabu/schema";
import { creditedParts } from "./credit.ts";
import {
  placedBy,
  type AdaptiveTest,
  type TestBlock,
} from "../lesson/adaptive.ts";
import { lessonNodes, sentencesOf, type LessonNode } from "../lesson/nodes.ts";
import type { CourseView } from "../lesson/course.ts";
import type { Exercise, TemplateId } from "../lesson/exercise.ts";
import { seededRng } from "../lesson/rng.ts";
import { SENTENCE_TEMPLATES, type MakeContext } from "../lesson/templates.ts";
import { pathNodes } from "./path.ts";

/** Probe templates, most preferred first. */
const RECOGNIZE: readonly TemplateId[] = [
  "choose-translation",
  "translate-tap.l2-l1",
];
const PRODUCE_TILES: readonly TemplateId[] = [
  "translate-tap.l1-l2",
  "translate-type.l1-l2",
  "complete-translation",
];
const PRODUCE_TYPED: readonly TemplateId[] = [
  "translate-type.l1-l2",
  "complete-translation",
  "translate-tap.l1-l2",
];

/**
 * Probes a block asks at least, and at most while its unit has parts no probe credits yet; the
 * share it needs right.
 */
export const BLOCK_SIZE = 4;
export const BLOCK_MAX = 8;
export const PASS_SHARE = 0.75;

export interface PlacementTest {
  readonly test: AdaptiveTest;
}

export const placementTest = (
  course: CourseView,
  seed: number,
  exclude: ReadonlySet<TemplateId> = new Set(),
): PlacementTest => {
  const rng = seededRng(seed);
  const produce =
    course.placement?.production === "typed" ? PRODUCE_TYPED : PRODUCE_TILES;
  const used = new Set<string>();
  // The sentences that use most of what a node introduces probe it best. Those using at least half
  // as much as the best come first, in the seed's order: a learner who takes the test again is asked
  // other sentences where the node has them, never the same ones to learn by heart.
  const rankings = new Map<string, readonly BundleSentence[]>();
  const ranked = ({ unit, node }: LessonNode): readonly BundleSentence[] => {
    const known = rankings.get(node.id);
    if (known !== undefined) return known;
    const score = (s: BundleSentence): number =>
      node.introduces.filter((k) => s.parts.includes(k)).length;
    const sorted = [...sentencesOf(course, unit, node)].sort(
      (a, b) => score(b) - score(a),
    );
    const best = sorted[0] === undefined ? 0 : score(sorted[0]);
    const good = sorted.filter((s) => 2 * score(s) >= best);
    const order = [...rng.shuffle(good), ...sorted.slice(good.length)];
    rankings.set(node.id, order);
    return order;
  };
  const probe = (
    n: LessonNode,
    templates: readonly TemplateId[],
    fresh: boolean,
  ): Exercise | undefined => {
    const ctx: MakeContext = { course, rng, introduced: [] };
    const sentences = ranked(n);
    return templates
      .filter((t) => !exclude.has(t))
      .flatMap((t) => sentences.map((s) => SENTENCE_TEMPLATES[t]?.(ctx, s)))
      .find(
        (ex): ex is Exercise =>
          ex !== undefined && (!fresh || !used.has(ex.id)),
      );
  };

  // What a unit's block should ask: the parts its lessons introduce, but zeros (ADR 0159: never asked
  // alone). A closed-class lexeme weighs more: a closed unit is its closed lexemes.
  const lexemes = new Map(course.lexicon.lexemes.map((l) => [l.id, l]));
  const weight = (part: string): number =>
    lexemes.get(part)?.closed === true ? 2 : 1;
  const byUnit = new Map<string, LessonNode[]>();
  for (const n of lessonNodes(course))
    byUnit.set(n.unit.id, [...(byUnit.get(n.unit.id) ?? []), n]);
  const blocks: TestBlock[] = [];
  for (const [unit, nodes] of byUnit) {
    const uncovered = new Set(
      nodes
        .flatMap((n) => n.node.introduces)
        .filter((p) => lexemes.get(p)?.zero !== true),
    );
    // Each sentence with the node it is taught at (its first), later nodes first where sentences tie.
    const sentences = nodes
      .map((n, i) => ({ n, i }))
      .reverse()
      .flatMap(({ n, i }) => ranked(n).map((s) => ({ s, n, i })));
    const seen = new Set<string>();
    const pool = sentences.filter(
      ({ s }) => !seen.has(s.id) && (seen.add(s.id), true),
    );
    const gain = (parts: readonly string[]): number =>
      parts.filter((p) => uncovered.has(p)).reduce((a, p) => a + weight(p), 0);
    const exercises: Exercise[] = [];
    const produced = new Map<string, Exercise>();
    for (let slot = 0; slot < BLOCK_MAX; slot++) {
      const wanted = slot % 2 === 0 ? produce : RECOGNIZE;
      const other = slot % 2 === 0 ? RECOGNIZE : produce;
      // The sentences that carry most of what is left, best first; those carrying at least half as much
      // as the best in the seed's order, so a test taken again asks other sentences where it can.
      const sorted = [...pool].sort(
        (a, b) => gain(b.s.parts) - gain(a.s.parts),
      );
      const best = sorted[0] === undefined ? 0 : gain(sorted[0].s.parts);
      const good = sorted.filter(({ s }) => 2 * gain(s.parts) >= best);
      const order = [...rng.shuffle(good), ...sorted.slice(good.length)];
      let pick: { readonly ex: Exercise; readonly n: LessonNode } | undefined;
      for (const templates of [wanted, other]) {
        for (const { s, n } of order) {
          const ex = templates
            .filter((t) => !exclude.has(t))
            .map((t) =>
              SENTENCE_TEMPLATES[t]?.({ course, rng, introduced: [] }, s),
            )
            .find((e): e is Exercise => e !== undefined && !used.has(e.id));
          if (ex === undefined) continue;
          if (
            pick === undefined ||
            gain(creditedParts(ex)) > gain(creditedParts(pick.ex))
          )
            pick = { ex, n };
          if (gain(creditedParts(ex)) >= gain(s.parts)) break;
        }
        if (
          pick !== undefined &&
          (gain(creditedParts(pick.ex)) > 0 || uncovered.size === 0)
        )
          break;
      }
      if (pick === undefined) break;
      // Past the least, a probe must credit something no probe has.
      if (slot >= BLOCK_SIZE && gain(creditedParts(pick.ex)) === 0) break;
      used.add(pick.ex.id);
      exercises.push(pick.ex);
      for (const p of creditedParts(pick.ex)) uncovered.delete(p);
      if (produce.includes(pick.ex.template) && !produced.has(pick.n.node.id))
        produced.set(pick.n.node.id, pick.ex);
    }
    // One production probe per node, in order: the block's own where it has one, so its answer counts.
    const steps = nodes.flatMap((n) => {
      const ex = produced.get(n.node.id) ?? probe(n, produce, true);
      if (ex === undefined) return [];
      used.add(ex.id);
      return [{ id: n.node.id, exercise: ex }];
    });
    // A unit passed places out of its whole path: its lessons and its story, so the next unit opens.
    const places = pathNodes(course)
      .filter((p) => p.unit.id === unit)
      .map((p) => p.node.id);
    if (exercises.length > 0)
      blocks.push({ id: unit, exercises, places, steps });
  }
  return { test: { blocks, pass: PASS_SHARE } };
};

/** The lesson nodes a placement test's first-try answers (exercise id → right) place the learner out of. */
export const placementOf = (
  test: PlacementTest,
  firstTry: ReadonlyMap<string, boolean>,
): readonly string[] => placedBy(test.test, firstTry);
