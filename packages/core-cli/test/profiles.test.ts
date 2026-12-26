import { readdirSync } from "node:fs";
import { join } from "node:path";
import { profileFiles, profileIds } from "@nabu/core/read-profile";
import { describe, expect, it } from "vitest";
import { LANGUAGES, loadRawProfiles } from "../src/load.ts";

/** Every profile is two files, Katantra's of the orthography and Nabu's in profiles/ (ADR 0193). */
describe("orthography profiles", () => {
  it("are valid once joined", () => {
    const profiles = loadRawProfiles();
    expect(profiles.map((p) => p.id)).toEqual(profileIds());
    for (const p of profiles) expect(p.id.startsWith(`${p.lang}/`), p.id).toBe(true);
  });

  it("take every orthography Katantra gives this copy", () => {
    const held = readdirSync(LANGUAGES, { recursive: true, encoding: "utf8" }).filter((f) => f.includes("/orthographies/"));
    expect(held.map((f) => join("packages/katantra/languages", f)).sort()).toEqual(profileIds().map((id) => profileFiles(id).orthography).sort());
  });
});
