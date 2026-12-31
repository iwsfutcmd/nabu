/**
 * What a card says of its sentence beside its meaning (ADR 0147: `toldOf`), and the speech level its answer is in.
 *
 * How a prompt into the target names the speech level its answer is in (ADR 0175, the owner's answer 2: "Start with
 * level alone, then transition into situations, as to teach when to use which level"). A unit's `registerPrompt`
 * says how: `level` names the levels (the default), `situation` a situation that calls for one of them (the course's
 * `situations`), `mixed` either, by the sentence. The choice is seeded by the sentence's id, so a card asks the same
 * on every device and every visit.
 */
import type { BundleSentence, BundleUnit, Persons, RegisterPrompt, TaggedText } from "@nabu/schema";
import type { CourseView } from "./course.ts";
import { promptRegisters, sentenceNotes, sentencePersons } from "./lexemes.ts";
import { fnv1a } from "./rng.ts";

export interface PromptLevel {
  /** The levels the answer is in, where the course teaches several and the sentence is not right in all. */
  readonly registers?: readonly string[];
  /** A situation that calls for one of them, named in their place until the card is answered. */
  readonly situation?: string;
}

const modes = new WeakMap<CourseView, ReadonlyMap<string, RegisterPrompt>>();

/** How a sentence's unit names levels: its lessons', gates' and composed sentences' alike. */
const modeOf = (course: CourseView, id: string): RegisterPrompt => {
  let index = modes.get(course);
  if (index === undefined) {
    const built = new Map<string, RegisterPrompt>();
    const add = (u: BundleUnit): void => {
      const mode = u.registerPrompt;
      if (mode === undefined || mode === "level") return;
      for (const s of [...u.sentences, ...(u.gates ?? []), ...(u.composed ?? [])]) built.set(s.id, mode);
    };
    course.units.forEach(add);
    index = built;
    modes.set(course, index);
  }
  return index.get(id) ?? "level";
};

export const promptLevel = (course: CourseView, s: BundleSentence): PromptLevel => {
  const registers = promptRegisters(course.registers, s);
  if (registers === undefined) return {};
  const mode = modeOf(course, s.id);
  const fitting = (course.situations ?? []).filter((x) => registers.includes(x.register));
  const seed = fnv1a(s.id);
  const named = mode === "situation" || (mode === "mixed" && seed % 2 === 1);
  const situation = named && fitting.length > 0 ? fitting[(seed >>> 1) % fitting.length] : undefined;
  return { registers, ...(situation !== undefined && { situation: situation.id }) };
};

/** What a card shows of a sentence's tags beside its meaning, whichever of its words it asks (ADR 0147). */
export interface Told {
  readonly persons?: Persons;
  readonly notes?: readonly TaggedText[];
}

/**
 * The sentence's speaker and addressee, and the situations its author wrote (in the support language), for an exercise
 * that writes it, or a word of it, in the target language.
 */
export const toldOf = (course: CourseView, s: BundleSentence): Told => {
  const persons = sentencePersons(s);
  const notes = sentenceNotes(s, course.supportKey);
  return { ...(persons !== undefined && { persons }), ...(notes.length > 0 && { notes }) };
};
