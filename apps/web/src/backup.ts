/**
 * Portable device backup format (`nabu-backup`, version 1): carries the device's learner event log
 * together with its localStorage preferences (appearance, text size, audio/modality settings, voice
 * settings, and per-course pace/display/reading choices) so a learner can move their whole setup
 * between browsers (for example, Chrome on iOS into an installed Home Screen PWA) or devices.
 *
 * The top-level shape keeps `events: [...]`, so older readers and account-export parsers still find
 * every learner event even if they ignore `preferences`.
 *
 * Tests inject an in-memory `StorageLike` without touching a browser. What each setting may hold is
 * its owner's (Preferences.tsx, display.ts, pace.ts), never restated here.
 */
import type { PaceChoice } from "@nabu/core/learner";
import type { Calibration } from "@nabu/core/speech";
import type { LearnerEvent, SchemeId } from "@nabu/schema";
import type { DisplayChoice } from "@nabu/ui/player";
import { isChoice } from "./display.ts";
import { PACE_CHOICES } from "./pace.ts";
import type { TextSize, Theme } from "./Preferences.tsx";
import type { EventStore } from "./store.ts";

export const BACKUP_FORMAT = "nabu-backup";
export const BACKUP_VERSION = 1;

/** A theme or text size other than the default (a default is never carried). */
export type BackupTheme = Exclude<Theme, "system">;
export type BackupTextSize = Exclude<TextSize, "default">;
export type BackupPace = Exclude<PaceChoice, "auto">;

/** Minimal subset of Web Storage used for reading and writing device preferences. */
export interface StorageLike {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Portable device preferences stored in localStorage. Default values are omitted so an untouched
 * device produces an empty object (`{}`). Transient state (one-hour breaks, pending report queues,
 * open sessions, auth tokens) is intentionally excluded.
 */
export interface DevicePreferences {
  readonly theme?: BackupTheme;
  readonly targetSize?: BackupTextSize;
  readonly sound?: boolean;
  readonly listening?: boolean;
  readonly speaking?: boolean;
  readonly debug?: boolean;
  readonly voiceServer?: boolean;
  readonly voiceCalibration?: Calibration;
  readonly pace?: Readonly<Record<string, BackupPace>>;
  readonly display?: Readonly<Record<string, DisplayChoice>>;
  readonly reading?: Readonly<Record<string, SchemeId | false>>;
  readonly tradition?: Readonly<Record<string, SchemeId>>;
}

export interface NabuBackup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly events: readonly LearnerEvent[];
  readonly preferences?: DevicePreferences;
}

const FIXED_KEYS = {
  theme: "nabu.theme",
  targetSize: "nabu.target-size",
  sound: "nabu.sound",
  listening: "nabu.listening",
  speaking: "nabu.speaking",
  debug: "nabu.debug",
  voiceServer: "nabu.voice-server",
  voiceCalibration: "nabu.voice-calibration",
} as const;

const PREFIXES = {
  pace: "nabu.pace.",
  display: "nabu.display.",
  reading: "nabu.reading.",
  tradition: "nabu.tradition.",
} as const;

// Every value but the default, checked against the owner's type (Preferences.tsx, a type import only:
// that module reads the page as it loads): a new theme or size fails to compile here until it is listed.
const THEMES_CARRIED = { light: true, dark: true } as const satisfies Readonly<Record<BackupTheme, true>>;
const SIZES_CARRIED = { smaller: true, large: true, larger: true, largest: true } as const satisfies Readonly<Record<BackupTextSize, true>>;
const VALID_THEMES = new Set<string>(Object.keys(THEMES_CARRIED));
const VALID_SIZES = new Set<string>(Object.keys(SIZES_CARRIED));
const VALID_PACES = new Set<string>(PACE_CHOICES.filter((choice) => choice !== "auto"));
const FORBIDDEN_KEYS = new Set<string>(["__proto__", "constructor", "prototype"]);

const safeKey = (key: string): boolean => key.length > 0 && key.length <= 128 && !FORBIDDEN_KEYS.has(key);

const isCalibration = (value: unknown): value is Calibration => {
  if (typeof value !== "object" || value === null) return false;
  const { mean, sd, frames } = value as Partial<Calibration>;
  return typeof mean === "number" && Number.isFinite(mean) && typeof sd === "number" && Number.isFinite(sd) && typeof frames === "number" && Number.isFinite(frames);
};

const parseDisplayChoice = (value: unknown): DisplayChoice | undefined => {
  if (!isChoice(value)) return undefined;
  const { marks, vertical, readings } = value;
  const out: { marks?: DisplayChoice["marks"]; vertical?: boolean; readings?: DisplayChoice["readings"] } = {};
  if (marks !== undefined) out.marks = marks;
  if (vertical !== undefined) out.vertical = vertical;
  if (readings !== undefined) out.readings = readings;
  return Object.keys(out).length === 0 ? undefined : out;
};

const defaultStorage = (): StorageLike | undefined => {
  try {
    return typeof localStorage === "undefined" ? undefined : localStorage;
  } catch {
    return undefined;
  }
};

/** Reads all portable Nabu preferences from storage (omitting defaults and invalid entries). */
export const readDevicePreferences = (storage: StorageLike | undefined = defaultStorage()): DevicePreferences => {
  if (storage === undefined) return {};
  const out: {
    theme?: BackupTheme;
    targetSize?: BackupTextSize;
    sound?: boolean;
    listening?: boolean;
    speaking?: boolean;
    debug?: boolean;
    voiceServer?: boolean;
    voiceCalibration?: Calibration;
    pace?: Record<string, BackupPace>;
    display?: Record<string, DisplayChoice>;
    reading?: Record<string, SchemeId | false>;
    tradition?: Record<string, SchemeId>;
  } = {};
  try {
    const theme = storage.getItem(FIXED_KEYS.theme);
    if (theme !== null && VALID_THEMES.has(theme)) out.theme = theme as BackupTheme;
    const size = storage.getItem(FIXED_KEYS.targetSize);
    if (size !== null && VALID_SIZES.has(size)) out.targetSize = size as BackupTextSize;
    if (storage.getItem(FIXED_KEYS.sound) === "off") out.sound = false;
    if (storage.getItem(FIXED_KEYS.listening) === "off") out.listening = false;
    if (storage.getItem(FIXED_KEYS.speaking) === "off") out.speaking = false;
    if (storage.getItem(FIXED_KEYS.debug) === "1") out.debug = true;
    if (storage.getItem(FIXED_KEYS.voiceServer) === "off") out.voiceServer = false;
    const rawCal = storage.getItem(FIXED_KEYS.voiceCalibration);
    if (rawCal !== null) {
      try {
        const parsed: unknown = JSON.parse(rawCal);
        if (isCalibration(parsed)) out.voiceCalibration = { mean: parsed.mean, sd: parsed.sd, frames: parsed.frames };
      } catch {
        // Ignore corrupt stored calibration.
      }
    }
    const pace: Record<string, BackupPace> = {};
    const display: Record<string, DisplayChoice> = {};
    const reading: Record<string, SchemeId | false> = {};
    const tradition: Record<string, SchemeId> = {};
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k === null) continue;
      if (k.startsWith(PREFIXES.pace)) {
        const id = k.slice(PREFIXES.pace.length);
        const v = storage.getItem(k);
        if (safeKey(id) && v !== null && VALID_PACES.has(v)) pace[id] = v as BackupPace;
      } else if (k.startsWith(PREFIXES.display)) {
        const id = k.slice(PREFIXES.display.length);
        const v = storage.getItem(k);
        if (safeKey(id) && v !== null) {
          try {
            const parsed = parseDisplayChoice(JSON.parse(v));
            if (parsed !== undefined) display[id] = parsed;
          } catch {
            // Ignore corrupt display choice.
          }
        }
      } else if (k.startsWith(PREFIXES.reading)) {
        const id = k.slice(PREFIXES.reading.length);
        const v = storage.getItem(k);
        if (safeKey(id) && v !== null) reading[id] = v === "" ? false : (v as SchemeId);
      } else if (k.startsWith(PREFIXES.tradition)) {
        const id = k.slice(PREFIXES.tradition.length);
        const v = storage.getItem(k);
        if (safeKey(id) && v !== null && v !== "") tradition[id] = v as SchemeId;
      }
    }
    if (Object.keys(pace).length > 0) out.pace = pace;
    if (Object.keys(display).length > 0) out.display = display;
    if (Object.keys(reading).length > 0) out.reading = reading;
    if (Object.keys(tradition).length > 0) out.tradition = tradition;
  } catch {
    // Storage unavailable (private window): return what was read.
  }
  return out;
};

/** Validates and normalizes a `preferences` block from an imported backup JSON object. */
export const parseBackupPreferences = (raw: unknown): DevicePreferences | undefined => {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return undefined;
  const obj = raw as Readonly<Record<string, unknown>>;
  const out: {
    theme?: BackupTheme;
    targetSize?: BackupTextSize;
    sound?: boolean;
    listening?: boolean;
    speaking?: boolean;
    debug?: boolean;
    voiceServer?: boolean;
    voiceCalibration?: Calibration;
    pace?: Record<string, BackupPace>;
    display?: Record<string, DisplayChoice>;
    reading?: Record<string, SchemeId | false>;
    tradition?: Record<string, SchemeId>;
  } = {};
  if (typeof obj["theme"] === "string" && VALID_THEMES.has(obj["theme"])) out.theme = obj["theme"] as BackupTheme;
  if (typeof obj["targetSize"] === "string" && VALID_SIZES.has(obj["targetSize"])) out.targetSize = obj["targetSize"] as BackupTextSize;
  if (obj["sound"] === false) out.sound = false;
  if (obj["listening"] === false) out.listening = false;
  if (obj["speaking"] === false) out.speaking = false;
  if (obj["debug"] === true) out.debug = true;
  if (obj["voiceServer"] === false) out.voiceServer = false;
  if (isCalibration(obj["voiceCalibration"])) {
    const c = obj["voiceCalibration"];
    out.voiceCalibration = { mean: c.mean, sd: c.sd, frames: c.frames };
  }
  const readRecord = (value: unknown): Readonly<Record<string, unknown>> | undefined =>
    typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Readonly<Record<string, unknown>>) : undefined;

  const rawPace = readRecord(obj["pace"]);
  if (rawPace !== undefined) {
    const pace: Record<string, BackupPace> = {};
    for (const [k, v] of Object.entries(rawPace)) if (safeKey(k) && typeof v === "string" && VALID_PACES.has(v)) pace[k] = v as BackupPace;
    if (Object.keys(pace).length > 0) out.pace = pace;
  }
  const rawDisplay = readRecord(obj["display"]);
  if (rawDisplay !== undefined) {
    const display: Record<string, DisplayChoice> = {};
    for (const [k, v] of Object.entries(rawDisplay)) {
      if (!safeKey(k)) continue;
      const parsed = parseDisplayChoice(v);
      if (parsed !== undefined) display[k] = parsed;
    }
    if (Object.keys(display).length > 0) out.display = display;
  }
  const rawReading = readRecord(obj["reading"]);
  if (rawReading !== undefined) {
    const reading: Record<string, SchemeId | false> = {};
    for (const [k, v] of Object.entries(rawReading)) {
      if (!safeKey(k)) continue;
      if (v === false) reading[k] = false;
      else if (typeof v === "string" && v.length > 0 && v.length <= 64) reading[k] = v as SchemeId;
    }
    if (Object.keys(reading).length > 0) out.reading = reading;
  }
  const rawTradition = readRecord(obj["tradition"]);
  if (rawTradition !== undefined) {
    const tradition: Record<string, SchemeId> = {};
    for (const [k, v] of Object.entries(rawTradition)) {
      if (safeKey(k) && typeof v === "string" && v.length > 0 && v.length <= 64) tradition[k] = v as SchemeId;
    }
    if (Object.keys(tradition).length > 0) out.tradition = tradition;
  }
  return out;
};

/** Flattens a `DevicePreferences` snapshot into storage key → canonical string value pairs. */
const toStorageEntries = (prefs: DevicePreferences): Map<string, string> => {
  const entries = new Map<string, string>();
  if (prefs.theme !== undefined) entries.set(FIXED_KEYS.theme, prefs.theme);
  if (prefs.targetSize !== undefined) entries.set(FIXED_KEYS.targetSize, prefs.targetSize);
  if (prefs.sound === false) entries.set(FIXED_KEYS.sound, "off");
  if (prefs.listening === false) entries.set(FIXED_KEYS.listening, "off");
  if (prefs.speaking === false) entries.set(FIXED_KEYS.speaking, "off");
  if (prefs.debug === true) entries.set(FIXED_KEYS.debug, "1");
  if (prefs.voiceServer === false) entries.set(FIXED_KEYS.voiceServer, "off");
  if (prefs.voiceCalibration !== undefined) {
    const { mean, sd, frames } = prefs.voiceCalibration;
    entries.set(FIXED_KEYS.voiceCalibration, JSON.stringify({ mean, sd, frames }));
  }
  for (const [k, v] of Object.entries(prefs.pace ?? {})) entries.set(`${PREFIXES.pace}${k}`, v);
  for (const [k, v] of Object.entries(prefs.display ?? {})) {
    // Canonical key order so comparisons are stable.
    const canonical: Record<string, unknown> = {};
    if (v.marks !== undefined) canonical["marks"] = v.marks;
    if (v.readings !== undefined) canonical["readings"] = v.readings;
    if (v.vertical !== undefined) canonical["vertical"] = v.vertical;
    entries.set(`${PREFIXES.display}${k}`, JSON.stringify(canonical));
  }
  for (const [k, v] of Object.entries(prefs.reading ?? {})) entries.set(`${PREFIXES.reading}${k}`, v === false ? "" : v);
  for (const [k, v] of Object.entries(prefs.tradition ?? {})) entries.set(`${PREFIXES.tradition}${k}`, v);
  return entries;
};

/** How many individual preference settings are present in `prefs`. */
export const preferenceCount = (prefs: DevicePreferences | undefined): number => (prefs === undefined ? 0 : toStorageEntries(prefs).size);

export interface PreferencesDiff {
  /** Settings present in the backup that are currently unset (at default) on this device. */
  readonly addable: number;
  /** Settings present in both with different values. */
  readonly conflicts: number;
  /** Settings set on this device that are absent (default) in the backup. */
  readonly localOnly: number;
}

/** Compares incoming backup preferences with the current device's preferences. */
export const preferencesDiff = (incoming: DevicePreferences, current: DevicePreferences): PreferencesDiff => {
  const inc = toStorageEntries(incoming);
  const cur = toStorageEntries(current);
  let addable = 0;
  let conflicts = 0;
  let localOnly = 0;
  for (const [key, value] of inc) {
    const existing = cur.get(key);
    if (existing === undefined) addable++;
    else if (existing !== value) conflicts++;
  }
  for (const key of cur.keys()) if (!inc.has(key)) localOnly++;
  return { addable, conflicts, localOnly };
};

const isManagedKey = (key: string): boolean =>
  (Object.values(FIXED_KEYS) as readonly string[]).includes(key) ||
  key.startsWith(PREFIXES.pace) ||
  key.startsWith(PREFIXES.display) ||
  key.startsWith(PREFIXES.reading) ||
  key.startsWith(PREFIXES.tradition);

/**
 * Applies imported preferences to storage.
 * - `merge`: writes settings that are currently unset on this device, keeping existing choices.
 * - `overwrite`: replaces all managed preference keys on this device with the backup's settings.
 * Returns how many keys changed.
 */
export const applyDevicePreferences = (
  incoming: DevicePreferences,
  mode: "merge" | "overwrite",
  storage: StorageLike | undefined = defaultStorage(),
): number => {
  if (storage === undefined) return 0;
  const inc = toStorageEntries(incoming);
  let changed = 0;
  try {
    if (mode === "overwrite") {
      const existingKeys: string[] = [];
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (k !== null && isManagedKey(k)) existingKeys.push(k);
      }
      for (const k of existingKeys) {
        if (!inc.has(k)) {
          storage.removeItem(k);
          changed++;
        }
      }
      for (const [k, v] of inc) {
        if (storage.getItem(k) !== v) {
          storage.setItem(k, v);
          changed++;
        }
      }
    } else {
      for (const [k, v] of inc) {
        if (storage.getItem(k) === null) {
          storage.setItem(k, v);
          changed++;
        }
      }
    }
  } catch {
    // Storage unavailable: leave unchanged.
  }
  return changed;
};

/** Builds a portable backup snapshot of this device's events and preferences. */
export const buildBackup = async (
  store: EventStore,
  now: Date = new Date(),
  storage: StorageLike | undefined = defaultStorage(),
): Promise<NabuBackup> => {
  const events = await store.allEvents();
  const preferences = readDevicePreferences(storage);
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    events,
    ...(preferenceCount(preferences) > 0 ? { preferences } : {}),
  };
};

/** Serializes a backup as formatted JSON suitable for saving to a file or copying to the clipboard. */
export const serializeBackup = (backup: NabuBackup): string => `${JSON.stringify(backup, null, 2)}\n`;
