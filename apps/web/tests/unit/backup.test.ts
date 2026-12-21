/**
 * Portable device backups and selective import: exporting events + preferences, comparing a backup
 * against this device, and taking or skipping each course, the weekly goal and the preferences.
 */
import type { GoalSet, LearnerEvent, OrthographyId, SchemeId } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import {
  applyDevicePreferences,
  BACKUP_FORMAT,
  BACKUP_VERSION,
  buildBackup,
  parseBackupPreferences,
  preferencesDiff,
  readDevicePreferences,
  serializeBackup,
  type StorageLike,
} from "../../src/backup.ts";
import { validEvent } from "../../src/event-schema.ts";
import { applyImport, defaultSelection, hasAnyOption, hasSelectedWork, inspectImport, readBackupFile } from "../../src/restore.ts";
import { openStore } from "../../src/store.ts";

const makeStorage = (initial: Record<string, string> = {}): StorageLike & { readonly dump: () => Record<string, string> } => {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key: (index) => [...map.keys()][index] ?? null,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
    dump: () => Object.fromEntries([...map.entries()].sort(([a], [b]) => a.localeCompare(b))),
  };
};

const answerEvent = (n: number, course: "fa" | "yue" | "es"): LearnerEvent => ({
  id: `00000000-0000-7000-8000-${n.toString(16).padStart(12, "0")}`,
  type: "answer_submitted",
  schema: 2,
  device: "phone",
  course,
  orthography: (course === "fa" ? "fa-Arab/standard" : course === "yue" ? "yue-Hant-HK/standard" : "es-Latn/standard") as OrthographyId,
  support: "en",
  bundle: "0".repeat(64),
  session: "00000000-0000-7000-a000-000000000001",
  clientTime: `2026-12-18T09:00:${String(n).padStart(2, "0")}.000Z`,
  localDate: "2026-12-18",
  tz: "UTC",
  exercise: { id: `choose-translation:s${n}`, template: "choose-translation", item: `s${n}`, parts: [] },
  attempt: 1,
  input: { method: "choice", latencyMs: 1500 },
  outcome: { kind: "CORRECT", notes: [], labels: [], parts: [] },
});

const goalEvent = (n: number, days: number): GoalSet => ({
  id: `00000000-0000-7000-8000-${n.toString(16).padStart(12, "0")}`,
  type: "goal_set",
  schema: 2,
  device: "phone",
  clientTime: `2026-12-18T09:00:${String(n).padStart(2, "0")}.000Z`,
  localDate: "2026-12-18",
  tz: "UTC",
  days,
});

describe("device preferences backup", () => {
  it("reads portable preferences, ignores transient keys, and round-trips through backup JSON", async () => {
    const storage = makeStorage({
      "nabu.theme": "dark",
      "nabu.target-size": "large",
      "nabu.sound": "off",
      "nabu.listening": "off",
      "nabu.pace.fa": "consolidate",
      "nabu.display.fa:fa-Arab/standard": JSON.stringify({ marks: "show", readings: "new" }),
      "nabu.reading.lzh-Hant/standard": "",
      "nabu.tradition.lzh-Hant/standard": "pinyin",
      "nabu.voice-calibration": JSON.stringify({ mean: 185, sd: 22, frames: 48 }),
      // Transient or unrelated keys stay out of backups.
      "nabu.listening-off-until": "9999999999999",
      "nabu.reports.pending": "[]",
      "other-app.key": "keep",
    });

    const prefs = readDevicePreferences(storage);
    expect(prefs).toEqual({
      theme: "dark",
      targetSize: "large",
      sound: false,
      listening: false,
      pace: { fa: "consolidate" },
      display: { "fa:fa-Arab/standard": { marks: "show", readings: "new" } },
      reading: { "lzh-Hant/standard": false },
      tradition: { "lzh-Hant/standard": "pinyin" as SchemeId },
      voiceCalibration: { mean: 185, sd: 22, frames: 48 },
    });

    const store = await openStore();
    await store.append([answerEvent(1, "fa")]);
    const backup = await buildBackup(store, new Date("2026-12-18T12:00:00Z"), storage);
    expect(backup.format).toBe(BACKUP_FORMAT);
    expect(backup.version).toBe(BACKUP_VERSION);
    expect(backup.preferences).toEqual(prefs);

    const parsed = readBackupFile(serializeBackup(backup), validEvent);
    expect(parsed.isBackup).toBe(true);
    expect(parsed.events.map((e) => e.id)).toEqual([answerEvent(1, "fa").id]);
    expect(parsed.preferences).toEqual(prefs);
    expect(parsed.invalid).toBe(0);
  });

  it("validates untrusted preference payloads and ignores forbidden or invalid keys", () => {
    const raw: unknown = JSON.parse('{"theme":"neon","targetSize":"largest","sound":false,"pace":{"__proto__":"steady","fa":"accelerate","yue":"turbo"},"display":{"fa:fa-Arab/standard":{"marks":"bad"},"es:es-Latn/standard":{"vertical":true}}}');
    expect(parseBackupPreferences(raw)).toEqual({
      targetSize: "largest",
      sound: false,
      pace: { fa: "accelerate" },
      display: { "es:es-Latn/standard": { vertical: true } },
    });
  });

  it("merges only unset preferences and overwrites all managed preferences while keeping unrelated keys", () => {
    const incoming = {
      theme: "dark" as const,
      targetSize: "large" as const,
      pace: { fa: "accelerate" as const },
    };

    const mergeTarget = makeStorage({
      "nabu.theme": "light",
      "nabu.sound": "off",
      unrelated: "stay",
    });
    expect(preferencesDiff(incoming, readDevicePreferences(mergeTarget))).toEqual({ addable: 2, conflicts: 1, localOnly: 1 });
    expect(applyDevicePreferences(incoming, "merge", mergeTarget)).toBe(2);
    expect(mergeTarget.dump()).toEqual({
      "nabu.pace.fa": "accelerate",
      "nabu.sound": "off",
      "nabu.target-size": "large",
      "nabu.theme": "light",
      unrelated: "stay",
    });

    const overwriteTarget = makeStorage({
      "nabu.theme": "light",
      "nabu.sound": "off",
      unrelated: "stay",
    });
    expect(applyDevicePreferences(incoming, "overwrite", overwriteTarget)).toBe(4);
    expect(overwriteTarget.dump()).toEqual({
      "nabu.pace.fa": "accelerate",
      "nabu.target-size": "large",
      "nabu.theme": "dark",
      unrelated: "stay",
    });
  });
});

describe("selective import", () => {
  it("takes one course, skips another, leaves the rest, and never removes an event (ADR 0049)", async () => {
    const store = await openStore();
    const storage = makeStorage({ "nabu.theme": "light" });
    const faShared = answerEvent(1, "fa");
    const faLocalOnly = answerEvent(2, "fa");
    const faIncoming = answerEvent(3, "fa");
    const yueIncoming = answerEvent(4, "yue");
    const esUntouched = answerEvent(10, "es");
    await store.append([faShared, faLocalOnly, esUntouched]);
    await store.setMeta("open-session", { course: "fa", session: "s1" });

    const incomingEvents = [faShared, faIncoming, yueIncoming];
    const incomingPrefs = { theme: "dark" as const, targetSize: "larger" as const };
    const preview = inspectImport(incomingEvents, incomingPrefs, await store.allEvents(), readDevicePreferences(storage));
    expect(preview.courses.find((c) => c.course === "fa")).toEqual({ course: "fa", incoming: 2, fresh: 1, existing: 2, canMerge: true });
    expect(preview.courses.find((c) => c.course === "yue")).toEqual({ course: "yue", incoming: 1, fresh: 1, existing: 0, canMerge: true });
    expect(preview.preferences).toMatchObject({ incoming: 2, addable: 1, conflicts: 1, localOnly: 0, canMerge: true, canOverwrite: true });
    expect(defaultSelection(preview)).toEqual({ courses: { fa: "merge", yue: "merge" }, goal: "skip", preferences: "merge" });

    const selection = { ...defaultSelection(preview), courses: { fa: "merge" as const, yue: "skip" as const } };
    expect(hasAnyOption(preview)).toBe(true);
    expect(hasSelectedWork(preview, selection)).toBe(true);
    expect(await applyImport(store, incomingEvents, incomingPrefs, selection, storage)).toEqual({ added: 1, preferencesChanged: 1 });

    // fa gains the backup's event and keeps its own; the session under way is left alone.
    expect((await store.eventsOf("fa")).map((e) => e.id).sort()).toEqual([faShared.id, faLocalOnly.id, faIncoming.id]);
    expect(await store.getMeta("open-session")).toEqual({ course: "fa", session: "s1" });
    expect(await store.eventsOf("yue")).toEqual([]);
    expect((await store.eventsOf("es")).map((e) => e.id)).toEqual([esUntouched.id]);
    // Preferences merged: light kept, the text size added.
    expect(storage.dump()).toEqual({ "nabu.target-size": "larger", "nabu.theme": "light" });

    // Taking the same backup again changes nothing.
    const again = inspectImport(incomingEvents, incomingPrefs, await store.allEvents(), readDevicePreferences(storage));
    expect(again.courses.find((c) => c.course === "fa")?.canMerge).toBe(false);
    expect(await applyImport(store, incomingEvents, incomingPrefs, { ...defaultSelection(again), courses: { fa: "merge", yue: "skip" } }, storage)).toEqual({ added: 0, preferencesChanged: 0 });
  });

  it("offers nothing for a course the device has more of: the log is never rolled back", async () => {
    const store = await openStore();
    const a = answerEvent(1, "fa");
    const b = answerEvent(2, "fa");
    await store.append([a, b]);
    const preview = inspectImport([a], undefined, await store.allEvents(), {});
    expect(preview.courses).toEqual([{ course: "fa", incoming: 1, fresh: 0, existing: 2, canMerge: false }]);
    expect(hasAnyOption(preview)).toBe(false);
    expect(hasSelectedWork(preview, defaultSelection(preview))).toBe(false);
  });

  it("overwrites preferences on request while events stay merge-only", async () => {
    const store = await openStore();
    const storage = makeStorage({ "nabu.theme": "light", "nabu.sound": "off" });
    const preview = inspectImport([], { theme: "dark" }, await store.allEvents(), readDevicePreferences(storage));
    expect(preview.preferences).toMatchObject({ addable: 0, conflicts: 1, localOnly: 1, canMerge: false, canOverwrite: true });
    expect(hasAnyOption(preview)).toBe(true);
    const selection = { courses: {}, goal: "skip" as const, preferences: "overwrite" as const };
    expect(hasSelectedWork(preview, selection)).toBe(true);
    expect(await applyImport(store, [], { theme: "dark" }, selection, storage)).toEqual({ added: 0, preferencesChanged: 2 });
    expect(storage.dump()).toEqual({ "nabu.theme": "dark" });
  });

  it("offers no option when the backup matches this device", async () => {
    const store = await openStore();
    const storage = makeStorage({ "nabu.theme": "dark" });
    const a = answerEvent(1, "fa");
    await store.append([a]);
    const preview = inspectImport([a], { theme: "dark" }, await store.allEvents(), readDevicePreferences(storage));
    expect(hasAnyOption(preview)).toBe(false);
    expect(hasSelectedWork(preview, defaultSelection(preview))).toBe(false);
  });

  it("adds the weekly goal beside the device's own, and reads a preferences-only backup", async () => {
    const store = await openStore();
    const storage = makeStorage();
    const oldGoal = goalEvent(1, 3);
    const backupGoal = goalEvent(2, 5);
    await store.append([oldGoal]);

    const preview = inspectImport([backupGoal], { sound: false }, await store.allEvents(), readDevicePreferences(storage));
    expect(preview.courses).toEqual([]);
    expect(preview.goal).toEqual({ incoming: 1, fresh: 1, existing: 1, canMerge: true });
    expect(preview.preferences).toMatchObject({ incoming: 1, addable: 1, conflicts: 0, canMerge: true, canOverwrite: false });

    expect(await applyImport(store, [backupGoal], { sound: false }, defaultSelection(preview), storage)).toEqual({ added: 1, preferencesChanged: 1 });
    // Both goals are kept; the latest (by time) is the one the game state reads.
    expect((await store.allEvents()).map((e) => e.id).sort()).toEqual([oldGoal.id, backupGoal.id]);
    expect(storage.dump()).toEqual({ "nabu.sound": "off" });

    const prefsOnlyText = JSON.stringify({ format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: "2026-12-18T12:00:00Z", events: [], preferences: { theme: "dark" } });
    expect(readBackupFile(prefsOnlyText, validEvent)).toEqual({ events: [], old: [], invalid: 0, preferences: { theme: "dark" }, isBackup: true });
  });
});
