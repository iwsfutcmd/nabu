/**
 * A simulated learner with a hidden truth the planner never sees: their own
 * ability, per-template and per-part difficulties that differ from the model's
 * priors, and a forgetting curve per part and skill. The planner only sees the
 * events it causes, exactly as in the app. Used by the 30-day acceptance test
 * (simulation*.test.ts) and by `pnpm simulate`, which writes the log as JSONL
 * for the calibration notebook (pipeline/notebooks/calibration.py).
 */
import type { LearnerEvent } from "@nabu/schema";
import { creditedParts, rightOutcome } from "../src/learner/credit.ts";
import {
  applyEvents,
  dueFacets,
  emptyLearnerState,
  languageSkills,
  pairKey,
  paceOf,
  PERFORMANCE_MODEL,
  phraseCredits,
  phrasePairs,
  phraseRules,
  placedParts,
  placementEvidence,
  placementOf,
  placementTest,
  plan,
  practiceFirst,
  remembersRules,
  replayAtoms,
  type LearnerState,
} from "../src/learner/index.ts";
import { atomsOf } from "../src/learner/atoms.ts";
import { supplies } from "../src/learner/state.ts";
import { lessonNodes, onTrack, runTest, seededRng, skillOf, type Exercise, type Rng, type TemplateId } from "../src/lesson/index.ts";
import type { CourseView } from "../src/lesson/index.ts";
import { eventFactory, loadCourse, manifestOf } from "./learner-fixtures.ts";

const DAY = 86_400_000;

/** The simulated learner's hidden truth. */
interface Truth {
  readonly theta: number;
  /** How fast memories grow with practice: 1 as the planner's tuning assumed, more or less for others. */
  readonly learning: number;
  readonly template: Readonly<Record<TemplateId, number>>;
  readonly part: Map<string, number>;
  /** Memory per (part, skill): stability in days and last practice. */
  readonly memory: Map<string, { s: number; last: number }>;
  /** What they know of the language's rules, where the run asks it (`SimulationOptions.rules`). */
  readonly rules?: Rules | undefined;
}

/**
 * A learner's rules (ADR 0172 §6): knowing an atom, they make it on any word; not knowing it, they recall the word's
 * form as they met it, else write another ending or none. A rule is learned from the words it is met on, each new
 * word saying more than one met again, and more by one they had to supply or tell apart than by one they read.
 */
interface Rules {
  readonly course: CourseView;
  readonly rng: Rng;
  /** How readily they generalize: the chance that one new word, read, gives them the rule. */
  readonly rate: number;
  readonly known: Set<string>;
  /** The words each atom was met on, `atom host`, with the memory of that form. */
  readonly forms: Map<string, { s: number; last: number }>;
}

/** How likely a learner who neither knows the atom nor recalls the form is to write it: seldom, but for the elsewhere form. REVIEW */
const GUESSED = 0.2;
const GUESSED_ELSE = 0.6;
/** How likely a learner who does not know that a word agrees, or where it stands, is to have it right: one value of two or three, one side of two. REVIEW */
const GUESSED_VALUE = 0.5;
/** What a word supplied right, or told apart, teaches beside one read; and one met before beside a new one. REVIEW */
const SUPPLIED = 3;
const AGAIN = 0.2;

/** The chance that every ending the card has the learner supply comes out right. */
const rulesP = (rules: Rules, ex: Exercise, now: number): number => {
  if (!supplies(ex.template, "asks" in ex ? ex.asks : undefined) && ex.template !== "tell-apart") return 1;
  const chance = (atom: string, host: string, guessed: number): number => {
    if (rules.known.has(atom)) return 1;
    const form = rules.forms.get(`${atom} ${host}`);
    const recalled = form === undefined ? 0 : Math.pow(0.9, (now - form.last) / DAY / form.s);
    return recalled + (1 - recalled) * guessed;
  };
  const words = atomsOf(rules.course, ex).reduce((p, { atom, host }) => p * chance(atom, host, atom.endsWith("|else") ? GUESSED_ELSE : GUESSED), 1);
  // The rules of its phrases the card has them supply, each pair of words once.
  const taught = phraseRules(rules.course);
  const pairs = new Map(phraseCredits(ex, rightOutcome(ex, rules.course.profiles), rules.course).flatMap((c) => (taught.has(c.atom) ? [[`${c.atom} ${pairKey(c)}`, c] as const] : [])));
  return [...pairs.values()].reduce((p, c) => p * chance(c.atom, pairKey(c), GUESSED_VALUE), words);
};

const learnRules = (rules: Rules, ex: Exercise, correct: boolean, now: number): void => {
  const works = correct && (supplies(ex.template, "asks" in ex ? ex.asks : undefined) || ex.template === "tell-apart");
  // A gate missed shows nothing (ADR 0173 §2).
  if (!correct && (ex.template === "gate-produce" || ex.template === "gate-understand")) return;
  const taught = phraseRules(rules.course);
  const pairs = (phrasePairs(rules.course).get("composed" in ex && ex.composed !== undefined ? ex.composed : ex.item) ?? []).filter((p) => taught.has(p.atom));
  const met = new Map([...atomsOf(rules.course, ex), ...pairs.map((p) => ({ atom: p.atom, host: pairKey(p) }))].map((m) => [`${m.atom} ${m.host}`, m] as const));
  for (const { atom, host } of met.values()) {
    const key = `${atom} ${host}`;
    const form = rules.forms.get(key);
    rules.forms.set(key, { s: form === undefined ? 1 : correct ? form.s * 1.5 : Math.max(0.3, form.s * 0.6), last: now });
    if (rules.rng.next() < rules.rate * (works ? SUPPLIED : 1) * (form === undefined ? 1 : AGAIN)) rules.known.add(atom);
  }
};

const TRUE_TEMPLATE: Readonly<Record<TemplateId, number>> = {
  "select-image": -1.2,
  "match-pairs": -1.0,
  "choose-translation": -0.6,
  "translate-tap.l2-l1": 0.0,
  "translate-tap.l1-l2": 0.4,
  "gap-fill": 0.2,
  "spelling-choice": 0.3,
  "char-read": 0.0,
  "reading-feature": 0.3,
  "reading-disambiguation": 0.8,
  vocalize: 0.0,
  "vocalize-build": 0.6,
  transcribe: 1.2,
  "complete-translation": 1.0,
  "translate-type.l1-l2": 1.4,
  "speak.tier-0": -1.0,
  speak: 0.6,
  "listen-speak": 0.8,
  "tone-identify": 1.0,
  "listen-select": -0.4,
  "minimal-pair": 0.1,
  "listen-tap": 0.6,
  "listen-type": 1.6,
  "story-choose": -0.6,
  "story-complete": -0.2,
  "story-arrange": 0.2,
  "letter-read": -1.0,
  "letter-pairs": -1.0,
  "word-read": -0.4,
  "word-write": 0.2,
  "parts-whole": 0.6,
  "word-build": 0.8,
  "tell-apart": 0.3,
  "whole-parts": 0.4,
  transform: 1.0,
  "compose-gloss": 1.4,
  "level-change": 1.0,
  "gate-produce": 1.6,
  "gate-understand": 0.8,
};

const gauss = (rng: Rng): number => Math.sqrt(-2 * Math.log(1 - rng.next())) * Math.cos(2 * Math.PI * rng.next());

const recall = (truth: Truth, key: string, now: number): number => {
  const m = truth.memory.get(key);
  return m === undefined ? 0 : Math.pow(0.9, (now - m.last) / DAY / m.s);
};

/** Recall of what the card asks (a blank's word, a pronunciation card's word); the rest is shown. */
const trueP = (truth: Truth, ex: Exercise, now: number, rng: Rng): number => {
  // A card that credits no word (one told apart) is answered by how well those it shows are known.
  const credited = creditedParts(ex);
  const asked = credited.length > 0 ? credited : ex.parts;
  const r = asked.length === 0 ? 0 : asked.reduce((s, part) => s + recall(truth, `${part}|${skillOf(ex.template, part)}`, now), 0) / asked.length;
  const parts = ex.parts.map((part) => {
    if (!truth.part.has(part)) truth.part.set(part, 0.4 * gauss(rng));
    return truth.part.get(part) as number;
  });
  const b = TRUE_TEMPLATE[ex.template] + (parts.length === 0 ? 0 : parts.reduce((a, c) => a + c, 0) / parts.length);
  const p = 1 / (1 + Math.exp(-(truth.theta - b + 2.5 * (r - 0.5))));
  return truth.rules === undefined ? p : p * rulesP(truth.rules, ex, now);
};

/**
 * How long an answer takes (ADR 0096): a fixed part and a part per part of the card, slower when recall is weak,
 * with the spread of a real learner, so the rating map's pace is exercised as in the app.
 */
const latencyOf = (ex: Exercise, p: number, rng: Rng): number => Math.round((2000 + 900 * ex.parts.length) * Math.exp(0.35 * gauss(rng)) * (1 + 0.8 * (1 - p)));

const practise = (truth: Truth, ex: Exercise, correct: boolean, now: number): void => {
  if (truth.rules !== undefined) learnRules(truth.rules, ex, correct, now);
  const grow = (gain: number): number => 1 + gain * truth.learning;
  for (const part of creditedParts(ex)) {
    const key = `${part}|${skillOf(ex.template, part)}`;
    const m = truth.memory.get(key);
    const s = m === undefined ? (correct ? truth.learning : 0.3) : correct ? m.s * (recall(truth, key, now) < 0.9 ? grow(1.5) : grow(0.2)) : Math.max(0.3, m.s * 0.4);
    truth.memory.set(key, { s, last: now });
  }
};

export interface Result {
  readonly firstTries: number;
  readonly correct: number;
  readonly sessions: number;
  readonly lessons: number;
  readonly predicted: number;
  readonly templates: Readonly<Record<string, number>>;
  readonly byMode: Readonly<Record<string, { n: number; ok: number; p: number }>>;
  /** The days the learner kept at it: `days`, or fewer where `until` held first. */
  readonly days: number;
  /** The atoms the learner truly knows at the end, where the run asks it (`rules`). */
  readonly knows?: ReadonlySet<string> | undefined;
}

export interface SimulationOptions {
  /**
   * How the learner picks sessions: "path" takes the next lesson, else a review when three cards
   * are due (the original acceptance runs); "continue" follows Continue at its pace (ADR 0105):
   * practice first once enough words are due, else the next lesson.
   */
  readonly follow?: "path" | "continue";
  /** How fast the learner's memories grow (1: as the planner was tuned). */
  readonly learning?: number;
  /** How many days the learner keeps at it: 30 for the acceptance runs, a year for `bench:replay`. */
  readonly days?: number;
  /** The hours (UTC) of the day's sessions: two, at 9:00 and 19:00, unless a run asks for more. */
  readonly hours?: readonly number[];
  /** The track the learner follows (ADR 0162); the main track where unset. */
  readonly track?: string;
  /** Card kinds every plan leaves out: a learner on a break from them, or a month without a kind, to compare with. */
  readonly exclude?: ReadonlySet<TemplateId>;
  /** Whether plans end with the gates open (ADR 0173): off as in the app until it shows them. */
  readonly gates?: boolean;
  /**
   * Where the learner's true ability stands among learners of `ability`, in standard deviations (`ABILITY_SD`),
   * in place of a draw: a sample that checks a mean can spread its learners evenly. The draw is still made, so
   * every later draw (each part's difficulty, each answer) is the same as without it.
   */
  readonly spread?: number;
  /**
   * A learner who already knows the first `placed` units (their parts long remembered) and takes the placement test
   * before the first day, answering a probe right where they know all its parts (ADR 0180 #282).
   */
  readonly placed?: number;
  /**
   * A learner who has to learn the rules too, by how readily they generalize (`Rules.rate`): without it, words and
   * their endings alone, as the planner's calibration was tuned.
   */
  readonly rules?: number;
  /** Stops at the end of the first day after which this holds of the learner's state: a check that needs only a start. */
  readonly until?: (state: LearnerState) => boolean;
}

/** The placement test taken by a learner who knows the first `k` units, logged as the app logs it. */
const place = (course: CourseView, k: number, seed: number, start: number, events: ReturnType<typeof eventFactory>, truth: Truth, apply: (e: LearnerEvent) => void): void => {
  const lessons = lessonNodes(course);
  const units = [...new Set(lessons.map((n) => n.unit.id))];
  const unitOf = new Map<string, number>();
  for (const n of lessons) for (const p of n.node.introduces) if (!unitOf.has(p)) unitOf.set(p, units.indexOf(n.unit.id));
  const known = (part: string): boolean => (unitOf.get(part) ?? -1) < k;
  const test = placementTest(course, seed);
  const firstTry = new Map<string, boolean>();
  const asked: { readonly ex: Exercise; readonly right: boolean }[] = [];
  for (let run = runTest(test.test, firstTry); !run.done; run = runTest(test.test, firstTry))
    for (const ex of run.next) {
      firstTry.set(ex.id, ex.parts.every(known));
      asked.push({ ex, right: ex.parts.every(known) });
    }
  const placed = placementOf(test, firstTry);
  const at = new Date(start - 3_600_000).toISOString();
  events.at(at);
  events.session();
  // Each answer logged as the app logs it: a gate passed in placement counts as a gate pass (ADR 0185).
  for (const { ex, right } of asked) apply(events.answer(ex, right, 1));
  const right = [...firstTry.values()].filter(Boolean).length;
  const done = events.completed("lesson", undefined, { exercises: firstTry.size, correctFirstTry: right, retries: 0 });
  const seeded = placedParts(course, placed);
  const written = new Set(placementEvidence(test, firstTry));
  apply({ ...done, mode: "placement", placed: [...placed], seeded, evidenced: seeded.filter((p) => written.has(p)) } as LearnerEvent);
  for (const part of lessons.flatMap((n) => n.node.introduces).filter(known))
    for (const skill of languageSkills(part)) truth.memory.set(`${part}|${skill}`, { s: 60, last: start });
};

/** How far learners of one nominal ability differ in their true ability (θ = ability + ABILITY_SD · z). */
export const ABILITY_SD = 0.2;

/** 30 days (or `days`) of a learner who follows the app; `onEvent` sees every event the device would log. */
export const simulate = (
  courseId: string,
  orthography: string | undefined,
  seed: number,
  ability: number,
  onEvent?: (e: LearnerEvent) => void,
  options: SimulationOptions = {},
): Result => {
  const course = options.track === undefined ? loadCourse(courseId, orthography) : onTrack(loadCourse(courseId, orthography), options.track);
  const events = eventFactory(course, manifestOf(courseId).id);
  const rng = seededRng(seed);
  const drawn = gauss(rng);
  // Draws of their own, so that the rest of the run draws as it does without them.
  const rules: Rules | undefined = options.rules === undefined ? undefined : { course, rng: seededRng(seed + 7919), rate: options.rules, known: new Set(), forms: new Map() };
  const truth: Truth = { theta: ability + ABILITY_SD * (options.spread ?? drawn), learning: options.learning ?? 1, template: TRUE_TEMPLATE, part: new Map(), memory: new Map(), rules };
  let state: LearnerState = emptyLearnerState();
  const log: LearnerEvent[] = [];
  const apply = (e: LearnerEvent): void => {
    state = applyEvents(state, [e]);
    if (course.builds === true) log.push(e);
    onEvent?.(e);
  };
  const nodes = lessonNodes(course).map((n) => n.node.id);
  let firstTries = 0;
  let correct = 0;
  let sessions = 0;
  let lessons = 0;
  let predicted = 0;
  const templates: Record<string, number> = {};
  const byMode: Record<string, { n: number; ok: number; p: number }> = {};
  const start = Date.parse("2026-01-01T00:00:00Z");
  if (options.placed !== undefined) place(course, options.placed, seed, start, events, truth, apply);
  const hours = options.hours ?? [9, 19];
  let day = 0;
  for (; day < (options.days ?? 30); day++) {
    if (day > 0 && options.until?.(state) === true) break;
    for (const [slot, hour] of hours.entries()) {
      let clock = start + day * DAY + hour * 3_600_000;
      const iso = (): string => new Date(clock).toISOString();
      // A learner who follows the path: the next lesson, else a review when something is due, else a
      // day off. One who follows Continue: practice first once its pace says so (ADR 0105).
      const next = nodes.find((n) => !state.completedNodes.includes(n));
      const pace = options.follow === "continue" ? paceOf(course, state, iso()) : undefined;
      const practice = pace !== undefined && pace.due > 0 && (practiceFirst(pace) || next === undefined);
      if (!practice && next === undefined && dueFacets(course, state, iso()).length < 3) continue;
      const request = next !== undefined && !practice ? ({ mode: "lesson", node: next } as const) : ({ mode: "review" } as const);
      const p = plan(course, state, request, { now: iso(), today: iso().slice(0, 10), seed: seed * 1000 + day * hours.length + slot, pace: pace?.band, gates: options.gates, atoms: remembersRules(course) ? replayAtoms(course, log) : undefined, ...(options.exclude === undefined ? {} : { exclude: options.exclude }) });
      if (p.exercises.length === 0) continue;
      sessions++;
      if (request.mode === "lesson") lessons++;
      events.at(iso());
      events.session();
      apply(events.started(request.mode, request.mode === "lesson" ? request.node : undefined, p.exercises.length));
      let firstRight = 0;
      let retries = 0;
      for (const [i, ex] of p.exercises.entries()) {
        predicted += p.predictions[i] ?? 0;
        const m = (byMode[request.mode] ??= { n: 0, ok: 0, p: 0 });
        m.n++;
        m.p += p.predictions[i] ?? 0;
        templates[ex.template] = (templates[ex.template] ?? 0) + 1;
        for (let attempt = 1; attempt <= 3; attempt++) {
          clock += 20_000;
          events.at(iso());
          const chance = trueP(truth, ex, clock, rng);
          const ok = rng.next() < chance;
          if (attempt === 1) {
            firstTries++;
            if (ok) {
              correct++;
              firstRight++;
              (byMode[request.mode] as { ok: number }).ok++;
            }
          } else retries++;
          // Each attempt is presented (with what it displays) and answered; first tries carry the
          // planner's p̂, logged in shadow mode (§9.3).
          const shadow = attempt === 1 ? { p: p.predictions[i] ?? 0.5, model: PERFORMANCE_MODEL } : undefined;
          apply(events.presented(ex, shadow));
          apply(events.answer(ex, ok, attempt, latencyOf(ex, chance, rng), attempt === 1 ? { p: p.predictions[i] ?? 0.5, model: PERFORMANCE_MODEL } : undefined));
          if (attempt === 1) practise(truth, ex, ok, clock);
          // A gate is asked once a session (ADR 0173 §2).
          if (ok || ex.template === "gate-produce" || ex.template === "gate-understand") break;
        }
      }
      clock += 5_000;
      events.at(iso());
      apply(events.completed(request.mode, request.mode === "lesson" ? request.node : undefined, { exercises: p.exercises.length, correctFirstTry: firstRight, retries }));
    }
  }
  return { firstTries, correct, sessions, lessons, predicted, templates, byMode, days: day, knows: rules?.known };
};
