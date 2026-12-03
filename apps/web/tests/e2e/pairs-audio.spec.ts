/**
 * Clips that play by themselves:
 * - match the pairs: a tapped word says itself when it has a clip; meanings say nothing;
 * - a card that asks what a target sentence means says it as it opens (choose the translation, the
 *   word bank from the target), as a listening card says its clip;
 * - every card with a clip says it once answered (complete the translation, translations both
 *   ways, gap-fill, pictures, pronunciation, listening cards again);
 * - with sound off nothing plays: off in Preferences or the lesson's header (the play buttons still
 *   work), and while listening is off: after "Can't listen now", or turned off in Preferences (P6, S8).
 */
import { cardGallery, LISTENING } from "@nabu/core/lesson";
import { expect, test, type Page } from "@playwright/test";
import { answer, expectRightAndContinue, loadCourse, waitFor } from "./solver.ts";

declare global {
  interface Window {
    nabuPlayed?: string[];
  }
}

/** Records which clip each play() asks for, instead of playing it. */
const recordPlays = async (page: Page): Promise<void> => {
  await page.addInitScript(() => {
    window.nabuPlayed = [];
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      window.nabuPlayed?.push(this.dataset["clip"] ?? this.src);
      return Promise.resolve();
    };
  });
};

const tryCard = async (page: Page, template: string, query = "", route = "#/fa/fa-Arab.standard"): Promise<void> => {
  await page.goto(`/?debug=1${query}${route}/cards`);
  await page.locator(`[data-card="${template}"] [data-action=try-card]`).click();
  await expect(page.locator("[data-debug-template]")).toHaveAttribute("data-debug-template", template);
};
const pairsCard = (page: Page, query: string): Promise<void> => tryCard(page, "match-pairs", query);

test("a tapped word plays its clip; a meaning plays nothing", { tag: "@keyboard-only" }, async ({ page }) => {
  const course = loadCourse("fa", "fa-Arab/standard");
  const ex = cardGallery(course, 7).find((c) => c.template === "match-pairs")?.exercise;
  if (ex?.template !== "match-pairs") throw new Error("fa has a match-pairs card");
  const at = ex.parts.findIndex((part) => course.audio[part] !== undefined);
  expect(at).toBeGreaterThanOrEqual(0);
  const clip = course.audio[ex.parts[at] ?? ""]?.normal.path;

  await recordPlays(page);
  await pairsCard(page, "");
  await expect(page.locator(`[data-pair="left-${String(at)}"]`)).toHaveAttribute("data-clip", clip ?? "");
  await page.locator(`[data-pair="left-${String(at)}"]`).click();
  await expect.poll(() => page.evaluate(() => window.nabuPlayed)).toEqual([clip]);
  await page.locator('[data-pair="right-0"]').click();
  expect(await page.evaluate(() => window.nabuPlayed)).toEqual([clip]);
});

test("with sound off, a tapped word plays nothing", { tag: "@keyboard-only" }, async ({ page }) => {
  await recordPlays(page);
  await pairsCard(page, "&sound=off");
  await page.locator('[data-pair^="left-"][data-clip]').first().click();
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.nabuPlayed)).toEqual([]);
});

test("complete the translation: once answered, the whole sentence is said", { tag: "@keyboard-only" }, async ({ page }) => {
  // apc's gallery card is a sentence with a clip (fa's, uz's and yue's are held back or have none).
  const course = loadCourse("apc", "apc-Arab/standard");
  const ex = cardGallery(course, 7).find((c) => c.template === "complete-translation")?.exercise;
  if (ex?.template !== "complete-translation") throw new Error("apc has a complete-translation card");
  const clip = course.audio[ex.item]?.normal.path;
  expect(clip).toBeDefined();

  await recordPlays(page);
  await tryCard(page, "complete-translation", "", "#/apc/apc-Arab.standard");
  expect(await page.evaluate(() => window.nabuPlayed)).toEqual([]);
  await answer(page, ex, "keyboard");
  await expect(page.locator("[data-feedback]")).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.nabuPlayed)).toEqual([clip]);
  await expect(page.locator("[data-lesson-player] [data-action=play]")).toBeVisible();
});

/** Cards that say their clip once answered, beyond complete-the-translation (some also as they open: SAY_ON_OPEN). */
const SAY_WHEN_ANSWERED = ["choose-translation", "translate-tap.l2-l1", "translate-tap.l1-l2", "translate-type.l1-l2", "gap-fill", "select-image", "vocalize", "listen-type"] as const;

/** Cards that say their clip as they open too: the sentence whose meaning they ask, and listening cards' clips. */
const SAY_ON_OPEN: ReadonlySet<string> = new Set(["choose-translation", "translate-tap.l2-l1"]);
const saysOnOpen = (template: string): boolean => template.startsWith("listen-") || SAY_ON_OPEN.has(template);

for (const template of SAY_WHEN_ANSWERED) {
  test(`${template}: once answered, the card's clip is said`, { tag: "@keyboard-only" }, async ({ page }) => {
    const course = loadCourse("apc", "apc-Arab/standard");
    const ex = cardGallery(course, 7).find((c) => c.template === template)?.exercise;
    const clip = ex === undefined ? undefined : course.audio[ex.item]?.normal.path;
    test.skip(ex === undefined || clip === undefined, `apc's gallery has no ${template} card with a clip`);
    if (ex === undefined || clip === undefined) return;

    await recordPlays(page);
    await tryCard(page, template, "", "#/apc/apc-Arab.standard");
    const opened = saysOnOpen(template) ? [clip] : [];
    await expect.poll(() => page.evaluate(() => window.nabuPlayed)).toEqual(opened);
    await answer(page, ex, "keyboard");
    await expect(page.locator("[data-feedback]")).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.nabuPlayed)).toEqual([...opened, clip]);
  });
}

for (const template of SAY_ON_OPEN) {
  test(`${template}: its sentence is said as it opens, never with sound off`, { tag: "@keyboard-only" }, async ({ page }) => {
    const course = loadCourse("apc", "apc-Arab/standard");
    const ex = cardGallery(course, 7).find((c) => c.template === template)?.exercise;
    const clip = ex === undefined ? undefined : course.audio[ex.item]?.normal.path;
    test.skip(ex === undefined || clip === undefined, `apc's gallery has no ${template} card with a clip`);
    if (ex === undefined || clip === undefined) return;

    await recordPlays(page);
    await tryCard(page, template, "", "#/apc/apc-Arab.standard");
    await expect.poll(() => page.evaluate(() => window.nabuPlayed)).toEqual([clip]);
    // With sound off it waits to be asked: its play button still plays (D18).
    await page.evaluate(() => (window.nabuPlayed = []));
    await tryCard(page, template, "&sound=off", "#/apc/apc-Arab.standard");
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => window.nabuPlayed)).toEqual([]);
    await page.locator("[data-prompt-audio] [data-action=play]").click();
    await expect.poll(() => page.evaluate(() => window.nabuPlayed)).toEqual([clip]);
  });
}

test("a clip said as its card opens plays once it has loaded, never while it is still coming (Bluetooth, Firefox on Android)", { tag: "@keyboard-only" }, async ({ page }) => {
  const course = loadCourse("fa", "fa-Arab/standard");
  const ex = cardGallery(course, 7).find((c) => c.template === "minimal-pair")?.exercise;
  if (ex?.template !== "minimal-pair") throw new Error("fa's gallery has a minimal-pair card");
  const clip = ex.audio.normal.path;

  // What each play() finds loaded: HAVE_ENOUGH_DATA (4) is a clip that can play through.
  await page.addInitScript(() => {
    window.nabuPlayed = [];
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      window.nabuPlayed?.push(`${this.dataset["clip"] ?? ""}@${String(this.readyState)}`);
      return Promise.resolve();
    };
  });
  // Clips come slowly, as over a phone's network.
  await page.route("**/audio/*.mp3", async (route) => {
    await new Promise((done) => setTimeout(done, 500));
    await route.continue();
  });
  await tryCard(page, "minimal-pair");
  await expect.poll(() => page.evaluate(() => window.nabuPlayed)).toEqual([`${clip}@4`]);
});

test("sound off in Preferences: nothing plays by itself, the play buttons still work, and the lesson's switch is the same setting (P6)", { tag: "@keyboard-only" }, async ({ page }) => {
  const course = loadCourse("apc", "apc-Arab/standard");
  const ex = cardGallery(course, 7).find((c) => c.template === "complete-translation")?.exercise;
  if (ex?.template !== "complete-translation") throw new Error("apc has a complete-translation card");
  const clip = course.audio[ex.item]?.normal.path;
  expect(clip).toBeDefined();

  await recordPlays(page);
  await page.goto("/#/preferences");
  await expect(page.locator("[data-preference=sound] [data-sound-choice]")).toHaveText(["On", "Off"]);
  await expect(page.locator("[data-sound-choice=on] input")).toBeChecked();
  await page.locator("[data-sound-choice=off]").click();
  await tryCard(page, "complete-translation", "", "#/apc/apc-Arab.standard");
  const toggle = page.locator("[data-lesson-player] [data-action=sound]");
  await expect(toggle).toHaveAttribute("data-sound", "off");
  await answer(page, ex, "keyboard");
  await expect(page.locator("[data-feedback]")).toBeVisible();
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => window.nabuPlayed)).toEqual([]);
  // Asking for it is another thing: a play button plays.
  await page.locator("[data-answer-audio] [data-action=play]").click();
  await expect.poll(() => page.evaluate(() => window.nabuPlayed)).toEqual([clip]);
  // The lesson's speaker button changes the same setting.
  await toggle.click();
  await expect(toggle).toHaveAttribute("data-sound", "on");
  await page.goto("/#/preferences");
  await expect(page.locator("[data-sound-choice=on] input")).toBeChecked();
});

// "Can't listen now" puts listening off for an hour; Preferences turns it off until turned back on (S8).
const LISTENING_OFF = {
  "put off for an hour": () => localStorage.setItem("nabu.listening-off-until", String(Date.now() + 3_600_000)),
  "turned off in Preferences": () => localStorage.setItem("nabu.listening", "off"),
} as const;

for (const [how, off] of Object.entries(LISTENING_OFF)) {
  test(`while listening is ${how}, no card says its clip by itself (P6)`, { tag: "@keyboard-only" }, async ({ page }) => {
    // In every session meanwhile, a card that says its clip once answered stays quiet (a play button
    // still plays when tapped, D18).
    const course = loadCourse("apc", "apc-Arab/standard");
    const all = cardGallery(course, 7).flatMap((c) => (c.exercise === undefined ? [] : [c.exercise]));
    const firstListening = all.findIndex((e) => LISTENING.has(e.template));
    const cards = all.slice(0, firstListening);
    const sayers = new Set(cards.filter((e) => (SAY_WHEN_ANSWERED as readonly string[]).includes(e.template) && course.audio[e.item] !== undefined).map((e) => e.id));
    expect(sayers.size).toBeGreaterThan(0);
    await page.addInitScript(off);
    await recordPlays(page);
    await page.goto("/?debug=1#/apc/apc-Arab.standard/cards");
    await page.locator("[data-action=play-all-cards]").click();
    for (const ex of cards) {
      await waitFor(page, ex);
      await answer(page, ex, "keyboard");
      await expect(page.locator("[data-feedback]")).toBeVisible();
      if (sayers.has(ex.id)) {
        await page.waitForTimeout(600);
        expect(await page.evaluate(() => window.nabuPlayed), ex.id).toEqual([]);
      }
      await expectRightAndContinue(page, "keyboard", ex);
    }
  });
}

