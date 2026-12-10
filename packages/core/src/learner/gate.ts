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
 * needs in each direction is a slot, each gate sentence not yet shown in the target language serves one, where
 * its test's host has not been shown with the target and, for production, it can be produced. A maximum
 * matching (augmenting paths, in course order) says which sentence each slot should use, so a gate never
 * spends a sentence another target needs: the sentences slots are matched to, by id, keyed `target direction`.
 * A sentence usable now (`now`) is tried first, so a slot takes one where the matching stays maximum.
 */
const matching = (
  index: GateIndex,
  state: LearnerState,
  shownOn: ReadonlySet<string>,
  now: (g: GateSentence, test: BundleGateTest, direction: Direction) => boolean,
): ReadonlyMap<string, ReadonlySet<string>> => {
  const edges = new Map<string, { id: string; now: boolean }[]>();
  for (const g of index.pool) {
    const { sentence } = g;
    if (state.gateSentences[sentence.id]?.shown !== undefined) continue;
    for (const test of sentence.tests ?? []) {
      if (test.host !== undefined && shownOn.has(`${test.target} ${test.host}`)) continue;
      for (const direction of ["production", "understanding"] as const) {
        if (direction === "production" && !sentence.production) continue;
        const key = `${test.target} ${direction}`;
        edges.set(key, [...(edges.get(key) ?? []), { id: sentence.id, now: now(g, test, direction) }]);
      }
    }
  }
  for (const list of edges.values()) list.sort((a, b) => Number(b.now) - Number(a.now));
  const slots: string[] = [];
  for (const target of index.targets.keys())
    for (const direction of ["production", "understanding"] as const) {
      const left = GATE.passes - (state.gates[target]?.[direction].length ?? 0);
      for (let k = 0; k < left; k++) slots.push(`${target} ${direction}`);
    }
  const owner = new Map<string, number>();
  const augment = (slot: number, visited: Set<string>): boolean => {
    for (const { id } of edges.get(slots[slot] as string) ?? []) {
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

/** One gate a learner may be offered now: a test of a gate sentence, in one direction. */
export interface OpenGate {
  readonly sentence: BundleSentence;
  readonly test: BundleGateTest;
  readonly direction: Direction;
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
 * waiting after a miss; on a sentence never shown in the target language whose node the learner has done,
 * whose host has never been shown with the target in a gate, whose other targets are learned (or ready,
 * where the sentence's test lets them: a cycle), whose other parts are known, and none of whose parts a
 * gate bumped and no card has re-confirmed since. Of those, the sentence the pool's matching gives the target
 * (`matching`), else one no slot needs, never one another target's slot is matched to (it may be that target's
 * last); a sentence not tried yet before one missed (§4).
 */
export const openGates = (course: CourseView, state: LearnerState, options: GateOptions): readonly OpenGate[] => {
  const index = gateIndex(course);
  if (index.pool.length === 0) return [];
  const band = options.band ?? "steady";
  const facetsOff = options.facetsOff ?? NONE_OFF;
  const done = new Set(state.completedNodes);
  const suspended = new Set(Object.keys(state.suspended));
  // Words a gate has shown each target on: a host must be new to it.
  const shownOn = new Set<string>();
  for (const { sentence } of index.pool)
    if (state.gateSentences[sentence.id]?.shown !== undefined) for (const { atom, host } of sentence.atoms ?? []) shownOn.add(`${atom} ${host}`);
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
    if (state.gateSentences[sentence.id]?.shown !== undefined) return false;
    if (direction === "production" && !sentence.production) return false;
    if (!unit.nodes.some((n) => n.id === sentence.node) || !done.has(sentence.node)) return false;
    if (test.host !== undefined && shownOn.has(`${test.target} ${test.host}`)) return false;
    if (sentence.parts.some((p) => suspended.has(p))) return false;
    const atCycle = new Set(test.ready ?? []);
    const others = new Set((sentence.atoms ?? []).map((a) => a.atom).filter((a) => a !== test.target));
    for (const other of others) if (!(learnedOf(state, other) || (atCycle.has(other) && isReady(other)))) return false;
    const gated = new Set([...others, test.target].flatMap((t) => targetLexeme(t) ?? []));
    return sentence.parts.every((p) => gated.has(p) || isKnown(p));
  };
  const matched = matching(index, state, shownOn, (g, test, direction) => usable(g, test, direction));
  const needed = new Set([...matched.values()].flatMap((ids) => [...ids]));
  const out: OpenGate[] = [];
  for (const target of index.targets.keys()) {
    if (learnedOf(state, target) || !isReady(target) || waiting(course, state, target, options.today, band)) continue;
    for (const direction of ["production", "understanding"] as const) {
      if (passedToday(target, direction)) continue;
      const candidates = index.pool.flatMap((g) => (g.sentence.tests ?? []).filter((t) => t.target === target && usable(g, t, direction)).map((test) => ({ g, test })));
      const mine = matched.get(`${target} ${direction}`);
      const rank = (id: string): number => (mine?.has(id) === true ? 0 : 1) * 2 + (state.gateSentences[id]?.tried === undefined ? 0 : 1);
      const fresh = candidates
        .filter(({ g }) => mine?.has(g.sentence.id) === true || !needed.has(g.sentence.id))
        .reduce<(typeof candidates)[number] | undefined>((best, c) => (best === undefined || rank(c.g.sentence.id) < rank(best.g.sentence.id) ? c : best), undefined);
      if (fresh !== undefined) {
        out.push({ sentence: fresh.g.sentence, test: fresh.test, direction });
        break;
      }
    }
  }
  return out;
};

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
    const card = makeGate(course, gate.sentence, gate.test, gate.direction, like === undefined ? undefined : gateHint(course, gate.sentence, gate.test, like));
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
