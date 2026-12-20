/**
 * Portable device backups and selective import/overwrite: exporting events + preferences,
 * comparing a backup against this device, and applying per-course, weekly-goal and preference
 * skip/merge/overwrite choices.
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
import { applyImport, defaultSelection, hasAnyOption, hasAnyOverwrite, hasSelectedWork, inspectImport, readBackupFile } from "../../src/restore.ts";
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

describe("selective import and overwrite", () => {
  it("supports importing one course, skipping another, and overwriting a third without touching unrelated courses", async () => {
    const store = await openStore();
    const storage = makeStorage({ "nabu.theme": "light" });

    // Existing device state: fa has local events 1 and 2, es has local event 10 (not in backup),
    // and open-session belongs to fa.
    const faShared = answerEvent(1, "fa");
    const faLocalOnly = answerEvent(2, "fa");
    const faIncoming = answerEvent(3, "fa");
    const yueIncoming = answerEvent(4, "yue");
    const esUntouched = answerEvent(10, "es");
    await store.append([faShared, faLocalOnly, esUntouched], { received: { [faLocalOnly.id]: "2026-12-18T09:05:00Z" } });
    await store.setAside([{ id: faLocalOnly.id, code: "bad" }]);
    await store.setMeta("open-session", { course: "fa", session: "s1" });

    const incomingEvents = [faShared, faIncoming, yueIncoming];
    const incomingPrefs = { theme: "dark" as const, targetSize: "larger" as const };
    const preview = inspectImport(incomingEvents, incomingPrefs, await store.allEvents(), readDevicePreferences(storage));

    const fa = preview.courses.find((c) => c.course === "fa");
    const yue = preview.courses.find((c) => c.course === "yue");
    expect(fa).toMatchObject({ incoming: 2, fresh: 1, existing: 2, localOnly: 1, canMerge: true, canOverwrite: true, defaultMode: "merge" });
    expect(yue).toMatchObject({ incoming: 1, fresh: 1, existing: 0, localOnly: 0, canMerge: true, canOverwrite: false, defaultMode: "merge" });
    expect(preview.preferences).toMatchObject({ incoming: 2, addable: 1, conflicts: 1, localOnly: 0, canMerge: true, canOverwrite: true, defaultMode: "merge" });

    const selection = {
      ...defaultSelection(preview),
      courses: { fa: "overwrite" as const, yue: "skip" as const },
      preferences: "merge" as const,
    };
    expect(hasAnyOption(preview)).toBe(true);
    expect(hasSelectedWork(preview, selection)).toBe(true);
    expect(hasAnyOverwrite(selection)).toBe(true);

    const result = await applyImport(store, incomingEvents, incomingPrefs, selection, storage);
    expect(result).toEqual({ added: 1, removed: 1, preferencesChanged: 1 });

    // fa now matches backup (shared + incoming); faLocalOnly is gone from events, outbox, held, received, and open-session cleared.
    expect((await store.eventsOf("fa")).map((e) => e.id).sort()).toEqual([faShared.id, faIncoming.id]);
    expect(await store.held()).toEqual({});
    expect((await store.receivedTimes()).has(faLocalOnly.id)).toBe(false);
    expect(await store.getMeta("open-session")).toBeUndefined();
    // yue was skipped; es was untouched.
    expect(await store.eventsOf("yue")).toEqual([]);
    expect((await store.eventsOf("es")).map((e) => e.id)).toEqual([esUntouched.id]);
    // Preferences merged: light kept, target-size added.
    expect(storage.dump()).toEqual({ "nabu.target-size": "larger", "nabu.theme": "light" });
  });

  it("allows rolling back a course via overwrite when the backup has no new events but the device has extra local events", async () => {
    const store = await openStore();
    const a = answerEvent(1, "fa");
    const b = answerEvent(2, "fa");
    await store.append([a, b]);

    const preview = inspectImport([a], undefined, await store.allEvents(), {});
    expect(preview.courses[0]).toMatchObject({ incoming: 1, fresh: 0, existing: 2, localOnly: 1, canMerge: false, canOverwrite: true, defaultMode: "skip" });
    expect(hasAnyOption(preview)).toBe(true);
    expect(hasSelectedWork(preview, defaultSelection(preview))).toBe(false);

    const overwriteSelection = { ...defaultSelection(preview), courses: { fa: "overwrite" as const } };
    expect(hasSelectedWork(preview, overwriteSelection)).toBe(true);
    const result = await applyImport(store, [a], undefined, overwriteSelection);
    expect(result).toEqual({ added: 0, removed: 1, preferencesChanged: 0 });
    expect((await store.eventsOf("fa")).map((e) => e.id)).toEqual([a.id]);
  });

  it("offers no actionable option when the backup matches this device identically", async () => {
    const store = await openStore();
    const storage = makeStorage({ "nabu.theme": "dark" });
    const a = answerEvent(1, "fa");
    await store.append([a]);

    const preview = inspectImport([a], { theme: "dark" }, await store.allEvents(), readDevicePreferences(storage));
    expect(hasAnyOption(preview)).toBe(false);
    expect(hasSelectedWork(preview, defaultSelection(preview))).toBe(false);
  });

  it("handles weekly goal events and preferences-only backups independently", async () => {
    const store = await openStore();
    const storage = makeStorage();
    const oldGoal = goalEvent(1, 3);
    const backupGoal = goalEvent(2, 5);
    await store.append([oldGoal]);

    const preview = inspectImport([backupGoal], { sound: false }, await store.allEvents(), readDevicePreferences(storage));
    expect(preview.courses).toEqual([]);
    expect(preview.goal).toMatchObject({ incoming: 1, fresh: 1, existing: 1, localOnly: 1, canMerge: true, canOverwrite: true });
    expect(preview.preferences).toMatchObject({ incoming: 1, addable: 1, conflicts: 0, canMerge: true, canOverwrite: false });

    const result = await applyImport(
      store,
      [backupGoal],
      { sound: false },
      { courses: {}, goal: "overwrite", preferences: "merge" },
      storage,
    );
    expect(result).toEqual({ added: 1, removed: 1, preferencesChanged: 1 });
    expect((await store.allEvents()).map((e) => e.id)).toEqual([backupGoal.id]);
    expect(storage.dump()).toEqual({ "nabu.sound": "off" });

    // A preferences-only backup parses cleanly as a valid backup (not empty).
    const prefsOnlyText = JSON.stringify({ format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: "2026-12-18T12:00:00Z", events: [], preferences: { theme: "dark" } });
    const parsed = readBackupFile(prefsOnlyText, validEvent);
    expect(parsed).toEqual({ events: [], old: [], invalid: 0, preferences: { theme: "dark" }, isBackup: true });
  });
});
