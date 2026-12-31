/**
 * From the player's events to the learner event log (gameplan §9.6). The shell
 * supplies what core may not compute itself: ids, the clock, the time zone,
 * the device, the measured latency. Credit is assigned here (§8.5), once, at
 * answer time; projections fold the result.
 */
import type { AnswerSubmitted, ExerciseRef, LearnerEvent, OrthographyId, PartId, Prediction, ProgressReset } from "@nabu/schema";
import { lessonNodes } from "../lesson/nodes.ts";
import { lexemesById, spellingsIn, type CourseView } from "../lesson/course.ts";
import { displayedBefore, displayedIn, displayedWith } from "../lesson/displayed.ts";
import type { Exercise, Outcome } from "../lesson/exercise.ts";
import type { LessonEvent } from "../lesson/player.ts";
import { TEMPLATES } from "../lesson/templates.ts";
import { creditOf, gateAlsoOf, gateMissOf, gateWrites, practised, readingOf, TYPED_SENTENCE } from "./credit.ts";
import { phraseCredits } from "./phrases.ts";

export { practised };

export interface EventMeta {
  readonly id: string;
  /** Device clock, ISO 8601 with offset. */
  readonly clientTime: string;
  readonly localDate: string;
  readonly tz: string;
  readonly device: string;
  readonly user?: string | undefined;
  readonly session: string;
  readonly bundle: string;
}

export interface SessionMeta {
  readonly mode: "lesson" | "review" | "mistakes" | "placement" | "story";
  readonly node?: string | undefined;
  readonly seed: number;
  readonly planner: string;
}


/** What the placed nodes introduce (ADR 0111): lexemes, feature values, rules and letters, once each, in path order. */
export const placedParts = (course: CourseView, placed: readonly string[]): PartId[] => {
  const nodes = new Set(placed);
  return [...new Set(lessonNodes(course).flatMap((n) => (nodes.has(n.node.id) ? n.node.introduces : [])))];
};

const placedFields = (course: CourseView, placed: readonly string[], evidence: readonly string[] | undefined) => {
  const seeded = placedParts(course, placed);
  if (evidence === undefined) return { placed: [...placed], seeded };
  const written = new Set(evidence);
  return { placed: [...placed], seeded, evidenced: seeded.filter((p) => written.has(p)) };
};

/**
 * "Start this course over": a progress_reset event for the course, stamped by the shell like any
 * other. Replay forgets what came before it in this course; XP and the game state stay.
 */
export const progressResetOf = (course: CourseView, meta: EventMeta): ProgressReset => ({
  id: meta.id,
  type: "progress_reset",
  schema: 2,
  device: meta.device,
  ...(meta.user === undefined ? {} : { user: meta.user }),
  course: course.id,
  orthography: course.orthography as OrthographyId,
  support: course.supportKey,
  bundle: meta.bundle,
  session: meta.session,
  clientTime: meta.clientTime,
  localDate: meta.localDate,
  tz: meta.tz,
});

/** 1 for a first try, n for the n-th time an exercise comes back after a mistake. */
export const attemptOf = (exerciseId: string): number => {
  const at = exerciseId.lastIndexOf("#");
  return at < 0 ? 1 : Number(exerciseId.slice(at + 1));
};

const METHOD: Readonly<Record<string, AnswerSubmitted["input"]["method"]>> = { choice: "choice", tiles: "tiles", text: "text", pairs: "pairs", voice: "voice" };

/**
 * What was presented; a fill-in says what it asked (ADR 0132), so its mistake is asked again as the
 * same question; a reading card its tradition, where it names one (ADR 0138).
 */
export const exerciseRefOf = (ex: Exercise): ExerciseRef => {
  const reading = readingOf(ex);
  return {
    id: ex.id,
    template: ex.template,
    item: ex.item,
    parts: [...ex.parts],
    ...((ex.template === "gap-fill" || ex.template === "story-complete") && ex.asks !== undefined ? { asks: ex.asks } : {}),
    ...(reading === undefined ? {} : { reading }),
    ...(ex.template === "transform" || ex.template === "compose-gloss" ? { composed: ex.composed } : {}),
    // A gate says what it tested (ADR 0173): the fold reads its standings from the log alone.
    ...(ex.template === "gate-produce" || ex.template === "gate-understand"
      ? { gate: { target: ex.gate.target, direction: ex.gate.direction, ...(ex.gate.host !== undefined && { host: ex.gate.host }), ...(ex.gate.also !== undefined && ex.gate.also.length > 0 && { also: ex.gate.also.map((a) => a.target) }) } }
      : {}),
  };
};

/**
 * A gate's outcome (ADR 0173 §3, Rulings of 2026-12-15): a miss says whether what it tests was missed and
 * the other parts to bump; either says, where the answer does not write the target on its tested words
 * (`unwritten`), that it is no evidence of the target: right, it is neither a pass nor a miss of it, and a
 * claim or the judge accepting a miss credits nothing of it either.
 */
const gateOutcome = (ex: Exercise, graded: Outcome, course: CourseView): { readonly gate?: { tested: boolean; others: PartId[]; unwritten?: true; alsoUnwritten?: string[]; alsoMissed?: string[] } } => {
  const also = gateAlsoOf(ex, graded, course.profiles);
  const extra = {
    ...(gateWrites(ex, graded, course.profiles) === false && { unwritten: true as const }),
    ...(also.unwritten.length > 0 && { alsoUnwritten: [...also.unwritten] }),
    ...(also.missed.length > 0 && { alsoMissed: [...also.missed] }),
  };
  const miss = gateMissOf(ex, graded, course.profiles);
  if (miss !== undefined) return { gate: { tested: miss.tested, others: [...miss.others], ...extra } };
  return Object.keys(extra).length > 0 ? { gate: { tested: false, others: [], ...extra } } : {};
};

/** Whose form each spelling of a typed card's orthography is, for the credit of an accepted line that leaves an ending out (#592). */
const spelledIn = (course: CourseView, ex: Exercise) =>
  TYPED_SENTENCE.has(ex.template) && "orthography" in ex && course.profiles.has(ex.orthography) ? spellingsIn(course, ex.orthography).lexemes : undefined;

/**
 * The learner event for a player event, or undefined for none. `latencyMs` and
 * `prediction` belong to answers, `placed` to a finished placement test;
 * `session` describes the session for its start and end events.
 */
export const learnerEventOf = (
  e: LessonEvent,
  course: CourseView,
  meta: EventMeta,
  session: SessionMeta,
  extra: { readonly latencyMs?: number; readonly prediction?: Prediction; readonly placed?: readonly string[]; readonly evidenced?: readonly string[] } = {},
): LearnerEvent | undefined => {
  const base = {
    id: meta.id,
    schema: 2 as const,
    device: meta.device,
    ...(meta.user === undefined ? {} : { user: meta.user }),
    course: course.id,
    orthography: course.orthography as OrthographyId,
    support: course.supportKey,
    bundle: meta.bundle,
    session: meta.session,
    clientTime: meta.clientTime,
    localDate: meta.localDate,
    tz: meta.tz,
  };
  const node = session.node === undefined ? {} : { node: session.node };
  switch (e.type) {
    case "session_started":
      return { ...base, type: "session_started", mode: session.mode, ...node, seed: session.seed, exercises: e.exercises, planner: session.planner };
    case "exercise_presented":
      // What the card shows (ADR 0146: seen is logged), an empty list where it shows nothing yet.
      return { ...base, type: "exercise_presented", exercise: exerciseRefOf(e.ex), ...(extra.prediction === undefined ? {} : { prediction: extra.prediction }), displayed: displayedBefore(course, e.ex, e.beside) };
    case "answer_submitted": {
      const response = e.response;
      const phrases = phraseCredits(e.ex, e.graded, course);
      return {
        ...base,
        type: "answer_submitted",
        exercise: exerciseRefOf(e.ex),
        attempt: attemptOf(e.ex.id),
        input: {
          method: METHOD[TEMPLATES[e.ex.template].modality.input] ?? "choice",
          latencyMs: Math.max(0, Math.round(extra.latencyMs ?? 0)),
          ...(response.tag === "text" ? { raw: response.text } : {}),
          ...(response.tag === "self-rating" ? { selfRating: response.rating } : {}),
          // A word looked up on the card before answering (D16): the fold rates the answer Hard at best.
          ...(e.hinted === true ? { hinted: true as const } : {}),
        },
        // What the miss is (ADR 0148), and the fixed correspondences an orthographic miss was against.
        outcome: {
          kind: e.graded.verdict,
          notes: [...e.graded.notes],
          labels: [...(e.graded.labels ?? [])],
          ...(e.graded.correspondences !== undefined && e.graded.correspondences.length > 0 ? { correspondences: [...e.graded.correspondences] } : {}),
          parts: creditOf(e.ex, e.graded, course.profiles, lexemesById(course), spelledIn(course, e.ex)).filter((c) => practised(course, c.skill)),
          ...gateOutcome(e.ex, e.graded, course),
          ...(phrases.length > 0 && { phrases: [...phrases] }),
        },
        ...(extra.prediction === undefined ? {} : { prediction: extra.prediction }),
        // What the answer adds to what the card showed: its solution, what the answered card reveals.
        displayed: displayedWith(course, e.ex, e.beside),
      };
    }
    case "exercise_skipped":
      return { ...base, type: "exercise_skipped", exercise: exerciseRefOf(e.ex), attempt: attemptOf(e.ex.id), reason: e.reason };
    // The claim or the judge's revision behind it is the learner event (ADR 0052, 0113).
    case "answer_revised":
      return undefined;
    case "story_line_read":
      return { ...base, type: "story_line_read", story: e.story, line: e.line, displayed: displayedIn(course, e.texts) };
    case "session_completed":
      return {
        ...base,
        type: "session_completed",
        mode: session.mode,
        ...node,
        summary: { ...e.summary },
        // A placement test's nodes, what they introduce for the fold to seed (ADR 0111), and which of those its right
        // answers wrote (ADR 0180 #282).
        ...(extra.placed === undefined ? {} : placedFields(course, extra.placed, extra.evidenced)),
      };
  }
};
