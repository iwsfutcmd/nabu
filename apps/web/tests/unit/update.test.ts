/**
 * A course newer than the running build (a deploy raised the bundle format while an older build was open or cached):
 * the loader names the format it needs, and the app reloads for it once, never in a loop.
 */
import { BUNDLE_FORMAT } from "@nabu/core/lesson";
import { newerFormatNeeded } from "@nabu/ui/player";
import { describe, expect, it } from "vitest";
import { shouldReload } from "../../src/update.ts";

const failed = (cause: unknown): Error => new Error("chg: failed", { cause });

describe("a course of a newer format", () => {
  it("is told apart from any other failure to load", () => {
    expect(newerFormatNeeded(failed({ code: "format", version: BUNDLE_FORMAT + 1 }))).toBe(BUNDLE_FORMAT + 1);
    // An older bundle (a stale copy) is not the app's to update, nor is a network or integrity failure.
    expect(newerFormatNeeded(failed({ code: "format", version: BUNDLE_FORMAT - 1 }))).toBeUndefined();
    expect(newerFormatNeeded(failed({ code: "missing-file", path: "units/u01.json" }))).toBeUndefined();
    expect(newerFormatNeeded(new Error("bundles/chg/manifest.json: 404"))).toBeUndefined();
    expect(newerFormatNeeded("format")).toBeUndefined();
  });

  it("reloads the page once for a format, then leaves it to the learner", () => {
    expect(shouldReload(14, null)).toBe(true);
    expect(shouldReload(14, "14")).toBe(false);
    // A later format reloads again.
    expect(shouldReload(15, "14")).toBe(true);
  });
});
