/**
 * The debug pages' stories render frozen courses (src/data/frozen, #403), so content changes never move their
 * visual baselines. Frozen data still has to be what this build reads: a bundle format the app has moved past
 * fails here first, with what to run, rather than as a story error in the visual matrix.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { assembleCourse, BUNDLE_FORMAT, courseData, MEDIA_ROLES } from "@nabu/core/lesson";
import type { BundleManifest } from "@nabu/schema";
import { describe, expect, it } from "vitest";

const FROZEN = resolve(import.meta.dirname, "../src/data/frozen/bundles");
const ROOT = resolve(import.meta.dirname, "../../..");
const numberingSystems = JSON.parse(readFileSync(join(ROOT, "packages/i18n/src/generated/numbering-systems.json"), "utf8")) as Record<string, string>;
const REFREEZE = "the frozen courses are older than this build reads: run `pnpm bundles`, then `node scripts/freeze-data.ts` in packages/ui, and update the visual baselines in the pinned image (or `--restamp`, where the new format adds only what frozen units leave out)";

describe("frozen courses for the debug pages' stories (#403)", () => {
  const courses = readdirSync(FROZEN);

  it("freezes a course in each direction the matrix checks", () => {
    expect(courses).toEqual(expect.arrayContaining(["apc", "fa", "grc", "tok", "uz", "yue"]));
  });

  for (const id of courses)
    it(`${id} is in the bundle format this build reads, and assembles`, () => {
      const manifest = JSON.parse(readFileSync(join(FROZEN, id, "manifest.json"), "utf8")) as BundleManifest;
      expect(manifest.formatVersion, REFREEZE).toBe(BUNDLE_FORMAT);
      expect(manifest.files.some((f) => MEDIA_ROLES.has(f.role) && f.role !== "image"), "no audio is frozen").toBe(false);
      const files = new Map<string, unknown>(manifest.files.filter((f) => !MEDIA_ROLES.has(f.role)).map((f) => [f.path, JSON.parse(readFileSync(join(FROZEN, id, f.path), "utf8")) as unknown]));
      for (const orthography of manifest.orthographies) {
        const course = assembleCourse({ manifest, files, numberingSystems }, orthography);
        expect(course.ok, `${id} ${orthography}: ${REFREEZE}`).toBe(true);
        if (course.ok) expect(courseData(course.value).sentences.length, `${id} ${orthography}`).toBeGreaterThan(0);
      }
    });
});
