/**
 * The gate's standings (ADR 0173 §1): practising, ready, learned, each read off the fold and the bundle,
 * never stored; and the gates a learner may be offered now (§4, §6). The fold keeps what the log says
 * (words supplied, gates passed and missed, parts bumped); which sentence writes which atom on which
 * word is the bundle's (a sentence's `atoms`, a gate sentence's `tests`).
 *
 * Where this reads the ADR narrowly (REVIEW, for the owner): a rule's atom is ready once the learner supplied
 * it (the fold's `supplied`: the word it stands on, or the lexeme it is, typed or built right on a first try,
 * or its form chosen where the options differ there) on two words, the second word on a later local date than
 * the first. 0172's "shown on a new pair" asks that the pair be new to the learner: no card asks a pair on
 * purpose yet, so any supplied pair counts. Where the track's sentences write it on one word only, that word
 * supplied on two dates. A part no gate tests (an open-class lexeme, a zero) stands at ready once known (ADR
 * 0100), a zero always.
 */
import type { BundleGateTest, BundleSentence, LexemeId, PartId } from "@nabu/schema";
import { allSentences, type CourseView } from "../lesson/course.ts";
import type { Facet, GateProduce, GateUnderstand } from "../lesson/exercise.ts";
import { gateHint, gateSentences, makeGate, targetLexeme, type GateSentence } from "../lesson/gate.ts";
import { GATE } from "./gate-settings.ts";
import { PACE, type PaceBand } from "./pacing.ts";
import { cardKey, type LearnerState, type Supplied } from "./state.ts";
import { NONE_OFF, skillsAsked } from "./words.ts";

/** What the course's gates test, and where its sentences write each target. */
export interface GateIndex {
  /** Every target some gate sentence tests, with its kind. */
  readonly targets: ReadonlyMap<string, BundleGateTest["kind"]>;
  /** For each target, the sentences (lesson and gate) that write it, by the word they write it on. */
  readonly hosts: ReadonlyMap<string, ReadonlyMap<LexemeId, readonly string[]>>;
  /** Every gate sentence of the track. */
  readonly pool: readonly GateSentence[];
}

const indexes = new WeakMap<CourseView, GateIndex>();

/** The course view's gate index, worked out once. */
export const gateIndex = (course: CourseView): GateIndex => {
  let index = indexes.get(course);
  if (index !== undefined) return index;
  const pool = gateSentences(course);
  const targets = new Map<string, BundleGateTest["kind"]>();
  for (const { sentence } of pool) for (const t of sentence.tests ?? []) targets.set(t.target, t.kind);
  const hosts = new Map<string, Map<LexemeId, string[]>>();
  const add = (s: BundleSentence): void => {
    for (const { atom, host } of s.atoms ?? []) {
      if (!targets.has(atom)) continue;
      const byHost = hosts.get(atom) ?? new Map<LexemeId, string[]>();
      hosts.set(atom, byHost);
      byHost.set(host, [...(byHost.get(host) ?? []), s.id]);
    }
  };
  for (const s of allSentences(course)) add(s);
  for (const { sentence } of pool) add(sentence);
  index = { targets, hosts, pool };
  indexes.set(course, index);
  return index;
};

/** Whether a part is known (ADR 0100): every skill the course asks of it shown; a part asked nothing (a zero) is. */
export const knownPart = (course: CourseView, state: LearnerState, part: string, facetsOff: ReadonlySet<Facet> = NONE_OFF): boolean =>
  skillsAsked(course, facetsOff)(part).every((skill) => state.shown[cardKey(part, skill, course.orthography)] !== undefined);

/** Whether a target is a lexeme's own (closed-class, or the lexeme's own allomorph): ready when its lexeme is known (§5). */
const lexical = (kind: BundleGateTest["kind"] | undefined): boolean => kind === "closed" || kind === "own";

/**
 * Whether a target is ready (§1): a lexeme's own when its lexeme is known; a rule's atom or a bound lexeme
 * when supplied on two words, the second on a later local date (see the module's note).
 */
export const readyOf = (course: CourseView, state: LearnerState, target: string, facetsOff: ReadonlySet<Facet> = NONE_OFF): boolean => {
  const index = gateIndex(course);
  const kind = index.targets.get(target);
  const lexeme = targetLexeme(target);
  if (lexical(kind)) return lexeme === undefined || knownPart(course, state, lexeme, facetsOff);
  const byHost = index.hosts.get(target);
  if (byHost === undefined) return false;
  const dates = [...byHost].flatMap(([host, items]) => {
    const supplied = items.flatMap((item) => suppliedAt(state, item, host, lexeme));
    if (supplied.length === 0) return [];
    return [{ first: supplied.map((p) => p.first).sort()[0] as string, last: supplied.map((p) => p.last).sort().at(-1) as string }];
  });
  if (byHost.size === 1) return dates.some((d) => d.last > d.first);
  return dates.some((a, i) => dates.some((b, j) => i !== j && b.last > a.first));
};

/** Where the learner supplied a target in a sentence: on its host's word, or the lexeme it is (a form chosen). */
const suppliedAt = (state: LearnerState, item: string, host: LexemeId, lexeme: LexemeId | undefined): readonly Supplied[] => [
  ...(state.supplied[`${item}|${host}`] === undefined ? [] : [state.supplied[`${item}|${host}`] as Supplied]),
  ...(lexeme === undefined || lexeme === host || state.supplied[`${item}|${lexeme}`] === undefined ? [] : [state.supplied[`${item}|${lexeme}`] as Supplied]),
];

/** Whether a target is learned (§1): its gate passed `GATE.passes` times in each direction. */
export const learnedOf = (state: LearnerState, target: string): boolean => {
  const record = state.gates[target];
  return record !== undefined && record.production.length >= GATE.passes && record.understanding.length >= GATE.passes;
};

/** How many local days lie between two ISO dates (YYYY-MM-DD). */
const daysBetween = (from: string, to: string): number => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

/**
 * Whether a target waits after a miss of what its gate tests (§4): until the pace band's delay has passed
 * and it is ready again since the miss (a lexeme's own known again, which a miss on it undoes; a rule's
 * atom supplied again after it).
 */
const waiting = (course: CourseView, state: LearnerState, target: string, today: string, band: PaceBand): boolean => {
  const missed = state.gates[target]?.missed;
  if (missed === undefined) return false;
  if (daysBetween(missed.date, today) < PACE[band].gateRetry) return true;
  if (lexical(gateIndex(course).targets.get(target))) return false;
  const lexeme = targetLexeme(target);
  const supplied = [...(gateIndex(course).hosts.get(target) ?? [])].flatMap(([host, items]) => items.flatMap((item) => suppliedAt(state, item, host, lexeme)));
  return !supplied.some((s) => s.at > missed.at);
};

type Direction = "production" | "understanding";

/**
 * The pool matched to what is left to pass (§7's matching, on the learner's state): each pass a target still
 * needs in each direction is a slot, each gate sentence that can still test it there (`fresh`) serves one. A maximum
 * matching (augmenting paths, in course order) says which sentence each slot should use, so a gate never
 * spends a sentence another target needs while one it alone needs is left: the sentence a slot is matched
 * to, by its id, keyed `target direction`.
 */
const matching = (index: GateIndex, state: LearnerState, shownOn: ShownOn): ReadonlyMap<string, ReadonlySet<string>> => {
  const edges = new Map<string, string[]>();
  for (const { sentence } of index.pool) {
    for (const test of sentence.tests ?? []) {
      for (const direction of ["production", "understanding"] as const) {
        if (!fresh(state, sentence, test, direction, shownOn)) continue;
        const key = `${test.target} ${direction}`;
        edges.set(key, [...(edges.get(key) ?? []), sentence.id]);
      }
    }
  }
  const slots: string[] = [];
  for (const target of index.targets.keys())
    for (const direction of ["production", "understanding"] as const) {
      const left = GATE.passes - (state.gates[target]?.[direction].length ?? 0);
      for (let k = 0; k < left; k++) slots.push(`${target} ${direction}`);
    }
  const owner = new Map<string, number>();
  const augment = (slot: number, visited: Set<string>): boolean => {
    for (const id of edges.get(slots[slot] as string) ?? []) {
      if (visited.has(id)) continue;
      visited.add(id);
      const other = owner.get(id);
      if (other === undefined || augment(other, visited)) {
        owner.set(id, slot);
        return true;
      }
    }
    return false;
  };
  for (let slot = 0; slot < slots.length; slot++) augment(slot, new Set());
  const out = new Map<string, Set<string>>();
  for (const [id, slot] of owner) {
    const key = slots[slot] as string;
    out.set(key, (out.get(key) ?? new Set()).add(id));
  }
  return out;
};

/** Words a gate has shown each target on (`target host`), with the gate sentences that showed them. */
type ShownOn = ReadonlyMap<string, ReadonlySet<string>>;

const shownOnOf = (index: GateIndex, state: LearnerState): ShownOn => {
  const out = new Map<string, Set<string>>();
  for (const { sentence } of index.pool)
    if (state.gateSentences[sentence.id]?.shown !== undefined)
      for (const { atom, host } of sentence.atoms ?? []) out.set(`${atom} ${host}`, (out.get(`${atom} ${host}`) ?? new Set()).add(sentence.id));
  return out;
};

/**
 * Whether a gate sentence can still test a target in a direction, as far as what the learner has seen goes
 * (§4): for production, never shown in the target language; for understanding, never answered right (a
 * missed understanding gate showed its text but not its meaning, so it may come back for understanding, as
 * a missed production gate may for production); and the test's host never shown with the target by another
 * gate sentence (by this one only where it comes back).
 */
const fresh = (state: LearnerState, sentence: BundleSentence, test: BundleGateTest, direction: Direction, shownOn: ShownOn): boolean => {
  const record = state.gateSentences[sentence.id];
  if (direction === "production" ? !sentence.production || record?.shown !== undefined : record?.answered !== undefined) return false;
  if (test.host === undefined) return true;
  const by = shownOn.get(`${test.target} ${test.host}`);
  return by === undefined || (by.size === 1 && by.has(sentence.id));
};

/** One gate a learner may be offered now: a test of a gate sentence, in one direction. */
export interface OpenGate {
  readonly sentence: BundleSentence;
  readonly test: BundleGateTest;
  readonly direction: Direction;
  /**
   * The sentence's other tests a pass counts for too (#101, the owner's answer to #34's question 4): each
   * target open as `test`'s is (ready, not learned or passed in that direction, not waiting) on this sentence.
   */
  readonly also: readonly BundleGateTest[];
}

export interface GateOptions {
  /** The learner's local date. */
  readonly today: string;
  readonly band?: PaceBand | undefined;
  readonly facetsOff?: ReadonlySet<Facet> | undefined;
}

/**
 * The gates open now (§2, §4, §6), most urgent first (a target's production before its understanding, then
 * course order), one per target: a target ready, not learned in that direction, not passed today, not
 * waiting after a miss; on a sentence that can still test it (`fresh`) whose node the learner has done,
 * whose other targets are learned (or ready,
 * where the sentence's test lets them: a cycle), whose other parts are known, and none of whose parts a
 * gate bumped and no card has re-confirmed since. Of those, the sentence the pool's matching gives the target
 * (`matching`), else one no slot needs, else any; a sentence not tried yet before one missed (§4).
 */
export const openGates = (course: CourseView, state: LearnerState, options: GateOptions): readonly OpenGate[] => {
  const index = gateIndex(course);
  if (index.pool.length === 0) return [];
  const band = options.band ?? "steady";
  const facetsOff = options.facetsOff ?? NONE_OFF;
  const done = new Set(state.completedNodes);
  const suspended = new Set(Object.keys(state.suspended));
  // Words a gate has shown each target on: a host must be new to it.
  const shownOn = shownOnOf(index, state);
  const ready = new Map<string, boolean>();
  const isReady = (target: string): boolean => {
    let r = ready.get(target);
    if (r === undefined) {
      r = readyOf(course, state, target, facetsOff);
      ready.set(target, r);
    }
    return r;
  };
  const known = new Map<string, boolean>();
  const isKnown = (part: string): boolean => {
    let k = known.get(part);
    if (k === undefined) {
      k = knownPart(course, state, part, facetsOff);
      known.set(part, k);
    }
    return k;
  };
  const passedToday = (target: string, direction: OpenGate["direction"]): boolean => {
    const dates = state.gates[target]?.[direction] ?? [];
    return dates.length >= GATE.passes || (dates.length > 0 && (dates.at(-1) as string) >= options.today);
  };
  const usable = ({ sentence, unit }: GateSentence, test: BundleGateTest, direction: OpenGate["direction"]): boolean => {
    if (!fresh(state, sentence, test, direction, shownOn)) return false;
    if (!unit.nodes.some((n) => n.id === sentence.node) || !done.has(sentence.node)) return false;
    if (sentence.parts.some((p) => suspended.has(p))) return false;
    const atCycle = new Set(test.ready ?? []);
    const others = new Set((sentence.atoms ?? []).map((a) => a.atom).filter((a) => a !== test.target));
    for (const other of others) if (!(learnedOf(state, other) || (atCycle.has(other) && isReady(other)))) return false;
    const gated = new Set([...others, test.target].flatMap((t) => targetLexeme(t) ?? []));
    return sentence.parts.every((p) => gated.has(p) || isKnown(p));
  };
  const matched = matching(index, state, shownOn);
  const needed = new Set([...matched.values()].flatMap((ids) => [...ids]));
  const out: OpenGate[] = [];
  const opens = (target: string, direction: Direction): boolean => !learnedOf(state, target) && isReady(target) && !waiting(course, state, target, options.today, band) && !passedToday(target, direction);
  for (const target of index.targets.keys()) {
    if (learnedOf(state, target) || !isReady(target) || waiting(course, state, target, options.today, band)) continue;
    for (const direction of ["production", "understanding"] as const) {
      if (passedToday(target, direction)) continue;
      const candidates = index.pool.flatMap((g) => (g.sentence.tests ?? []).filter((t) => t.target === target && usable(g, t, direction)).map((test) => ({ g, test })));
      const mine = matched.get(`${target} ${direction}`);
      const rank = (id: string): number => (mine?.has(id) === true ? 0 : needed.has(id) ? 2 : 1) * 2 + (state.gateSentences[id]?.tried === undefined ? 0 : 1);
      const chosen = candidates.reduce<(typeof candidates)[number] | undefined>((best, c) => (best === undefined || rank(c.g.sentence.id) < rank(best.g.sentence.id) ? c : best), undefined);
      if (chosen !== undefined) {
        const also = (chosen.g.sentence.tests ?? []).filter((t) => t.target !== target && opens(t.target, direction) && usable(chosen.g, t, direction));
        out.push({ sentence: chosen.g.sentence, test: chosen.test, direction, also });
        break;
      }
    }
  }
  return out;
};

/** A gate test near to opening (`nearestGates`): what it tests, on which sentence, and the skills it waits on. */
export interface NearGate {
  readonly target: string;
  readonly sentence: string;
  /** The skills (card keys) its words, the target's lexeme too, have yet to show. */
  readonly keys: readonly string[];
}

/**
 * The gates nearest to opening (issue #160), for the planner to aim at: of the gate tests that wait only on
 * words being known (ADR 0100), on a node the learner has done, whose target is ready (a rule's atom) or waits
 * on its lexeme being known (a lexeme's own) or shown to be produced (a bound lexeme's, #563), whose other targets stand as the test lets them, and that are not
 * waiting after a miss, each target's test lacking the fewest skills (one sentence opening is enough for its
 * target: none for a target one already can), then the `GATE.pull` targets lacking fewest, in course order on a
 * tie. Nothing is loosened: a gate still opens only as `openGates` says; this only says which words to show their
 * skills first.
 */
export const nearestGates = (course: CourseView, state: LearnerState, options: GateOptions): readonly NearGate[] => {
  const index = gateIndex(course);
  if (index.pool.length === 0) return [];
  const band = options.band ?? "steady";
  const facetsOff = options.facetsOff ?? NONE_OFF;
  const asked = skillsAsked(course, facetsOff);
  const done = new Set(state.completedNodes);
  const suspended = new Set(Object.keys(state.suspended));
  const shownOn = shownOnOf(index, state);
  const lacking = (part: string): readonly string[] =>
    asked(part).flatMap((skill) => {
      const k = cardKey(part, skill, course.orthography);
      return state.shown[k] === undefined ? [k] : [];
    });
  // Each target's nearest test: the fewest skills lacking, the first in course order on a tie; none where a
  // sentence already waits on no skill (that gate can open as it stands).
  const nearest = new Map<string, NearGate & { readonly order: number }>();
  const openable = new Set<string>();
  let order = 0;
  for (const { sentence, unit } of index.pool) {
    for (const test of sentence.tests ?? []) {
      order++;
      if (openable.has(test.target) || learnedOf(state, test.target) || !done.has(sentence.node) || !unit.nodes.some((n) => n.id === sentence.node)) continue;
      if (!fresh(state, sentence, test, "production", shownOn) && !fresh(state, sentence, test, "understanding", shownOn)) continue;
      if (sentence.parts.some((p) => suspended.has(p)) || waiting(course, state, test.target, options.today, band)) continue;
      const kind = index.targets.get(test.target);
      const lexeme = targetLexeme(test.target);
      // A target or another atom not ready yet waits on skills where it is a lexeme's own, or a bound lexeme's that still
      // lacks some: showing it can be produced supplies it, so its skills count with the rest. One whose lexeme lacks
      // none waits on its second word, and a rule's atom on its hosts: no skill to aim at.
      const waits = (t: string): boolean => {
        const own = targetLexeme(t);
        return own !== undefined && (lexical(index.targets.get(t)) || lacking(own).length > 0);
      };
      if (!lexical(kind) && !readyOf(course, state, test.target, facetsOff) && !waits(test.target)) continue;
      const atCycle = new Set(test.ready ?? []);
      const others = new Set((sentence.atoms ?? []).map((a) => a.atom).filter((a) => a !== test.target));
      // Another target may stand at ready (a cycle).
      const waitsOnSkills = (o: string): boolean => atCycle.has(o) && waits(o);
      if ([...others].some((o) => !(learnedOf(state, o) || (atCycle.has(o) && readyOf(course, state, o, facetsOff)) || waitsOnSkills(o)))) continue;
      const gated = new Set([...others, test.target].flatMap((t) => targetLexeme(t) ?? []));
      const keys = new Set(sentence.parts.filter((p) => !gated.has(p)).flatMap(lacking));
      if (lexeme !== undefined && (lexical(kind) || !readyOf(course, state, test.target, facetsOff))) for (const k of lacking(lexeme)) keys.add(k);
      for (const o of others) if (!learnedOf(state, o) && (lexical(index.targets.get(o)) || !readyOf(course, state, o, facetsOff)) && waitsOnSkills(o)) for (const k of lacking(targetLexeme(o) as string)) keys.add(k);
      if (keys.size === 0) {
        openable.add(test.target);
        nearest.delete(test.target);
        continue;
      }
      const best = nearest.get(test.target);
      if (best === undefined || keys.size < best.keys.length) nearest.set(test.target, { target: test.target, sentence: sentence.id, keys: [...keys], order });
    }
  }
  return [...nearest.values()]
    .sort((a, b) => a.keys.length - b.keys.length || a.order - b.order)
    .slice(0, GATE.pull)
    .map(({ target, sentence, keys }) => ({ target, sentence, keys }));
};

/** The skills (card keys) standing between the learner and the gates nearest to opening (`nearestGates`). */
export const gateNeeds = (course: CourseView, state: LearnerState, options: GateOptions): ReadonlySet<string> =>
  new Set(nearestGates(course, state, options).flatMap((n) => n.keys));

/**
 * The hint a production gate gives on the retry after a miss of what it tests (§2): another word the
 * track's sentences write the target on, which the learner knows; none before a miss, or for a test with
 * no host.
 */
export const hintFor = (course: CourseView, state: LearnerState, gate: OpenGate, facetsOff: ReadonlySet<Facet> = NONE_OFF): LexemeId | undefined => {
  if (gate.direction !== "production" || gate.test.host === undefined || state.gates[gate.test.target]?.missed === undefined) return undefined;
  const hosts = [...(gateIndex(course).hosts.get(gate.test.target)?.keys() ?? [])];
  return hosts.find((h) => h !== gate.test.host && knownPart(course, state, h, facetsOff));
};

/** The gate cards a session ends with (§2): the first `GATE.perSession` open gates the course can make. */
export const gateCards = (course: CourseView, state: LearnerState, options: GateOptions): readonly (GateProduce | GateUnderstand)[] => {
  const out: (GateProduce | GateUnderstand)[] = [];
  for (const gate of openGates(course, state, options)) {
    if (out.length >= GATE.perSession) break;
    const like = hintFor(course, state, gate, options.facetsOff);
    const card = makeGate(course, gate.sentence, gate.test, gate.direction, like === undefined ? undefined : gateHint(course, gate.sentence, gate.test, like), gate.also);
    if (card !== undefined && !out.some((c) => c.item === card.item)) out.push(card);
  }
  return out;
};

/** A target's standing (§1). */
export type Standing = "practising" | "ready" | "learned";

export const standingOf = (course: CourseView, state: LearnerState, target: string, facetsOff: ReadonlySet<Facet> = NONE_OFF): Standing =>
  learnedOf(state, target) ? "learned" : readyOf(course, state, target, facetsOff) ? "ready" : "practising";

/** The parts a missed gate bumped that no card has re-confirmed yet (§3). */
export const suspendedParts = (state: LearnerState): readonly PartId[] => Object.keys(state.suspended);
