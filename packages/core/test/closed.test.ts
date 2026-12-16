/**
 * The grammar words page's progress (ADR 0162 amendment): apc's closed classes, from its committed
 * bundle, on its closed-first track; statuses from the log, zeros listed and never counted.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { BundleManifest } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { closedPhaseUnits, closedProgress, hasClosedClasses, MAIN_TRACK, replay, type LearnerState } from "../src/learner/index.ts";
import { assembleCourse, coreFiles, onTrack, type CourseView } from "../src/lesson/index.ts";

const ROOT = join(import.meta.dirname, "../../..");
const BUNDLES = join(ROOT, "apps/web/public/bundles");
const numberingSystems = JSON.parse(readFileSync(join(ROOT, "packages/i18n/src/generated/numbering-systems.json"), "utf8")) as Record<string, string>;

const load = (id: string): CourseView => {
  const read = (path: string): unknown => JSON.parse(readFileSync(join(BUNDLES, id, path), "utf8")) as unknown;
  const manifest = read("manifest.json") as BundleManifest;
  const files = new Map(coreFiles(manifest).map((f) => [f.path, read(f.path)] as const));
  const course = assembleCourse({ manifest, files, numberingSystems });
  if (!course.ok) throw new Error(JSON.stringify(course.error));
  return course.value;
};

const apc = load("apc");
const track = onTrack(apc, "closed-first");

/** A state where `lexemes` were each shown right in every skill the course asks, and `practised` met once. */
const stateWith = (known: readonly string[], practised: readonly string[]): LearnerState => {
  const base = replay([]);
  const card = { reps: 1 } as unknown as LearnerState["cards"][string];
  const cards = { ...base.cards };
  const shown = { ...base.shown };
  for (const id of [...known, ...practised]) cards[`${id}|recognize`] = card;
  for (const id of known) for (const skill of ["recognize", "produce", "listen"]) shown[`${id}|${skill}`] = "2026-11-30";
  return { ...base, cards, shown };
};

describe("closedProgress", () => {
  it("lists every closed lexeme of the bundle, and counts none of the zeros", () => {
    expect(hasClosedClasses(apc)).toBe(true);
    const p = closedProgress(track, replay([]));
    const items = p.groups.flatMap((g) => g.items);
    const closed = apc.lexicon.lexemes.filter((l) => l.closed === true);
    expect(items.map((i) => i.lexeme).sort()).toEqual(closed.map((l) => l.id).sort());
    const zeros = closed.filter((l) => l.zero === true).length;
    expect(zeros).toBeGreaterThan(0);
    expect(p.total).toBe(closed.length - zeros);
    expect(p.known).toBe(0);
    expect(p.new).toBe(p.total);
    expect(items.filter((i) => i.status === "zero")).toHaveLength(zeros);
  });

  it("groups by part of speech in the order the track teaches them: pronouns first, the bound lexemes together", () => {
    const p = closedProgress(track, replay([]));
    expect(p.groups[0]?.group).toBe("PRON");
    expect(p.groups[0]?.items[0]?.lexeme).toBe("lexeme:ana");
    expect(p.groups.some((g) => g.group === "bound")).toBe(true);
    expect(new Set(p.groups.map((g) => g.group)).size).toBe(p.groups.length);
  });

  it("says known, being learned or not met from the log", () => {
    const p = closedProgress(track, stateWith(["lexeme:ana"], ["lexeme:enta"]));
    const status = (id: string): string | undefined => p.groups.flatMap((g) => g.items).find((i) => i.lexeme === id)?.status;
    expect(status("lexeme:ana")).toBe("known");
    expect(status("lexeme:enta")).toBe("learning");
    expect(status("lexeme:hiyye")).toBe("new");
    expect([p.known, p.learning]).toEqual([1, 1]);
  });

  it("counts the closed phase's lessons unit by unit on a closed-first track, and none on the main one", () => {
    const units = closedPhaseUnits(track).map((u) => u.id);
    expect(units[0]).toBe("cf01");
    expect(units.at(-1)).toBe("cf13");
    const p = closedProgress(track, replay([]));
    expect(p.units.map((u) => u.unit)).toEqual(units);
    expect(p.units.every((u) => u.done === 0 && u.lessons > 0)).toBe(true);
    expect(closedProgress(onTrack(apc, MAIN_TRACK), replay([])).units).toEqual([]);
  });

  it("finds no closed classes in a course whose language states none", () => {
    // Every fixture course states some (tok's function words since #90): a view of tok's with none marked.
    const tok = load("tok");
    const none: CourseView = { ...tok, lexicon: { ...tok.lexicon, lexemes: tok.lexicon.lexemes.map(({ closed: _, ...l }) => l) } };
    expect(hasClosedClasses(tok)).toBe(true);
    expect(hasClosedClasses(none)).toBe(false);
  });
});
