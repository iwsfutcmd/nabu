/**
 * The course on the learner's track (ADR 0161): one object per load and track, a node's own track for
 * a session of another, and the choice logged as an event the API's schema takes.
 */
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { MAIN_TRACK, replay } from "@nabu/core/learner";
import { assembleCourse, MEDIA_ROLES } from "@nabu/core/lesson";
import type { BundleManifest, BundleUnit } from "@nabu/schema";
import type { LoadedCourse } from "@nabu/ui/player";
import { describe, expect, it } from "vitest";
import { validEvent } from "../../src/event-schema.ts";
import { trackEvent } from "../../src/session.ts";
import { onLearnersTrack, trackOfNode } from "../../src/track.ts";

const ROOT = resolve(import.meta.dirname, "../../../..");
const BUNDLES = join(ROOT, "apps/web/public/bundles");
const numberingSystems = JSON.parse(readFileSync(join(ROOT, "packages/i18n/src/generated/numbering-systems.json"), "utf8")) as Record<string, string>;

/** fa with its last unit of its own on a track "t". */
const tracked = (): LoadedCourse => {
  const manifest = JSON.parse(readFileSync(join(BUNDLES, "fa", "manifest.json"), "utf8")) as BundleManifest;
  const files = new Map<string, unknown>(manifest.files.filter((f) => !MEDIA_ROLES.has(f.role)).map((f) => [f.path, JSON.parse(readFileSync(join(BUNDLES, "fa", f.path), "utf8")) as unknown]));
  const last = manifest.units.filter((u) => !u.id.startsWith("drill-")).at(-1);
  if (last === undefined) throw new Error("fa has no units");
  files.set(last.file, { ...(files.get(last.file) as BundleUnit), track: "t" });
  const units = [...manifest.units.filter((u) => u.id !== last.id), { ...last, track: "t" }];
  const changed: BundleManifest = { ...manifest, units, tracks: [{ id: "t", kind: "closed-first", names: { en: { track: "T" } }, units: [last.id] }] };
  const course = assembleCourse({ manifest: changed, files, numberingSystems });
  if (!course.ok) throw new Error(JSON.stringify(course.error));
  return { course: course.value, manifest: changed } as unknown as LoadedCourse;
};

describe("onLearnersTrack", () => {
  it("keeps the load on the main track, and gives one object per track", () => {
    const loaded = tracked();
    expect(onLearnersTrack(loaded, MAIN_TRACK)).toBe(loaded);
    const view = onLearnersTrack(loaded, "t");
    expect(view).not.toBe(loaded);
    expect(onLearnersTrack(loaded, "t")).toBe(view);
    expect(view.course.track).toBe("t");
    expect(view.course.units.every((u) => u.track === "t" || u.nodes.every((n) => n.kind === "script"))).toBe(true);
  });

  it("finds the track a node is on, whichever track the course is viewed on", () => {
    const loaded = tracked();
    const own = loaded.course.allUnits?.find((u) => u.track === "t")?.nodes[0]?.id ?? "";
    const main = loaded.course.units[0]?.nodes[0]?.id ?? "";
    expect(trackOfNode(loaded.course, own)).toBe("t");
    expect(trackOfNode(onLearnersTrack(loaded, "t").course, main)).toBe(MAIN_TRACK);
    expect(trackOfNode(loaded.course, "no-such-node")).toBeUndefined();
  });
});

describe("trackEvent", () => {
  it("is an event the API takes, and the fold reads", () => {
    const loaded = tracked();
    const event = trackEvent(loaded.course, "t", "device-1", new Date("2026-11-29T12:00:00Z"));
    expect(validEvent(event)).toBe(true);
    expect(replay([event]).track).toBe("t");
  });
});
