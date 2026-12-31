/**
 * A sentence's persons in the visual matrix: UI {en, en-XA, ar-XB} × target {fa, yue-Hant-HK,
 * uz-Latn, apc-Arab}, horizontal. The tags under the support-language prompt (a gap-fill's hint
 * too, ADR 0056) follow the UI's language and direction, and never clip; what the sentence's author says of it (ADR 0147)
 * follows the support language's, whatever the UI's.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { comparesPixels, expectNoClipping, platformFonts, settle } from "./checks.ts";
import { cellGlobals, cells, storyUrl } from "./matrix.ts";

const STORIES = [
  { story: "player-persons--tagged", name: "persons", persons: "speaker:f addressee:pl", notes: 0 },
  { story: "player-persons--gap-fill", name: "persons-gap-fill", persons: "speaker:f addressee:pl", notes: 0 },
  { story: "player-persons--situation", name: "persons-situation", persons: "speaker:f", notes: 1 },
] as const;

for (const cell of cells()) {
  if (cell.writingMode !== "horizontal-tb") continue;
  for (const { story, name, persons, notes } of STORIES) test(`${name}: ${cell.ui} × ${cell.target}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto(storyUrl(story, cellGlobals(cell)));
    await settle(page, "[data-lesson-player]");
    const player = page.locator("[data-lesson-player]");
    const tags = page.locator("[data-persons]");
    await expect(tags).toHaveAttribute("data-persons", persons);
    const said = tags.locator(":scope > span:not([data-note])");
    await expect(said).toHaveCount(persons.split(" ").length);
    const note = tags.locator("[data-note] > *");
    await expect(note).toHaveCount(notes);
    // Lined up under the (support-language) prompt; each tag in the UI's direction.
    expect(await tags.evaluate((el) => getComputedStyle(el).direction)).toBe("ltr");
    for (const dir of await said.evaluateAll((els) => els.map((e) => getComputedStyle(e).direction))) expect(dir).toBe(cell.uiDir);
    for (const dir of await note.evaluateAll((els) => els.map((e) => getComputedStyle(e).direction))) expect(dir).toBe("ltr");

    const used = await platformFonts(page, "[data-lesson-player] :is(h2, p, label, button, [data-kind], li, span)");
    expect(used.filter((u) => !u.custom), "system-font fallback").toEqual([]);
    await expectNoClipping(page, player);
    const axe = await new AxeBuilder({ page }).include("[data-lesson-player]").analyze();
    expect(axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    expect(errors).toEqual([]);
    if (comparesPixels) await expect(player).toHaveScreenshot(`${name}__${cell.name}.png`);
  });
}
