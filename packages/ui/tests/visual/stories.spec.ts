/**
 * Every story renders under en, en-XA and ar-XB (gameplan §11.9) with the
 * chrome direction its locale implies and without runtime errors. New stories
 * join automatically: the list comes from Storybook's own index.json.
 */
import { expect, test } from "@playwright/test";
import { comparesPixels, settle } from "./checks.ts";
import { storyUrl, UI_LOCALES } from "./matrix.ts";

interface IndexEntry {
  readonly id: string;
  readonly type: "story" | "docs";
}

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
    const index = (await (await request.get("/index.json")).json()) as { entries: Record<string, IndexEntry> };
    expect(Object.values(index.entries).filter((e) => e.type === "story").length).toBeGreaterThan(1);
  });

  for (const [ui, dir] of Object.entries(UI_LOCALES)) {
    test(`all stories render in ${ui}`, async ({ page, request }) => {
      const index = (await (await request.get("/index.json")).json()) as { entries: Record<string, IndexEntry> };
      const stories = Object.values(index.entries).filter((e) => e.type === "story");
      // One test walks every story: its time grows with their number (about a third of a second each).
      test.setTimeout(30_000 + stories.length * 500);
      for (const story of stories) {
        const errors: string[] = [];
        page.removeAllListeners("pageerror");
        page.on("pageerror", (e) => errors.push(String(e)));
        await page.goto(storyUrl(story.id, { uiLocale: "en", pseudoLocale: ui === "en" ? "off" : ui }));
        await settle(page, "[data-ui-root]");
        await expect(page.locator("[data-ui-root]"), story.id).toHaveAttribute("dir", dir);
        await expect(page.locator("[data-ui-root]"), story.id).toHaveAttribute("lang", ui);
        expect(errors, story.id).toEqual([]);
        if (comparesPixels && !OWN_MATRIX_PREFIXES.some((p) => story.id.startsWith(p)) && !OWN_MATRIX.has(story.id)) {
          await expect(page.locator("#storybook-root")).toHaveScreenshot(`story__${story.id}__${ui}.png`);
        }
      }
    });
  }
});
