/**
 * The landing page credits the texts the stories quote (issue #16): each work with the passages read from it,
 * the edition they were taken from and its licence, from the committed bundles' `source` and `license`.
 */
import { join, resolve } from "node:path";
import { createTranslator, sourceCatalog } from "@nabu/i18n";
import { describe, expect, it } from "vitest";
import { landingCourses, landingPage } from "../../landing.ts";

const BUNDLES = join(resolve(import.meta.dirname, "../../../.."), "apps/web/public/bundles");
const t = createTranslator({ locale: "en", catalogs: [sourceCatalog()] });

describe("the texts the stories quote", () => {
  const courses = new Map(landingCourses(BUNDLES).map((c) => [c.id, c]));

  it("hbo reads the Codex, in the public domain, Genesis first", () => {
    const [codex, ...others] = courses.get("hbo")?.texts ?? [];
    expect(others).toEqual([]);
    expect(codex?.work).toBe("Hebrew Bible");
    expect(codex?.edition).toContain("Westminster Leningrad Codex");
    expect(codex?.license).toBe("LicenseRef-PublicDomain");
    expect(codex?.passages[0]).toBe("Genesis 1:3–5");
  });

  it("a quoted line of an authored story is credited (es: Martí's verses), and a course quoting nothing has no texts", () => {
    const marti = courses.get("es")?.texts.find((x) => x.work.startsWith("José Martí"));
    expect(marti?.license).toBe("LicenseRef-PublicDomain");
    expect(marti?.passages).toContain("XXXIX, line 2");
    expect(courses.get("fa")?.texts).toEqual([]);
  });

  it("an ancient text read from a digital edition is public domain (grc: Perseus; the owner, issue #110)", () => {
    const licenses = new Set(courses.get("grc")?.texts.map((x) => x.license));
    expect([...licenses]).toEqual(["LicenseRef-PublicDomain"]);
  });

  it("the page lists them course by course, public domain in words", async () => {
    const html = await landingPage({ bundles: BUNDLES, demo: "demo/", stylesheets: [], audioCourses: [] });
    expect(html).toContain(`<h2 id="texts">${t.format("landing.texts.title")}</h2>`);
    expect(html).toContain('data-texts="hbo"');
    expect(html).not.toContain('data-texts="fa"');
    expect(html).toContain(t.format("landing.texts.license", { license: t.format("landing.texts.public-domain") }));
  });
});
