/**
 * Restoring progress and preferences from a backup (S6 in the 2026-11 review, extended with
 * selective import/overwrite): reads a portable backup (`nabu-backup.json`), a legacy event log
 * (`nabu-events.jsonl`), or an account download (`{events: [...]}`). Every event is checked against
 * the event schema, as the server checks uploads; pre-lexical events (schema 1) are checked against
 * their own schema and rewritten via core's `upgradeLog` (`inNewShape`).
 *
 * Learners can review every section in the backup (each course's progress, weekly goal history, and
 * device preferences) and choose independently whether to skip, merge (add what is new while keeping
 * existing local data), or overwrite (replace this device's local data for that section).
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

/** How to handle one section (a course, the weekly goal, or device preferences) during import. */
export type ImportMode = "skip" | "merge" | "overwrite";

export interface EventGroupSummary {
  /** Total records in the backup for this section. */
  readonly incoming: number;
  /** Records in the backup not yet on this device. */
  readonly fresh: number;
  /** Total records currently on this device for this section. */
  readonly existing: number;
  /** Records on this device that are absent from the backup (removed only if overwritten). */
  readonly localOnly: number;
  /** True when merging would add at least one record. */
  readonly canMerge: boolean;
  /** True when overwriting differs from merging (this device has local-only records that would be replaced). */
  readonly canOverwrite: boolean;
  /** Safe default: merge when new records exist, otherwise skip. */
  readonly defaultMode: ImportMode;
}

export interface CourseImportSummary extends EventGroupSummary {
  readonly course: string;
}

export interface PreferencesImportSummary {
  /** Number of non-default settings carried by the backup. */
  readonly incoming: number;
  /** Settings in the backup that are currently unset on this device. */
  readonly addable: number;
  /** Settings set differently on this device and in the backup. */
  readonly conflicts: number;
  /** Settings set on this device that are absent (default) in the backup. */
  readonly localOnly: number;
  /** True when merging would fill in at least one unset preference. */
  readonly canMerge: boolean;
  /** True when overwriting would change at least one preference differently from merging. */
  readonly canOverwrite: boolean;
  /** Safe default: merge when addable settings exist, otherwise skip. */
  readonly defaultMode: ImportMode;
}

export interface ImportPreview {
  readonly courses: readonly CourseImportSummary[];
  readonly goal: EventGroupSummary | undefined;
  readonly preferences: PreferencesImportSummary | undefined;
  /** Total valid events in the backup (across courses and weekly goal). */
  readonly totalEvents: number;
  /** Total valid events in the backup not yet on this device. */
  readonly totalFresh: number;
}

export interface ImportSelection {
  readonly courses: Readonly<Record<string, ImportMode>>;
  readonly goal: ImportMode;
  readonly preferences: ImportMode;
}

export interface ImportResult {
  readonly added: number;
  readonly removed: number;
  readonly preferencesChanged: number;
}

const summarizeGroup = (incoming: readonly LearnerEvent[], existing: readonly LearnerEvent[]): EventGroupSummary => {
  const existingIds = new Set(existing.map((e) => e.id));
  const incomingIds = new Set(incoming.map((e) => e.id));
  let fresh = 0;
  for (const e of incoming) if (!existingIds.has(e.id)) fresh++;
  let localOnly = 0;
  for (const e of existing) if (!incomingIds.has(e.id)) localOnly++;
  const canMerge = fresh > 0;
  const canOverwrite = existing.length > 0 && localOnly > 0;
  return {
    incoming: incoming.length,
    fresh,
    existing: existing.length,
    localOnly,
    canMerge,
    canOverwrite,
    defaultMode: canMerge ? "merge" : "skip",
  };
};

/**
 * Compares a parsed backup against what this device currently holds, producing per-course,
 * weekly-goal and preference summaries so the learner can choose what to merge, overwrite or skip.
 */
export const inspectImport = (
  incomingEvents: readonly LearnerEvent[],
  incomingPreferences: DevicePreferences | undefined,
  existingEvents: readonly LearnerEvent[],
  existingPreferences: DevicePreferences,
): ImportPreview => {
  const incomingByCourse = new Map<string, LearnerEvent[]>();
  const incomingGoal: LearnerEvent[] = [];
  for (const e of incomingEvents) {
    if (e.type === "goal_set") incomingGoal.push(e);
    else {
      let list = incomingByCourse.get(e.course);
      if (list === undefined) {
        list = [];
        incomingByCourse.set(e.course, list);
      }
      list.push(e);
    }
  }
  const existingByCourse = new Map<string, LearnerEvent[]>();
  const existingGoal: LearnerEvent[] = [];
  for (const e of existingEvents) {
    if (e.type === "goal_set") existingGoal.push(e);
    else {
      let list = existingByCourse.get(e.course);
      if (list === undefined) {
        list = [];
        existingByCourse.set(e.course, list);
      }
      list.push(e);
    }
  }
  const courses: CourseImportSummary[] = [...incomingByCourse.entries()].map(([course, list]) => ({
    course,
    ...summarizeGroup(list, existingByCourse.get(course) ?? []),
  }));
  const goal = incomingGoal.length > 0 ? summarizeGroup(incomingGoal, existingGoal) : undefined;
  let preferences: PreferencesImportSummary | undefined;
  if (incomingPreferences !== undefined && preferenceCount(incomingPreferences) > 0) {
    const diff = preferencesDiff(incomingPreferences, existingPreferences);
    const canMerge = diff.addable > 0;
    const canOverwrite = diff.conflicts > 0 || diff.localOnly > 0;
    preferences = {
      incoming: preferenceCount(incomingPreferences),
      ...diff,
      canMerge,
      canOverwrite,
      defaultMode: canMerge ? "merge" : "skip",
    };
  }
  const totalFresh = courses.reduce((sum, c) => sum + c.fresh, 0) + (goal?.fresh ?? 0);
  return { courses, goal, preferences, totalEvents: incomingEvents.length, totalFresh };
};

/** Safe initial selection: merge everything with new data, skip sections already up to date. */
export const defaultSelection = (preview: ImportPreview): ImportSelection => ({
  courses: Object.fromEntries(preview.courses.map((c) => [c.course, c.defaultMode])),
  goal: preview.goal?.defaultMode ?? "skip",
  preferences: preview.preferences?.defaultMode ?? "skip",
});

/** Whether the backup offers at least one change the learner could apply (merge or overwrite). */
export const hasAnyOption = (preview: ImportPreview): boolean =>
  preview.courses.some((c) => c.canMerge || c.canOverwrite) ||
  (preview.goal !== undefined && (preview.goal.canMerge || preview.goal.canOverwrite)) ||
  (preview.preferences !== undefined && (preview.preferences.canMerge || preview.preferences.canOverwrite));

/** Whether the learner's current selection would actually change anything on this device. */
export const hasSelectedWork = (preview: ImportPreview, selection: ImportSelection): boolean => {
  for (const c of preview.courses) {
    const mode = selection.courses[c.course] ?? "skip";
    if (mode === "merge" && c.canMerge) return true;
    if (mode === "overwrite" && (c.canMerge || c.canOverwrite)) return true;
  }
  if (preview.goal !== undefined) {
    if (selection.goal === "merge" && preview.goal.canMerge) return true;
    if (selection.goal === "overwrite" && (preview.goal.canMerge || preview.goal.canOverwrite)) return true;
  }
  if (preview.preferences !== undefined) {
    if (selection.preferences === "merge" && preview.preferences.canMerge) return true;
    if (selection.preferences === "overwrite" && (preview.preferences.canMerge || preview.preferences.canOverwrite)) return true;
  }
  return false;
};

/** Whether any section in `selection` is set to overwrite existing local data. */
export const hasAnyOverwrite = (selection: ImportSelection): boolean =>
  selection.goal === "overwrite" ||
  selection.preferences === "overwrite" ||
  Object.values(selection.courses).some((mode) => mode === "overwrite");

const OPEN_SESSION_KEY = "open-session";

/**
 * Applies the learner's per-section import selection to the device store and preferences storage.
 * New events are appended before any overwritten local-only events are removed so an interruption
 * never leaves a course empty.
 */
export const applyImport = async (
  store: EventStore,
  incomingEvents: readonly LearnerEvent[],
  incomingPreferences: DevicePreferences | undefined,
  selection: ImportSelection,
  storage?: StorageLike,
): Promise<ImportResult> => {
  const existingEvents = await store.allEvents();
  const existingIds = new Set(existingEvents.map((e) => e.id));
  const toAdd: LearnerEvent[] = [];
  const toRemove: string[] = [];
  const overwrittenCourses = new Set<string>();

  // Group incoming ids by course / goal so overwrite only removes local-only events in that section.
  const incomingCourseIds = new Map<string, Set<string>>();
  const incomingGoalIds = new Set<string>();
  for (const e of incomingEvents) {
    if (e.type === "goal_set") {
      incomingGoalIds.add(e.id);
      if ((selection.goal === "merge" || selection.goal === "overwrite") && !existingIds.has(e.id)) toAdd.push(e);
    } else {
      let ids = incomingCourseIds.get(e.course);
      if (ids === undefined) {
        ids = new Set();
        incomingCourseIds.set(e.course, ids);
      }
      ids.add(e.id);
      const mode = selection.courses[e.course] ?? "skip";
      if ((mode === "merge" || mode === "overwrite") && !existingIds.has(e.id)) toAdd.push(e);
    }
  }

  for (const [course, mode] of Object.entries(selection.courses)) {
    if (mode === "overwrite") overwrittenCourses.add(course);
  }
  for (const e of existingEvents) {
    if (e.type === "goal_set") {
      if (selection.goal === "overwrite" && !incomingGoalIds.has(e.id)) toRemove.push(e.id);
    } else if (overwrittenCourses.has(e.course)) {
      if (!incomingCourseIds.get(e.course)?.has(e.id)) toRemove.push(e.id);
    }
  }

  const added = await restoreEvents(store.append, toAdd);
  let removed = 0;
  for (let i = 0; i < toRemove.length; i += CHUNK) removed += await store.remove(toRemove.slice(i, i + CHUNK));

  if (overwrittenCourses.size > 0) {
    const open = (await store.getMeta(OPEN_SESSION_KEY)) as { readonly course?: string } | undefined;
    if (open?.course !== undefined && overwrittenCourses.has(open.course)) await store.deleteMeta(OPEN_SESSION_KEY);
  }

  let preferencesChanged = 0;
  if (incomingPreferences !== undefined && (selection.preferences === "merge" || selection.preferences === "overwrite")) {
    preferencesChanged = applyDevicePreferences(incomingPreferences, selection.preferences, storage);
  }

  return { added, removed, preferencesChanged };
};

export { readDevicePreferences };
