/**
 * Restoring progress and preferences from a backup (S6 in the 2026-11 review, extended with
 * selective import): reads a portable backup (`nabu-backup.json`), a legacy event log
 * (`nabu-events.jsonl`), or an account download (`{events: [...]}`). Every event is checked against
 * the event schema, as the server checks uploads; pre-lexical events (schema 1) are checked against
 * their own schema and rewritten via core's `upgradeLog` (`inNewShape`).
 *
 * The learner sees every section of the backup (each course's progress, the weekly goal, the device
 * preferences) and takes or skips each. Events are only added, by id: the device's log is never cut
 * (ADR 0049), so taking the same backup twice changes nothing, and with an account the next sync sends
 * what came in. Preferences may also overwrite this device's own.
 */
import { upgradeLog } from "@nabu/core/learner";
import type { AliasTable, LearnerEvent, LearnerEventV1 } from "@nabu/schema";
import {
  applyDevicePreferences,
  BACKUP_FORMAT,
  parseBackupPreferences,
  preferenceCount,
  preferencesDiff,
  readDevicePreferences,
  type DevicePreferences,
  type StorageLike,
} from "./backup.ts";
import type { EventStore } from "./store.ts";

export interface EventsFile {
  /** The file's learner events, each once (by id), in file order. */
  readonly events: readonly LearnerEvent[];
  /** Its events of before the lexical model, each once (by id), in file order: to be rewritten (`inNewShape`). */
  readonly old: readonly LearnerEventV1[];
  /** Lines (or entries) that are not learner events of either shape. */
  readonly invalid: number;
}

export interface BackupFile extends EventsFile {
  /** Device preferences from a `nabu-backup` file, when present and non-empty. */
  readonly preferences: DevicePreferences | undefined;
  /** True when the input was a structured `nabu-backup` object. */
  readonly isBackup: boolean;
}

interface ParsedInput {
  readonly values: readonly unknown[] | undefined;
  readonly preferences: DevicePreferences | undefined;
  readonly isBackup: boolean;
}

/** The values a file holds: one JSON value (a backup, a list, an account file, an event), else JSON lines. */
const parseInput = (text: string): ParsedInput => {
  try {
    const value = JSON.parse(text) as unknown;
    if (Array.isArray(value)) return { values: value as unknown[], preferences: undefined, isBackup: false };
    if (typeof value === "object" && value !== null) {
      const record = value as Readonly<Record<string, unknown>>;
      const isBackup = record["format"] === BACKUP_FORMAT;
      const rawPrefs = isBackup ? parseBackupPreferences(record["preferences"]) : undefined;
      const preferences = preferenceCount(rawPrefs) > 0 ? rawPrefs : undefined;
      if (Array.isArray(record["events"])) {
        return { values: record["events"] as unknown[], preferences, isBackup };
      }
      if (isBackup) return { values: [], preferences, isBackup };
    }
    return { values: [value], preferences: undefined, isBackup: false };
  } catch {
    // Not one value: JSON lines, each read on its own (a line that is not JSON counts as invalid).
    return { values: undefined, preferences: undefined, isBackup: false };
  }
};

const UNREADABLE = Symbol("unreadable");

/**
 * Reads a downloaded file's text: its valid learner events, those valid in the shape of before the
 * lexical model (where `validOld` is given), and how many entries were neither.
 */
export const readEventsFile = (text: string, valid: (value: unknown) => value is LearnerEvent, validOld?: (value: unknown) => value is LearnerEventV1): EventsFile => {
  const { events, old, invalid } = readBackupFile(text, valid, validOld);
  return { events, old, invalid };
};

/**
 * Reads a backup file or pasted backup text: its valid learner events (new and pre-lexical), any
 * invalid entries, and any portable device preferences it holds.
 */
export const readBackupFile = (text: string, valid: (value: unknown) => value is LearnerEvent, validOld?: (value: unknown) => value is LearnerEventV1): BackupFile => {
  const parsed = parseInput(text);
  const values =
    parsed.values ??
    text
      .split(/\r?\n/u)
      .filter((line) => line.trim() !== "")
      .map((line): unknown => {
        try {
          return JSON.parse(line) as unknown;
        } catch {
          return UNREADABLE;
        }
      });
  const events = new Map<string, LearnerEvent>();
  const old = new Map<string, LearnerEventV1>();
  let invalid = 0;
  for (const value of values) {
    if (value !== UNREADABLE && valid(value)) {
      if (!events.has(value.id)) events.set(value.id, value);
    } else if (value !== UNREADABLE && validOld?.(value) === true) {
      if (!old.has(value.id)) old.set(value.id, value);
    } else invalid++;
  }
  // An event the file holds in both shapes is the new one.
  return {
    events: [...events.values()],
    old: [...old.values()].filter((e) => !events.has(e.id)),
    invalid,
    preferences: parsed.preferences,
    isBackup: parsed.isBackup,
  };
};

/**
 * A file's events, all in the new shape: its old ones rewritten with their courses' alias tables
 * (`aliasesOf`; a course whose table cannot be had keeps its ids by their own names), each revision
 * with the answer it revises wherever in the file that is; then the ones it held in the new shape.
 */
export const inNewShape = async (file: EventsFile, aliasesOf: (course: string) => Promise<AliasTable | undefined>): Promise<readonly LearnerEvent[]> => {
  if (file.old.length === 0) return file.events;
  const tables = new Map<string, AliasTable | undefined>();
  for (const e of file.old) if (e.type !== "goal_set" && !tables.has(e.course)) tables.set(e.course, await aliasesOf(e.course));
  const ids = new Set(file.old.map((e) => e.id));
  const rewritten = upgradeLog([...file.old, ...file.events], (course) => tables.get(course)).filter((e) => ids.has(e.id));
  return [...rewritten, ...file.events];
};

/** The schema's validator, loaded when a file is restored (Ajv stays out of the first load). */
export const eventValidator = async (): Promise<(value: unknown) => value is LearnerEvent> => (await import("./event-schema.ts")).validEvent;

/** The validator of the shape before the lexical model, loaded with it. */
export const oldEventValidator = async (): Promise<(value: unknown) => value is LearnerEventV1> => (await import("./event-schema.ts")).validOldEvent;

/** How many restored events at a time: one transaction each, so a year of practice never holds one open for long. */
const CHUNK = 500;

/** Adds the events to the device's log; returns how many were new to it. */
export const restoreEvents = async (append: (events: readonly LearnerEvent[]) => Promise<readonly string[]>, events: readonly LearnerEvent[]): Promise<number> => {
  let added = 0;
  for (let i = 0; i < events.length; i += CHUNK) added += (await append(events.slice(i, i + CHUNK))).length;
  return added;
};

/**
 * How to take one section of a backup. A course's progress and the weekly goal are learner events:
 * they are only ever added (`merge`, by id), never replaced, because the log is never cut (ADR 0049:
 * starting over is a `progress_reset` event) and an event the account already holds would come back
 * with the next sync. Device preferences live in localStorage, so they may also be `overwrite`n.
 */
export type EventMode = "skip" | "merge";
export type PreferencesMode = "skip" | "merge" | "overwrite";

export interface EventGroupSummary {
  /** Events in the backup for this section. */
  readonly incoming: number;
  /** Events in the backup not yet on this device. */
  readonly fresh: number;
  /** Events this device holds for this section. */
  readonly existing: number;
  /** Merging would add at least one event; the default then, else skip. */
  readonly canMerge: boolean;
}

export interface CourseImportSummary extends EventGroupSummary {
  readonly course: string;
}

export interface PreferencesImportSummary {
  /** Settings the backup carries (defaults are not carried). */
  readonly incoming: number;
  /** Settings in the backup that are unset on this device. */
  readonly addable: number;
  /** Settings set differently on this device and in the backup. */
  readonly conflicts: number;
  /** Settings set on this device that the backup leaves at their default. */
  readonly localOnly: number;
  /** Merging would fill in at least one unset setting; the default then, else skip. */
  readonly canMerge: boolean;
  /** Overwriting would change something merging leaves as it is. */
  readonly canOverwrite: boolean;
}

export interface ImportPreview {
  readonly courses: readonly CourseImportSummary[];
  readonly goal: EventGroupSummary | undefined;
  readonly preferences: PreferencesImportSummary | undefined;
  /** Valid events in the backup (every course and the weekly goal). */
  readonly totalEvents: number;
  /** Of those, the ones not yet on this device. */
  readonly totalFresh: number;
}

export interface ImportSelection {
  readonly courses: Readonly<Record<string, EventMode>>;
  readonly goal: EventMode;
  readonly preferences: PreferencesMode;
}

export interface ImportResult {
  readonly added: number;
  readonly preferencesChanged: number;
}

/** The section an event belongs to: its course, or the account's weekly goal. */
const sectionOf = (e: LearnerEvent): string | undefined => (e.type === "goal_set" ? undefined : e.course);

const bySection = (events: readonly LearnerEvent[]): { readonly courses: Map<string, LearnerEvent[]>; readonly goal: LearnerEvent[] } => {
  const courses = new Map<string, LearnerEvent[]>();
  const goal: LearnerEvent[] = [];
  for (const e of events) {
    const course = sectionOf(e);
    if (course === undefined) goal.push(e);
    else {
      const list = courses.get(course);
      if (list === undefined) courses.set(course, [e]);
      else list.push(e);
    }
  }
  return { courses, goal };
};

const summarizeGroup = (incoming: readonly LearnerEvent[], existing: readonly LearnerEvent[]): EventGroupSummary => {
  const have = new Set(existing.map((e) => e.id));
  const fresh = incoming.filter((e) => !have.has(e.id)).length;
  return { incoming: incoming.length, fresh, existing: existing.length, canMerge: fresh > 0 };
};

/**
 * Compares a read backup with what this device holds: per course, the weekly goal and the
 * preferences, so the learner can choose what to take.
 */
export const inspectImport = (
  incomingEvents: readonly LearnerEvent[],
  incomingPreferences: DevicePreferences | undefined,
  existingEvents: readonly LearnerEvent[],
  existingPreferences: DevicePreferences,
): ImportPreview => {
  const incoming = bySection(incomingEvents);
  const existing = bySection(existingEvents);
  const courses: CourseImportSummary[] = [...incoming.courses].map(([course, list]) => ({ course, ...summarizeGroup(list, existing.courses.get(course) ?? []) }));
  const goal = incoming.goal.length > 0 ? summarizeGroup(incoming.goal, existing.goal) : undefined;
  let preferences: PreferencesImportSummary | undefined;
  if (incomingPreferences !== undefined && preferenceCount(incomingPreferences) > 0) {
    const diff = preferencesDiff(incomingPreferences, existingPreferences);
    preferences = { incoming: preferenceCount(incomingPreferences), ...diff, canMerge: diff.addable > 0, canOverwrite: diff.conflicts > 0 || diff.localOnly > 0 };
  }
  const totalFresh = courses.reduce((sum, c) => sum + c.fresh, 0) + (goal?.fresh ?? 0);
  return { courses, goal, preferences, totalEvents: incomingEvents.length, totalFresh };
};

/** The first selection: merge every section with something new, skip the rest. */
export const defaultSelection = (preview: ImportPreview): ImportSelection => ({
  courses: Object.fromEntries(preview.courses.map((c) => [c.course, c.canMerge ? "merge" : "skip"])),
  goal: preview.goal?.canMerge === true ? "merge" : "skip",
  preferences: preview.preferences?.canMerge === true ? "merge" : "skip",
});

/** Whether the backup offers anything this device lacks. */
export const hasAnyOption = (preview: ImportPreview): boolean =>
  preview.courses.some((c) => c.canMerge) ||
  preview.goal?.canMerge === true ||
  (preview.preferences !== undefined && (preview.preferences.canMerge || preview.preferences.canOverwrite));

/** Whether the selection would change anything on this device. */
export const hasSelectedWork = (preview: ImportPreview, selection: ImportSelection): boolean =>
  preview.courses.some((c) => c.canMerge && selection.courses[c.course] === "merge") ||
  (preview.goal?.canMerge === true && selection.goal === "merge") ||
  (preview.preferences !== undefined &&
    ((selection.preferences === "merge" && preview.preferences.canMerge) ||
      (selection.preferences === "overwrite" && (preview.preferences.canMerge || preview.preferences.canOverwrite))));

/**
 * Takes the selected sections: the backup's events of each merged course (and of the weekly goal,
 * if merged) are added to the log as if recorded here (`restoreEvents`: what the device has is left
 * as it is), and the preferences merged or overwritten.
 */
export const applyImport = async (
  store: EventStore,
  incomingEvents: readonly LearnerEvent[],
  incomingPreferences: DevicePreferences | undefined,
  selection: ImportSelection,
  storage?: StorageLike,
): Promise<ImportResult> => {
  const taken = incomingEvents.filter((e) => {
    const course = sectionOf(e);
    return (course === undefined ? selection.goal : (selection.courses[course] ?? "skip")) === "merge";
  });
  const added = await restoreEvents(store.append, taken);
  const preferencesChanged = incomingPreferences !== undefined && selection.preferences !== "skip" ? applyDevicePreferences(incomingPreferences, selection.preferences, storage) : 0;
  return { added, preferencesChanged };
};

export { readDevicePreferences };
