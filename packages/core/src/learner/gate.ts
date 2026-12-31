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
 *
 * A rule of a phrase (ADR 0172, amendment of 2026-12-30) stands on a pair of words (`pairKey`): ready once the word that
 * shows it was supplied in two pairs, asked in production alone, and learned by that. It is tested last: no other
 * target waits for it, and none gives up a sentence to it.
 */
import type { BundleGateTest, BundleSentence, LexemeId, PartId } from "@nabu/schema";
import { allSentences, type CourseView } from "../lesson/course.ts";
import type { Facet, GateProduce, GateUnderstand } from "../lesson/exercise.ts";
import { directionsOf, gateHint, gateSentences, makeGate, targetLexeme, type GateSentence } from "../lesson/gate.ts";
import { pairKey } from "./atoms.ts";
import { GATE } from "./gate-settings.ts";
import { PACE, type PaceBand } from "./pacing.ts";
import { phrasePairs } from "./phrases.ts";
import { cardKey, type LearnerState, type Supplied } from "./state.ts";
import { NONE_OFF, skillsAsked } from "./words.ts";

/** What the course's gates test, and where its sentences write each target. */
export interface GateIndex {
  /** Every target some gate sentence tests, with its kind; the rules of phrases last. */
  readonly targets: ReadonlyMap<string, BundleGateTest["kind"]>;
  /** For each target, the sentences (lesson and gate) that write it, by the word they write it on (a phrase's rule: by the pair). */
  readonly hosts: ReadonlyMap<string, ReadonlyMap<string, readonly string[]>>;
  /** Where each gate sentence writes the targets: on which word, or pair of words. */
  readonly places: ReadonlyMap<string, readonly Place[]>;
  /** Every gate sentence of the track. */
  readonly pool: readonly GateSentence[];
}

/** A target and what a sentence writes it on: a word, or a phrase's two. */
interface Place {
  readonly atom: string;
  readonly host: string;
}

/** What a test needs never seen with its target: its word, or its two words. */
const hostOf = (test: BundleGateTest): string | undefined => (test.host === undefined || test.with === undefined ? test.host : pairKey({ shows: test.host, decides: test.with }));

const indexes = new WeakMap<CourseView, GateIndex>();

/** The course view's gate index, worked out once. */
export const gateIndex = (course: CourseView): GateIndex => {
  let index = indexes.get(course);
  if (index !== undefined) return index;
  const pool = gateSentences(course);
  const targets = new Map<string, BundleGateTest["kind"]>();
  const tested = pool.flatMap(({ sentence }) => sentence.tests ?? []);
  for (const t of [...tested.filter((x) => x.kind !== "phrase"), ...tested.filter((x) => x.kind === "phrase")]) targets.set(t.target, t.kind);
  const pairs = phrasePairs(course);
  const placesOf = (s: BundleSentence): readonly Place[] => [...(s.atoms ?? []), ...(pairs.get(s.id) ?? []).map((p): Place => ({ atom: p.atom, host: pairKey(p) }))];
  const hosts = new Map<string, Map<string, string[]>>();
  const add = (s: BundleSentence): void => {
    for (const { atom, host } of placesOf(s)) {
      if (!targets.has(atom)) continue;
      const byHost = hosts.get(atom) ?? new Map<string, string[]>();
      hosts.set(atom, byHost);
      byHost.set(host, [...(byHost.get(host) ?? []), s.id]);
    }
  };
  for (const s of allSentences(course)) add(s);
  for (const { sentence } of pool) add(sentence);
  index = { targets, hosts, pool, places: new Map(pool.map(({ sentence }) => [sentence.id, placesOf(sentence)] as const)) };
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

/** Where the learner supplied a target in a sentence: on its host's word (of a pair, the one that shows it), or the lexeme it is (a form chosen). */
const suppliedAt = (state: LearnerState, item: string, place: string, lexeme: LexemeId | undefined): readonly Supplied[] => {
  const host = place.split(" ")[0] as LexemeId;
  return [
  ...(state.supplied[`${item}|${host}`] === undefined ? [] : [state.supplied[`${item}|${host}`] as Supplied]),
  ...(lexeme === undefined || lexeme === host || state.supplied[`${item}|${lexeme}`] === undefined ? [] : [state.supplied[`${item}|${lexeme}`] as Supplied]),
  ];
};

/** Whether a target is learned (§1): its gate passed `GATE.passes` times in each direction it is asked in. */
export const learnedOf = (state: LearnerState, target: string): boolean => {
  const record = state.gates[target];
  return record !== undefined && directionsOf(target).every((d) => record[d].length >= GATE.passes);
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
  const { slots, edges } = poolGraph(index, state, shownOn);
  const owner = maximum(slots, (slot) => (edges.get(slot) ?? []).map((e) => e.id));
  const out = new Map<string, Set<string>>();
  for (const [id, slot] of owner) {
    const key = slots[slot] as string;
    out.set(key, (out.get(key) ?? new Set()).add(id));
  }
  return out;
};

/** A gate sentence that can still test a slot's target in its direction, on the word it tests it on. */
interface PoolEdge {
  readonly id: string;
  readonly target: string;
  readonly direction: Direction;
  readonly host: string | undefined;
}

/** What is left to pass (a slot a pass, `target direction`), and the sentences that can still test each (`fresh`). */
interface PoolGraph {
  readonly slots: readonly string[];
  readonly edges: ReadonlyMap<string, readonly PoolEdge[]>;
}

const poolGraph = (index: GateIndex, state: LearnerState, shownOn: ShownOn): PoolGraph => {
  const edges = new Map<string, PoolEdge[]>();
  for (const { sentence } of index.pool) {
    for (const test of sentence.tests ?? []) {
      for (const direction of directionsOf(test.target)) {
        if (!fresh(state, sentence, test, direction, shownOn)) continue;
        const key = `${test.target} ${direction}`;
        edges.set(key, [...(edges.get(key) ?? []), { id: sentence.id, target: test.target, direction, host: hostOf(test) }]);
      }
    }
  }
  const slots: string[] = [];
  for (const target of index.targets.keys())
    for (const direction of directionsOf(target)) {
      const left = GATE.passes - (state.gates[target]?.[direction].length ?? 0);
      for (let k = 0; k < left; k++) slots.push(`${target} ${direction}`);
    }
  return { slots, edges };
};

/** A maximum matching of slots to sentences (augmenting paths, in the slots' order), from the pairs `kept`: sentence id → slot. */
const maximum = (slots: readonly string[], idsOf: (slot: string) => readonly string[], kept: ReadonlyMap<string, number> = new Map()): ReadonlyMap<string, number> => {
  const owner = new Map(kept);
  const matched = new Set(owner.values());
  const augment = (slot: number, visited: Set<string>): boolean => {
    for (const id of idsOf(slots[slot] as string)) {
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
  for (let slot = 0; slot < slots.length; slot++) if (!matched.has(slot)) augment(slot, new Set());
  return owner;
};

/**
 * The pool as a placement test draws on it (ADR 0185, amended 2026-12-23): the gate sentences taken for the test so
 * far, and a matching that still gives every slot the pool could serve before the test a sentence, however the taken
 * ones are answered.
 */
export interface GateReserve {
  readonly graph: PoolGraph;
  /** What each sentence can still test in each direction (`id direction`): its tests new to the learner. */
  readonly tests: ReadonlyMap<string, readonly BundleGateTest[]>;
  /** The sentences taken, each with the direction it is asked in. */
  readonly taken: ReadonlyMap<string, Direction>;
  /** Words the taken sentences show each target on (`target host`), with the sentences that do. */
  readonly shown: ReadonlyMap<string, ReadonlySet<string>>;
  readonly owner: ReadonlyMap<string, number>;
}

export const gateReserve = (course: CourseView, state: LearnerState): GateReserve => {
  const whole = gateIndex(course);
  // A placement test asks no rule of a phrase, and is held back by none (REVIEW).
  const index: GateIndex = { ...whole, targets: new Map([...whole.targets].filter(([, kind]) => kind !== "phrase")) };
  const shownOn = shownOnOf(index, state);
  const graph = poolGraph(index, state, shownOn);
  const tests = new Map(
    index.pool.flatMap(({ sentence }) =>
      (["production", "understanding"] as const).map((direction) => [`${sentence.id} ${direction}`, (sentence.tests ?? []).filter((t) => t.kind !== "phrase" && fresh(state, sentence, t, direction, shownOn))] as const),
    ),
  );
  return { graph, tests, taken: new Map(), shown: new Map(), owner: maximum(graph.slots, (slot) => (graph.edges.get(slot) ?? []).map((e) => e.id)) };
};

/**
 * Whether a sentence can serve a slot beside those taken: a taken one only in the direction it is asked in (passed, it
 * is used up; missed, it may come back there), and never on a word another taken one shows the target on.
 */
const serves = (reserve: Pick<GateReserve, "taken" | "shown">, e: PoolEdge): boolean => {
  const asked = reserve.taken.get(e.id);
  if (asked !== undefined && asked !== e.direction) return false;
  const by = e.host === undefined ? undefined : reserve.shown.get(`${e.target} ${e.host}`);
  return by === undefined || [...by].every((id) => id === e.id);
};

/** What a placement test may ask of a gate sentence in a direction: its tests new to the learner, on a word no sentence taken shows with the target. */
export const untaken = (reserve: GateReserve, sentence: BundleSentence, direction: Direction): readonly BundleGateTest[] =>
  (reserve.tests.get(`${sentence.id} ${direction}`) ?? []).filter((t) => t.host === undefined || !reserve.shown.has(`${t.target} ${t.host}`));

/**
 * The reserve with a gate sentence taken in a direction; undefined where that could leave a target without a sentence
 * the pool could still give it. Right, the card fills the slot the matching gives its sentence; wrong, the sentence may
 * come back for it: so while the matching stays as large, no answer strands a target.
 */
export const takeGate = (reserve: GateReserve, sentence: BundleSentence, direction: Direction): GateReserve | undefined => {
  const taken = new Map(reserve.taken).set(sentence.id, direction);
  const shown = new Map(reserve.shown);
  for (const { atom, host } of sentence.atoms ?? []) shown.set(`${atom} ${host}`, new Set(shown.get(`${atom} ${host}`)).add(sentence.id));
  const { slots, edges } = reserve.graph;
  const lists = new Map<string, readonly string[]>();
  const idsOf = (slot: string): readonly string[] => {
    const known = lists.get(slot);
    if (known !== undefined) return known;
    const ids = (edges.get(slot) ?? []).flatMap((e) => (serves({ taken, shown }, e) ? [e.id] : []));
    lists.set(slot, ids);
    return ids;
  };
  // Only the sentence's own pair, and those of the targets it shows, can have broken.
  const touched = new Set((sentence.atoms ?? []).flatMap(({ atom }) => [`${atom} production`, `${atom} understanding`]));
  const kept = new Map([...reserve.owner].filter(([id, slot]) => (id !== sentence.id && !touched.has(slots[slot] as string)) || idsOf(slots[slot] as string).includes(id)));
  const owner = maximum(slots, idsOf, kept);
  return owner.size < reserve.owner.size ? undefined : { ...reserve, taken, shown, owner };
};

/** Words a gate has shown each target on (`target host`), with the gate sentences that showed them. */
interface ShownOn {
  readonly places: GateIndex["places"];
  readonly by: ReadonlyMap<string, ReadonlySet<string>>;
}

const shownOnOf = (index: GateIndex, state: LearnerState): ShownOn => {
  const out = new Map<string, Set<string>>();
  for (const { sentence } of index.pool)
    if (state.gateSentences[sentence.id]?.shown !== undefined)
      for (const { atom, host } of index.places.get(sentence.id) ?? []) out.set(`${atom} ${host}`, (out.get(`${atom} ${host}`) ?? new Set()).add(sentence.id));
  return { places: index.places, by: out };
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
  const host = hostOf(test);
  if (host === undefined) return true;
  // A rule of a phrase that this orthography does not show in the sentence is not tested there.
  if (test.kind === "phrase" && shownOn.places.get(sentence.id)?.some((p) => p.atom === test.target && p.host === host) !== true) return false;
  const by = shownOn.by.get(`${test.target} ${host}`);
  return by === undefined || (by.size === 1 && by.has(sentence.id));
};

/** One gate a learner may be offered now: a test of a gate sentence, in one direction. */
export interface OpenGate {
  readonly sentence: BundleSentence;
  readonly test: BundleGateTest;
  readonly direction: Direction;
  /**
   * The sentence's other tests a pass counts for too (#101, the owner's answer to #34's question 4): each
   * target open as `test`'s is (ready, not learned or passed in that direction, not waiting) on this sentence; a
   * phrase's rule wherever it is ready and the sentence new for it.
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
    for (const direction of directionsOf(target)) {
      if (passedToday(target, direction)) continue;
      const candidates = index.pool.flatMap((g) => (g.sentence.tests ?? []).filter((t) => t.target === target && usable(g, t, direction)).map((test) => ({ g, test })));
      const mine = matched.get(`${target} ${direction}`);
      const rank = (id: string): number => (mine?.has(id) === true ? 0 : needed.has(id) ? 2 : 1) * 2 + (state.gateSentences[id]?.tried === undefined ? 0 : 1);
      const chosen = candidates.reduce<(typeof candidates)[number] | undefined>((best, c) => (best === undefined || rank(c.g.sentence.id) < rank(best.g.sentence.id) ? c : best), undefined);
      if (chosen !== undefined) {
        // A rule of a phrase is asked by the way: the sentence can be asked, and what the answer says of the rule is read apart.
        const testable = (t: BundleGateTest): boolean => (t.kind === "phrase" ? fresh(state, chosen.g.sentence, t, direction, shownOn) : usable(chosen.g, t, direction));
        const also = (chosen.g.sentence.tests ?? []).filter((t) => t.target !== target && directionsOf(t.target).includes(direction) && opens(t.target, direction) && testable(t));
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
      if (!directionsOf(test.target).some((d) => fresh(state, sentence, test, d, shownOn))) continue;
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
 * no host. None for a phrase's rule, which is no word's.
 */
export const hintFor = (course: CourseView, state: LearnerState, gate: OpenGate, facetsOff: ReadonlySet<Facet> = NONE_OFF): LexemeId | undefined => {
  if (gate.direction !== "production" || gate.test.host === undefined || gate.test.kind === "phrase" || state.gates[gate.test.target]?.missed === undefined) return undefined;
  const hosts = [...(gateIndex(course).hosts.get(gate.test.target)?.keys() ?? [])];
  return (hosts as readonly LexemeId[]).find((h) => h !== gate.test.host && knownPart(course, state, h, facetsOff));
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
