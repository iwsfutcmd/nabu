/**
 * Tracks (ADR 0162): a course on a track is a view whose units are the track's, so the path, the
 * planner and every "earlier" rule read the track's order; the learner's choice is a logged event, and
 * switching undoes nothing.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { BundleManifest, BundleUnit, LearnerEvent, OrthographyId } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { MAIN_TRACK, pathNodes, pathOf, replay, type LearnerState } from "../src/learner/index.ts";
import { assembleCourse, coreFiles, lessonNodes, onTrack, type CourseView } from "../src/lesson/index.ts";
import { loadCourse } from "./learner-fixtures.ts";
import { walkPath } from "./planned.ts";
import { simulate } from "./simulator.ts";

const ROOT = join(import.meta.dirname, "../../..");
const BUNDLES = join(ROOT, "apps/web/public/bundles");
const numberingSystems = JSON.parse(readFileSync(join(ROOT, "packages/i18n/src/generated/numbering-systems.json"), "utf8")) as Record<string, string>;

/** fa as if its last two units of its own were a track of their own (the drill stays on the main track). */
const tracked = (): { readonly course: CourseView; readonly own: readonly string[] } => {
  const read = (path: string): unknown => JSON.parse(readFileSync(join(BUNDLES, "fa", path), "utf8")) as unknown;
  const manifest = read("manifest.json") as BundleManifest;
  const taught = manifest.units.filter((u) => !u.id.startsWith("drill-"));
  const own = taught.slice(-2).map((u) => u.id);
  const files = new Map(coreFiles(manifest).map((f) => [f.path, read(f.path)] as const));
  for (const u of manifest.units) {
    if (own.includes(u.id)) files.set(u.file, { ...(files.get(u.file) as BundleUnit), track: "t" });
  }
  const units = [...manifest.units.filter((u) => !own.includes(u.id)), ...manifest.units.filter((u) => own.includes(u.id)).map((u) => ({ ...u, track: "t" }))];
  const changed: BundleManifest = { ...manifest, units, tracks: [{ id: "t", kind: "closed-first", names: { en: { track: "T" } }, units: own }] };
  const course = assembleCourse({ manifest: changed, files, numberingSystems });
  if (!course.ok) throw new Error(JSON.stringify(course.error));
  return { course: course.value, own };
};

const at = (n: number): string => `2026-11-29T10:00:${String(n).padStart(2, "0")}.000Z`;
const meta = (n: number) => ({ id: `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`, schema: 2 as const, device: "d", clientTime: at(n), localDate: "2026-11-29", tz: "UTC" });
const chose = (n: number, track: string): LearnerEvent => ({ ...meta(n), type: "track_chosen", course: "fa", track });

describe("onTrack", () => {
  it("reads the main track as the course assembles, its track's units left out", () => {
    const { course, own } = tracked();
    expect(onTrack(course, MAIN_TRACK)).toBe(course);
    expect(course.units.map((u) => u.id)).not.toContain(own[0]);
    expect(course.allUnits?.map((u) => u.id)).toEqual(expect.arrayContaining([...own]));
  });

  it("gives a track's units alone, in its order, and the same view each time", () => {
    const { course, own } = tracked();
    const view = onTrack(course, "t");
    expect(view.track).toBe("t");
    expect(view.units.map((u) => u.id)).toEqual(own);
    expect(onTrack(course, "t")).toBe(view);
    expect(onTrack(view, MAIN_TRACK)).toBe(course);
    expect(pathNodes(view).every(({ unit }) => own.includes(unit.id))).toBe(true);
    expect(lessonNodes(view)[0]?.unit.id).toBe(own[0]);
  });

  it("reads a track the bundle does not have as the main track", () => {
    const { course } = tracked();
    expect(onTrack(course, "gone").units).toEqual(course.units);
  });

  it("opens a track's first node, whatever the main track has done", () => {
    const { course } = tracked();
    const view = onTrack(course, "t");
    const status = pathOf(view, replay([]));
    expect(status[0]?.status).toBe("available");
    expect(status.slice(1).every((n) => n.status === "locked")).toBe(true);
  });

  it("plans a track's lessons from its own sentences: review and distractors look back on the track alone", () => {
    const { course, own } = tracked();
    const view = onTrack(course, "t");
    const sentences = new Set(view.units.flatMap((u) => u.sentences.map((s) => s.id)));
    const others = new Set(course.units.flatMap((u) => u.sentences.map((s) => s.id)));
    const sessions = walkPath(view, { lessons: 4 });
    expect(sessions.length).toBeGreaterThan(0);
    for (const { plan } of sessions) {
      for (const ex of plan.exercises) {
        if (others.has(ex.item)) expect.unreachable(`${ex.item} is the main track's`);
        if (ex.item.startsWith("s.")) expect(sentences.has(ex.item), ex.item).toBe(true);
      }
    }
    expect(own).toHaveLength(2);
  });
});

describe("track_chosen", () => {
  it("sets the learner's track, the latest choice holding", () => {
    expect(replay([]).track).toBe(MAIN_TRACK);
    const state: LearnerState = replay([chose(2, MAIN_TRACK), chose(1, "t")]);
    expect(state.track).toBe(MAIN_TRACK);
    expect(replay([chose(1, MAIN_TRACK), chose(2, "t")]).track).toBe("t");
  });

  it("keeps the choice when the course is started over, and changes nothing else", () => {
    const reset: LearnerEvent = { ...meta(3), type: "progress_reset", course: "fa", orthography: "fa-Arab/standard" as OrthographyId, support: "en", bundle: "b", session: "00000000-0000-7000-8000-00000000beef" };
    expect(replay([chose(1, "t"), reset]).track).toBe("t");
    const { track: _, ...without } = replay([chose(1, "t")]);
    const { track: __, ...none } = replay([]);
    expect(without).toEqual(none);
  });

  it("undoes nothing when the learner switches part-way: nodes done and memories stay, and switching back finds them", () => {
    const log: LearnerEvent[] = [];
    simulate("fa", undefined, 7, 1.6, (e) => log.push(e), { days: 3 });
    const last = log.at(-1);
    if (last === undefined) throw new Error("no events");
    const later = (n: number): LearnerEvent => ({ ...chose(n, "closed-first"), id: `00000000-0000-7000-8000-${String(900 + n).padStart(12, "0")}`, clientTime: new Date(Date.parse(last.clientTime) + n * 1000).toISOString(), localDate: last.localDate });
    const before = replay(log);
    const after = replay([...log, later(1)]);
    expect(after.track).toBe("closed-first");
    const { track: _, ...kept } = after;
    const { track: __, ...was } = before;
    expect(kept).toEqual(was);
    const course = loadCourse("fa");
    const done = (state: LearnerState, view: CourseView): string[] => pathOf(view, state).filter((n) => n.status === "done").map((n) => n.node);
    expect(done(before, course).length).toBeGreaterThan(0);
    // Back on the main track, its path is as it was; the closed-first track opens on its own first node.
    const back = replay([...log, later(1), { ...chose(2, MAIN_TRACK), id: "00000000-0000-7000-8000-000000000999", clientTime: new Date(Date.parse(last.clientTime) + 2000).toISOString(), localDate: last.localDate }]);
    expect(back.track).toBe(MAIN_TRACK);
    expect(done(back, course)).toEqual(done(before, course));
    expect(pathOf(onTrack(course, "closed-first"), after).some((n) => n.status === "available")).toBe(true);
  }, 120_000);
});
