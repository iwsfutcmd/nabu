/**
 * The cards that ask a rule rather than a word (ADR 0172 §4), and which of them a session may take. Pure: the atoms'
 * memories are given (`replayAtoms`).
 *
 * Which words may be told apart from what they are not (§4, 2): words the lessons behind the learner write, known by
 * sight with their endings, for a rule neither told apart nor shown yet. A rule is so met by sight before it is built.
 *
 * Which words may be built that the course never writes (§4, 3): those that would be new
 * evidence of a rule. A word is one where its own word is recognized and each ending was read right (as a word is
 * built from its parts only then, ADR 0152), its lesson is behind the learner, and one of its atoms is not
 * established and was never met on it.
 *
 * And which composed sentences use such a rule on a new word (§4, 4): the same evidence, among other words. Or a rule of a
 * phrase (the amendment of 2026-12-30) on two words never seen together, in any course that composes sentences: the change
 * makes the word that shows it. Of a rule not shown yet, a noun that does not show its gender is asked first; of one
 * shown once, a pair that would establish it.
 */
import type { BundleAtom, BundleComposed } from "@nabu/schema";
import type { CourseView } from "../lesson/course.ts";
import type { TellApart, Transform, WordBuild, WordPart } from "../lesson/exercise.ts";
import type { Rng } from "../lesson/rng.ts";
import { targetLexeme } from "../lesson/gate.ts";
import { formsOf, makeTellApart, makeWordBuild, transformInto } from "../lesson/templates.ts";
import { atomEstablished, pairKey, phraseRules, phraseWorth, type AtomMemories, type AtomMemory } from "./atoms.ts";
import { pairsAsked, type PhrasePair } from "./phrases.ts";
import { cardKey, readingSkill, type LearnerState } from "./state.ts";

/** How many a plan chooses among: each for another atom, so that the choice is between rules, not between words. REVIEW. */
const OFFERED = 6;

/** An atom and what it would be new evidence on: a word, or a phrase's pair of words (`pairKey`). */
type Evidence = BundleAtom & { readonly pair?: PhrasePair };

/** The pairs of an atom and a word that would be new evidence: the atom not established, never met on the word, and shown by no word today already. */
const newOf = (pairs: readonly Evidence[], atoms: AtomMemories, today: string): readonly Evidence[] =>
  pairs.filter(({ atom, host }) => {
    const memory = atoms.get(atom);
    if (atomEstablished(memory)) return false;
    if (memory === undefined) return true;
    const last = Object.values(memory.shown).at(-1);
    return memory.seen[host] === undefined && (last === undefined || last < today);
  });

/** Whether the learner has recognized a word, or an ending. */
const recognizer =
  (course: CourseView, state: LearnerState) =>
  (part: string): boolean =>
    state.shown[cardKey(part, readingSkill(part), course.orthography)] !== undefined;

/** The endings a card about a word names, of those taught. */
const endingsOf = (ex: { readonly wordParts: readonly WordPart[]; readonly parts: readonly string[] }): readonly string[] => formsOf(ex.wordParts, new Set(ex.parts));

/** The words to tell apart now, one an atom, in the path's order. */
export const wordsToTell = (course: CourseView, state: LearnerState, atoms: AtomMemories, rng: Rng): readonly TellApart[] => {
  const done = new Set(state.completedNodes);
  const recognized = recognizer(course, state);
  const out: TellApart[] = [];
  const taken = new Set<string>();
  for (const contrast of course.units.flatMap((u) => u.contrasts ?? [])) {
    if (out.length >= OFFERED) break;
    const memory = atoms.get(contrast.atom);
    if (taken.has(contrast.atom) || !done.has(contrast.node) || !recognized(contrast.host)) continue;
    if (memory !== undefined && (toldApart(memory) || Object.keys(memory.shown).length > 0)) continue;
    const ex = makeTellApart(course, contrast, rng);
    if (ex === undefined || !endingsOf(ex).every(recognized)) continue;
    taken.add(contrast.atom);
    out.push(ex);
  }
  return out;
};

const toldApart = (memory: AtomMemory | undefined): boolean => memory !== undefined && Object.keys(memory.told).length > 0;

/**
 * What would be new evidence, the atoms with the fewest words shown first (§6), of those the ones met on the most words
 * (likeliest to be known by now), then the ones told apart, then in the path's order.
 */
const ranked = <T>(of: readonly T[], pairsOf: (x: T) => readonly Evidence[], atoms: AtomMemories, today: string): readonly { readonly x: T; readonly wanted: readonly BundleAtom[] }[] =>
  of
    .flatMap((x) => {
      const wanted = newOf(pairsOf(x), atoms, today);
      const shown = Math.min(...wanted.map(({ atom }) => Object.keys(atoms.get(atom)?.shown ?? {}).length));
      const unseen = wanted.some(({ atom }) => toldApart(atoms.get(atom))) ? 0 : 1;
      const met = Math.min(...wanted.map(({ atom }) => Object.keys(atoms.get(atom)?.seen ?? {}).length));
      const worth = Math.max(0, ...wanted.map(({ atom, pair }) => (pair === undefined ? 0 : phraseWorth(atoms.get(atom), pair))));
      return wanted.length === 0 ? [] : [{ x, wanted, shown, worth, unseen, met }];
    })
    .sort((a, b) => a.shown - b.shown || b.worth - a.worth || b.met - a.met || a.unseen - b.unseen);

/** Up to `OFFERED` cards, each for an atom none before it is for. */
const offered = <T, C>(of: ReturnType<typeof ranked<T>>, make: (x: T, wanted: readonly BundleAtom[]) => C | undefined): readonly C[] => {
  const out: C[] = [];
  const taken = new Set<string>();
  for (const { x, wanted } of of) {
    if (out.length >= OFFERED) break;
    if (wanted.every(({ atom }) => taken.has(atom))) continue;
    const ex = make(x, wanted);
    if (ex === undefined) continue;
    for (const { atom } of wanted) taken.add(atom);
    out.push(ex);
  }
  return out;
};

/** The words to build now. */
export const wordsToBuild = (course: CourseView, state: LearnerState, atoms: AtomMemories, today: string): readonly WordBuild[] => {
  const done = new Set(state.completedNodes);
  const recognized = recognizer(course, state);
  const open = course.units.flatMap((u) => u.builds ?? []).filter((b) => done.has(b.node) && recognized(b.host));
  const pairs = (b: (typeof open)[number]): readonly BundleAtom[] => (b.forms[course.orthography]?.atoms ?? []).map((atom) => ({ atom, host: b.host }));
  return offered(ranked(open, pairs, atoms, today), (build) => {
    const ex = makeWordBuild(course, build);
    return ex !== undefined && endingsOf(ex).every(recognized) ? ex : undefined;
  });
};

/** A composed sentence that would be new evidence of a rule; `phrase`: of a phrase's alone, never of an ending's. */
export interface UsingRule {
  readonly ex: Transform;
  readonly phrase: boolean;
}

/**
 * The composed sentences to ask now, each the change of a sentence the learner has met. A rule that names a lexeme is asked
 * once that was read; and every rule once it was shown (§4's order: built, then used), where the course has a word to build
 * for it: a whole sentence is missed more easily, and a word missed is new no more. A phrase's rule is asked once both its words
 * were read: only a sentence shows it.
 */
export const sentencesToUse = (course: CourseView, state: LearnerState, atoms: AtomMemories, today: string): readonly UsingRule[] => {
  const done = new Set(state.completedNodes);
  const recognized = recognizer(course, state);
  const open = course.units.flatMap((u) => (u.composed ?? []).filter((c) => done.has(c.node)).map((c) => ({ c, u })));
  const built = new Set(course.units.flatMap((u) => u.builds ?? []).flatMap((b) => b.forms[course.orthography]?.atoms ?? []));
  const known = ({ atom, host }: BundleAtom): boolean => {
    if (built.has(atom) && Object.keys(atoms.get(atom)?.shown ?? {}).length === 0) return false;
    const lexeme = targetLexeme(atom);
    return recognized(host) && (lexeme === undefined || recognized(lexeme));
  };
  const rules = phraseRules(course);
  const phrased = (c: BundleComposed): readonly Evidence[] =>
    pairsAsked(course, c).flatMap((pair) => (rules.has(pair.atom) && recognized(pair.shows) && recognized(pair.decides) ? [{ atom: pair.atom, host: pairKey(pair), pair }] : []));
  return offered(
    ranked(open, ({ c }): readonly Evidence[] => [...(c.forms[course.orthography]?.atoms ?? []).filter(known), ...phrased(c)], atoms, today),
    ({ c, u }, wanted) => {
      const s = u.sentences.find((x) => x.id === c.from);
      const ex = s === undefined ? undefined : transformInto(course, s, c);
      return ex === undefined ? undefined : { ex, phrase: wanted.every(({ atom }) => rules.has(atom)) };
    },
  );
};
