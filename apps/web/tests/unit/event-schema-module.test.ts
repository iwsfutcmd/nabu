/**
 * The validators the build ships in place of src/event-schema.ts (vite-event-schema.ts): Ajv's
 * standalone code, with no `new Function` and no require(), judging events as the source does
 * (issue #24: the deployment's Content-Security-Policy has no 'unsafe-eval').
 */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { LearnerEvent, OrthographyId } from "@nabu/schema";
import { afterAll, describe, expect, it } from "vitest";
import { validEvent, validOldEvent } from "../../src/event-schema.ts";
import { eventSchemaModule } from "../../vite-event-schema.ts";

const event: LearnerEvent = {
  id: "00000000-0000-7000-8000-000000000001",
  type: "answer_submitted",
  schema: 2,
  device: "phone",
  course: "fa",
  orthography: "fa-Arab/standard" as OrthographyId,
  support: "en",
  bundle: "0".repeat(64),
  session: "00000000-0000-7000-a000-000000000001",
  clientTime: "2026-11-12T09:00:01.000+01:00",
  localDate: "2026-11-12",
  tz: "Europe/Paris",
  exercise: { id: "choose-translation:s1", template: "choose-translation", item: "s1", parts: [] },
  attempt: 1,
  input: { method: "choice", latencyMs: 2100 },
  outcome: { kind: "CORRECT", notes: [], labels: [], parts: [] },
};

// Beside the app's own node_modules, so the module's imports of Ajv's runtime helpers resolve.
const dir = mkdtempSync(join(import.meta.dirname, ".event-schema-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("the shipped event validators", () => {
  const code = eventSchemaModule();

  it("build no function from a string, and load nothing with require()", () => {
    expect(code).not.toMatch(/\bnew Function\b|\bFunction\(|\beval\(/u);
    expect(code).not.toMatch(/\brequire\(/u);
    expect(code).toMatch(/export const validEvent\b/u);
    expect(code).toMatch(/export const validOldEvent\b/u);
  });

  it("judge events as the source's validators do", async () => {
    const file = join(dir, "event-schema.mjs");
    writeFileSync(file, code);
    const shipped = (await import(pathToFileURL(file).href)) as { validEvent: (v: unknown) => boolean; validOldEvent: (v: unknown) => boolean };
    const cases: unknown[] = [
      event,
      { ...event, appVersion: "2" },
      { ...event, id: "not a uuid" },
      { ...event, input: { method: "typed", latencyMs: 1, text: "x".repeat(5000) } },
      { ...event, schema: 1 },
      "a photo, perhaps",
    ];
    for (const value of cases) {
      expect(shipped.validEvent(value)).toBe(validEvent(value));
      expect(shipped.validOldEvent(value)).toBe(validOldEvent(value));
    }
    expect(shipped.validEvent(event)).toBe(true);
  });
});
