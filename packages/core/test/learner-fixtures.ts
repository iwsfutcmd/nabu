/** Shared helpers for learner tests: courses from the built bundles (pnpm bundles), and event builders. */
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { AliasTable, BundleManifest, LearnerEvent, PartCredit, PhraseCredit, Prediction } from "@nabu/schema";
import { creditOf, practised, rightCredits, rightOutcome } from "../src/learner/credit.ts";
import { exerciseRefOf } from "../src/learner/events.ts";
import { phraseCredits } from "../src/learner/phrases.ts";
import { displayedBefore, displayedWith, lexemesById, readCourse, type CourseView, type Exercise } from "../src/lesson/index.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const BUNDLES = join(ROOT, "apps/web/public/bundles");
const numberingSystems = JSON.parse(readFileSync(join(ROOT, "packages/i18n/src/generated/numbering-systems.json"), "utf8")) as Record<string, string>;

export const manifestOf = (id: string): BundleManifest => JSON.parse(readFileSync(join(BUNDLES, id, "manifest.json"), "utf8")) as BundleManifest;

/** What each KC id of a course became (its bundle's alias table): what `upgrade` reads. */
export const aliasesOf = (id: string): AliasTable => {
  const file = manifestOf(id).files.find((f) => f.role === "aliases");
  if (file === undefined) throw new Error(`the bundle of ${id} has no alias table`);
  return JSON.parse(readFileSync(join(BUNDLES, id, file.path), "utf8")) as AliasTable;
};

/** A course from its committed bundle: every test's one loader. */
export const loadCourse = (id: string, orthography?: string): CourseView => {
  const course = readCourse((path) => JSON.parse(readFileSync(join(BUNDLES, id, path), "utf8")) as unknown, numberingSystems, orthography);
  if (!course.ok) throw new Error(JSON.stringify(course.error));
  return course.value;
};

/** Deterministic UUID-shaped ids for tests (version nibble 7). */
export const idFactory = (prefix = 0): (() => string) => {
  let n = 0;
  return () => {
    n++;
    const hex = (prefix * 1e9 + n).toString(16).padStart(12, "0");
    return `00000000-0000-7000-8000-${hex}`;
  };
};

export interface EventFactory {
  readonly at: (iso: string) => void;
  readonly session: () => string;
  readonly started: (mode: "lesson" | "review" | "mistakes" | "script", node: string | undefined, exercises: number) => LearnerEvent;
  /** A card presented, with what it displays (ADR 0146), as the player logs it. */
  readonly presented: (ex: Exercise, prediction?: Prediction) => LearnerEvent;
  readonly answer: (ex: Exercise, correct: boolean, attempt: number, latencyMs?: number, prediction?: Prediction) => LearnerEvent;
  readonly completed: (mode: "lesson" | "review" | "mistakes" | "script", node: string | undefined, summary: { exercises: number; correctFirstTry: number; retries: number }) => LearnerEvent;
}

/**
 * The credits the player logs for a whole answer: `creditOf`, as `learnerEventOf` calls it, for an
 * answer exactly right (`rightCredits`' outcome: a typed answer typed as shown, so each of its words'
 * spelling leftovers is shown, ADR 0148) or wrong as a whole, the skills the course does not
 * practise left out.
 */
const creditsOf = (course: CourseView, ex: Exercise, correct: boolean): PartCredit[] =>
  correct
    ? [...rightCredits(course, ex, true)]
    : creditOf(ex, { verdict: "WRONG", notes: [] }, course.profiles, lexemesById(course)).filter((c) => practised(course, c.skill));

/** What an answer exactly right says of its phrases' rules, as the player logs it. */
const phrasesRight = (course: CourseView, ex: Exercise): { phrases?: PhraseCredit[] } => {
  const phrases = phraseCredits(ex, rightOutcome(ex, course.profiles), course);
  return phrases.length > 0 ? { phrases: [...phrases] } : {};
};

/** What a card displays, or nothing for a card a test made by hand without its texts. */
const shownBy = (show: () => ReturnType<typeof displayedBefore>): ReturnType<typeof displayedBefore> => {
  try {
    return show();
  } catch {
    return [];
  }
};

/** Builds valid learner events for one course, with a settable clock. */
export const eventFactory = (course: CourseView, bundle: string): EventFactory => {
  const nextId = idFactory();
  let now = "2026-01-01T09:00:00.000Z";
  let session = nextId();
  const base = () => ({
    id: nextId(),
    schema: 2 as const,
    device: "test",
    course: course.id,
    orthography: course.orthography as Exclude<LearnerEvent, { type: "goal_set" | "track_chosen" }>["orthography"],
    support: course.supportKey,
    bundle,
    session,
    clientTime: now,
    localDate: now.slice(0, 10),
    tz: "UTC",
  });
  return {
    at: (iso) => {
      now = iso;
    },
    session: () => {
      session = nextId();
      return session;
    },
    started: (mode, node, exercises) => ({ ...base(), type: "session_started", mode, ...(node === undefined ? {} : { node }), seed: 1, exercises, planner: "test" }),
    presented: (ex, prediction) => ({
      ...base(),
      type: "exercise_presented",
      exercise: exerciseRefOf(ex),
      ...(prediction === undefined ? {} : { prediction }),
      displayed: shownBy(() => displayedBefore(course, ex)),
    }),
    answer: (ex, correct, attempt, latencyMs = 4000, prediction) => ({
      ...base(),
      type: "answer_submitted",
      exercise: exerciseRefOf(ex),
      attempt,
      // Self-rated speaking (tier 0) carries the learner's rating, as the player logs it (ADR 0099).
      input: { method: "choice", latencyMs, ...(ex.template === "speak.tier-0" ? { selfRating: correct ? ("good" as const) : ("again" as const) } : {}) },
      // A missed gate (ADR 0173 §3) logs what it missed: here what it tests, nothing else named.
      outcome: { kind: correct ? "CORRECT" : "WRONG", notes: [], labels: [], parts: creditsOf(course, ex, correct), ...(correct && phrasesRight(course, ex)), ...(!correct && (ex.template === "gate-produce" || ex.template === "gate-understand") ? { gate: { tested: true, others: [] } } : {}) },
      ...(prediction === undefined ? {} : { prediction }),
      // What the answer adds to what the card displayed (ADR 0146), as the player logs it.
      displayed: shownBy(() => displayedWith(course, ex)),
    }),
    completed: (mode, node, summary) => ({
      ...base(),
      type: "session_completed",
      mode,
      ...(node === undefined ? {} : { node }),
      summary: { completed: true, exercises: summary.exercises, correctFirstTry: summary.correctFirstTry, retries: summary.retries, skipped: 0 },
    }),
  };
};
