/**
 * How far a learner is through a course's closed classes (ADR 0162 amendment): the grammar words a
 * closed-first track teaches before its vocabulary, a finite inventory with a real end. Each closed
 * lexeme of the bundle (`closed`) is known (every skill the course asks of it shown, as the word list
 * counts, ADR 0100), being learned (practised, not yet known), or not met; a zero morpheme (ADR 0159)
 * is shown with its word and never asked alone, so it is listed and never counted. Grouped by part of
 * speech (bound lexemes together), in the order the course teaches them; the track's closed phase is
 * counted by unit. Read from the log; nothing is recorded.
 */
import type { BundleLexeme, BundleUnit, TaggedText } from "@nabu/schema";
import { lexemesInOrder, type CourseView } from "../lesson/course.ts";
import type { Facet } from "../lesson/exercise.ts";
import { pathOf } from "./path.ts";
import { cardKey, parseCardKey, type LearnerState } from "./state.ts";
import { skillsAsked } from "./words.ts";

export type ClosedStatus = "known" | "learning" | "new" | "zero";

export interface ClosedItem {
  readonly lexeme: string;
  /** Its lemma in the orthography being learned; undefined for an affix the orthography writes only on its word. */
  readonly form: TaggedText | undefined;
  readonly gloss: TaggedText | undefined;
  readonly status: ClosedStatus;
}

export interface ClosedGroup {
  /** A UD part of speech, or `bound` for the affixes and zeros (`realises`). */
  readonly group: string;
  readonly items: readonly ClosedItem[];
}

export interface ClosedUnit {
  readonly unit: string;
  readonly title: TaggedText | undefined;
  readonly lessons: number;
  readonly done: number;
}

export interface ClosedProgress {
  readonly groups: readonly ClosedGroup[];
  /** Counted over every closed lexeme but the zeros. */
  readonly known: number;
  readonly learning: number;
  readonly new: number;
  readonly total: number;
  /** The units of the view's track before its first vocabulary unit; empty off a closed-first track. */
  readonly units: readonly ClosedUnit[];
}

const groupOf = (lexeme: BundleLexeme): string => lexeme.pos ?? "bound";

/** The closed-phase units of the track the view is on: those before its first `phase: vocabulary` unit. */
export const closedPhaseUnits = (course: CourseView): readonly BundleUnit[] => {
  const track = course.tracks?.find((t) => t.id === course.track);
  if (track?.kind !== "closed-first") return [];
  const own = course.units.filter((u) => u.track === track.id);
  const first = own.findIndex((u) => u.phase === "vocabulary");
  return first === -1 ? own : own.slice(0, first);
};

/** Whether the course has closed lexemes to show (its bundle marks them). */
export const hasClosedClasses = (course: CourseView): boolean => course.lexicon.lexemes.some((l) => l.closed === true);

export const closedProgress = (course: CourseView, state: LearnerState, facetsOff: ReadonlySet<Facet> = new Set()): ClosedProgress => {
  const orthography = course.orthography;
  const asked = skillsAsked(course, facetsOff);
  const practised = new Set<string>();
  for (const [key, card] of Object.entries(state.cards)) {
    const ref = parseCardKey(key);
    if (card.reps > 0 && (ref.orthography === undefined || ref.orthography === orthography)) practised.add(ref.part);
  }
  // The course's order first, then any closed lexeme no node of this view introduces, by id.
  const ordered = lexemesInOrder(course).filter((l) => l.closed === true);
  const seen = new Set(ordered.map((l) => l.id));
  const rest = course.lexicon.lexemes.filter((l) => l.closed === true && !seen.has(l.id)).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const groups = new Map<string, ClosedItem[]>();
  let known = 0;
  let learning = 0;
  let unmet = 0;
  for (const lexeme of [...ordered, ...rest]) {
    let status: ClosedStatus;
    if (lexeme.zero === true) status = "zero";
    else {
      const skills = asked(lexeme.id);
      if (skills.length > 0 && skills.every((s) => state.shown[cardKey(lexeme.id, s, orthography)] !== undefined)) status = "known";
      else if (practised.has(lexeme.id)) status = "learning";
      else status = "new";
    }
    if (status === "known") known++;
    else if (status === "learning") learning++;
    else if (status === "new") unmet++;
    const group = groupOf(lexeme);
    const items = groups.get(group) ?? [];
    items.push({ lexeme: lexeme.id, form: lexeme.forms?.[orthography]?.[0], gloss: lexeme.gloss?.[course.supportKey], status });
    groups.set(group, items);
  }
  const path = pathOf(course, state);
  const units = closedPhaseUnits(course).map((unit): ClosedUnit => {
    const lessons = path.filter((n) => n.unit === unit.id && n.kind === "lesson");
    return { unit: unit.id, title: unit.title?.[course.supportKey], lessons: lessons.length, done: lessons.filter((n) => n.status === "done").length };
  });
  return { groups: [...groups].map(([group, items]) => ({ group, items })), known, learning, new: unmet, total: known + learning + unmet, units };
};
