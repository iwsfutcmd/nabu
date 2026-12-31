/**
 * Old memories of lexemes a course has cut otherwise since (ADR 0167): what a log credited to a lexeme
 * its sentence no longer has is credited to what that sentence has in its place (es `1sg` in *compré*
 * is `pret.1sg` now, in *hablo* `pres.1sg`). A course's alias table lists what each such lexeme became
 * (courses/<id>/aliases.yaml, `moved`).
 *
 * The log itself keeps what was logged: this is a reading of it, done where a log is folded for a
 * learner, with the course at hand. So an event a device of an older build sends later is read alike,
 * and a table put right later puts the memories right. `replay` reads no course, and what a device and
 * the server compare is the fold of the log as it stands.
 *
 * - A part its sentence (or story line) still has is itself: an event logged since the cut is unchanged.
 * - One it does not have is each of its successors the sentence has. Where it has none, or the item is
 *   no sentence of the course now, the part is itself while the lexicon has it, else its successor
 *   where it has only one, else nothing: it never says more than the log can vouch for.
 * - A placement's seeds are what the table says (`seeds`), else as where no sentence is known.
 * - Two credits that are one part now are one: wrong if either was, else right if either was.
 * - An atom only named otherwise now (`renamed`: a gate's target is one) is read by its new name first.
 * - What a part says of its lexeme after a bar (a stem, a class) moves only with a lexeme that has one successor.
 */
import type { ExerciseRef, LearnerEvent, LexemeId, Moved, PartCredit, PartId } from "@nabu/schema";
import type { CourseView } from "../lesson/course.ts";
import { replay, type LearnerState } from "./state.ts";

const baseOf = (part: string): string => part.split("|", 1)[0] ?? part;

interface Index {
  /** Each sentence's, gate sentence's, composed sentence's and story line's parts now, every track's. */
  readonly items: ReadonlyMap<string, ReadonlySet<string>>;
  readonly lexemes: ReadonlySet<string>;
}

const indexes = new WeakMap<CourseView["lexicon"], Index>();

const indexOf = (course: CourseView): Index => {
  const known = indexes.get(course.lexicon);
  if (known !== undefined) return known;
  const items = new Map<string, ReadonlySet<string>>();
  for (const unit of course.allUnits ?? course.units) {
    for (const s of [...unit.sentences, ...(unit.gates ?? []), ...(unit.composed ?? []), ...(unit.builds ?? []), ...(unit.contrasts ?? [])]) items.set(s.id, new Set(s.parts));
    for (const story of unit.stories ?? [])
      story.steps.forEach((step, i) => {
        if (step.line !== undefined) items.set(`${story.id}#${String(i)}`, new Set(step.line.parts));
      });
  }
  const index = { items, lexemes: new Set<string>(course.lexicon.lexemes.map((l) => l.id)) };
  indexes.set(course.lexicon, index);
  return index;
};

const unique = <T>(xs: readonly T[]): T[] => [...new Set(xs)];

const RANK: Readonly<Record<PartCredit["status"], number>> = { given: 0, right: 1, wrong: 2 };

const credits = (parts: readonly PartCredit[], to: (part: PartId) => readonly PartId[]): PartCredit[] => {
  const out = new Map<string, PartCredit>();
  for (const credit of parts)
    for (const part of to(credit.part)) {
      const key = `${part} ${credit.skill}`;
      const known = out.get(key);
      if (known === undefined || RANK[credit.status] > RANK[known.status]) out.set(key, { ...credit, part });
    }
  return [...out.values()];
};

/** The log with each part named as `course` cuts it now; the same log where the course has moved nothing. */
export const asCutNow = (events: readonly LearnerEvent[], course: CourseView): readonly LearnerEvent[] => {
  const renamed = course.renamed === undefined ? events : asNamedNow(events, course.renamed);
  return course.moved === undefined ? renamed : asMoved(renamed, course, course.moved);
};

/** The log with each atom by its name now, wherever an event names one: a gate's targets and the parts it credits. */
const asNamedNow = (events: readonly LearnerEvent[], names: Readonly<Record<string, string>>): readonly LearnerEvent[] => {
  const to = <T extends string>(id: T): T => (Object.hasOwn(names, id) ? (names[id] as T) : id);
  const refOf = (ex: ExerciseRef): ExerciseRef => ({
    ...ex,
    parts: ex.parts.map(to),
    ...(ex.gate !== undefined && { gate: { ...ex.gate, target: to(ex.gate.target), ...(ex.gate.also !== undefined && { also: ex.gate.also.map(to) }) } }),
  });
  return events.map((e): LearnerEvent => {
    switch (e.type) {
      case "exercise_presented":
      case "exercise_skipped":
      case "answer_reported":
        return { ...e, exercise: refOf(e.exercise) };
      case "answer_submitted": {
        const { gate } = e.outcome;
        return {
          ...e,
          exercise: refOf(e.exercise),
          outcome: {
            ...e.outcome,
            parts: e.outcome.parts.map((c) => ({ ...c, part: to(c.part) })),
            ...(e.outcome.phrases !== undefined && { phrases: e.outcome.phrases.map((p) => ({ ...p, shows: to(p.shows), decides: to(p.decides) })) }),
            ...(gate !== undefined && {
              gate: {
                ...gate,
                others: gate.others.map(to),
                ...(gate.alsoUnwritten !== undefined && { alsoUnwritten: gate.alsoUnwritten.map(to) }),
                ...(gate.alsoMissed !== undefined && { alsoMissed: gate.alsoMissed.map(to) }),
              },
            }),
          },
        };
      }
      case "outcome_revised":
        return { ...e, outcome: { ...e.outcome, parts: e.outcome.parts.map((c) => ({ ...c, part: to(c.part) })) } };
      default:
        return e;
    }
  });
};

const asMoved = (events: readonly LearnerEvent[], course: CourseView, table: NonNullable<CourseView["moved"]>): readonly LearnerEvent[] => {
  const { items, lexemes } = indexOf(course);
  const movedOf = (part: PartId): Moved | undefined => table[baseOf(part)];
  const elsewhere = (part: PartId, moved: Moved): readonly PartId[] => {
    if (lexemes.has(baseOf(part))) return [part];
    const [only, ...more] = moved.becomes;
    return only === undefined || more.length > 0 ? [] : [`${only}${part.slice(baseOf(part).length)}`];
  };
  const inItem =
    (has: ReadonlySet<string> | undefined) =>
    (part: PartId): readonly PartId[] => {
      const moved = movedOf(part);
      if (moved === undefined || has?.has(baseOf(part)) === true) return [part];
      const there = has === undefined || part.includes("|") ? [] : moved.becomes.filter((b) => has.has(b));
      return there.length > 0 ? there : elsewhere(part, moved);
    };
  const itemOf = (ex: ExerciseRef): ReadonlySet<string> | undefined => items.get(ex.composed ?? ex.item);
  const refOf = (ex: ExerciseRef): ExerciseRef => ({ ...ex, parts: unique(ex.parts.flatMap(inItem(itemOf(ex)))) });
  const seeds = (parts: readonly PartId[]): PartId[] =>
    unique(
      parts.flatMap((part) => {
        const moved = movedOf(part);
        return moved === undefined ? [part] : (moved.seeds ?? elsewhere(part, moved));
      }),
    );
  // A revision names the answer it revises, which says of what sentence its credits are.
  const answered = new Map<string, ReadonlySet<string> | undefined>();
  for (const e of events) if (e.type === "answer_submitted") answered.set(e.id, itemOf(e.exercise));
  return events.map((e): LearnerEvent => {
    switch (e.type) {
      case "exercise_presented":
      case "exercise_skipped":
      case "answer_reported":
        return { ...e, exercise: refOf(e.exercise) };
      case "answer_submitted": {
        const to = inItem(itemOf(e.exercise));
        const { gate, phrases } = e.outcome;
        // A word of a pair is one lexeme: the one that stands in its place there.
        const word = (id: LexemeId): LexemeId => (to(id)[0]) ?? id;
        return {
          ...e,
          exercise: refOf(e.exercise),
          outcome: { ...e.outcome, parts: credits(e.outcome.parts, to), ...(phrases !== undefined && { phrases: phrases.map((p) => ({ ...p, shows: word(p.shows), decides: word(p.decides) })) }), ...(gate !== undefined && { gate: { ...gate, others: unique(gate.others.flatMap(to)) } }) },
        };
      }
      case "outcome_revised":
        return { ...e, outcome: { ...e.outcome, parts: credits(e.outcome.parts, inItem(answered.get(e.answer))) } };
      case "session_completed":
        return { ...e, ...(e.seeded !== undefined && { seeded: seeds(e.seeded) }), ...(e.evidenced !== undefined && { evidenced: seeds(e.evidenced) }) };
      default:
        return e;
    }
  });
};

/** What a learner knows of `course`: the state their log of it projects to, each part as the course cuts it now. */
export const replayFor = (course: CourseView, events: readonly LearnerEvent[]): LearnerState => replay(asCutNow(events, course));
