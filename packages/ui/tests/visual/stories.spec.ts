/**
 * Every story renders under en, en-XA and ar-XB (gameplan §11.9) with the
 * chrome direction its locale implies and without runtime errors. New stories
 * join automatically: the list comes from Storybook's own index.json, read
 * from the build while the tests are collected (as theme.spec.ts does), so
 * each story is a test of its own: it has the default time limit, a failure
 * names it, and the stories spread across workers and shards (issue #140).
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";
import { comparesPixels, settle } from "./checks.ts";
import { storyUrl, UI_LOCALES } from "./matrix.ts";

interface IndexEntry {
  readonly id: string;
  readonly type: "story" | "docs";
}

const INDEX = resolve(import.meta.dirname, "../../storybook-static/index.json");
if (!existsSync(INDEX)) throw new Error("build Storybook first (pnpm build-storybook)");
const STORIES = Object.values((JSON.parse(readFileSync(INDEX, "utf8")) as { entries: Record<string, IndexEntry> }).entries)
  .filter((e) => e.type === "story")
  .map((e) => e.id);

/** Stories whose pixels have a matrix of their own: the exercise card, the player, corrections, review, the word list; the check fixtures are broken on purpose. */
const OWN_MATRIX_PREFIXES = ["demo-exercise-card", "player-", "corrections-", "review-", "words-", "fixtures-"] as const;

/**
 * Single stories another spec shoots whole, under every UI locale and target: ai.spec.ts the explanation and
 * the roleplay, data.spec.ts the data browser's three views, story.spec.ts the reader reading and asking. The
 * glossed and read-again screens stay here (story.spec.ts shoots the glossed screen's dialog alone, and never
 * reads again), and so do the rules explorer's (rules.spec.ts shoots only its live result).
 */
const OWN_MATRIX: ReadonlySet<string> = new Set([
  "ai-explain-and-roleplay--explain-my-answer",
  "ai-explain-and-roleplay--roleplay",
  "data--words",
  "data--forms",
  "data--sentences",
  "reading-story-reader--reading",
  "reading-story-reader--question",
]);

test.describe("every story × pseudo-locales", () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 1000, "one viewport is enough for the smoke pass");

  test("index lists stories", async ({ request }) => {
    // The served index is the one the tests were collected from.
    const index = (await (await request.get("/index.json")).json()) as { entries: Record<string, IndexEntry> };
    const served = Object.values(index.entries).filter((e) => e.type === "story").map((e) => e.id);
    expect(STORIES.length).toBeGreaterThan(1);
    expect(served).toEqual(STORIES);
  });

  for (const [ui, dir] of Object.entries(UI_LOCALES)) {
    for (const story of STORIES) {
      test(`${story} renders in ${ui}`, async ({ page }) => {
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(String(e)));
        await page.goto(storyUrl(story, { uiLocale: "en", pseudoLocale: ui === "en" ? "off" : ui }));
        await settle(page, "[data-ui-root]");
        await expect(page.locator("[data-ui-root]")).toHaveAttribute("dir", dir);
        await expect(page.locator("[data-ui-root]")).toHaveAttribute("lang", ui);
        expect(errors).toEqual([]);
        if (comparesPixels && !OWN_MATRIX_PREFIXES.some((p) => story.startsWith(p)) && !OWN_MATRIX.has(story)) {
          await expect(page.locator("#storybook-root")).toHaveScreenshot(`story__${story}__${ui}.png`);
        }
      });
    }
  }
});
