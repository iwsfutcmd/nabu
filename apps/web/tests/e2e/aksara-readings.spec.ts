/**
 * PUJL readings over aksara Jawa (ADR 0174) clear the marks over the letters: the pepet, wulu, layar and cecak
 * stand where a browser sets ruby, so the readings are lifted by each word's ink (ruby-lift.ts) as Devanagari's
 * are. Checked on word-bank tiles, where a reading set on a mark is hardest to read: each reading's box ends over
 * the top of its word's ink, measured here apart from the app, by drawing the word on a canvas at its size.
 */
import { expect, test } from "@playwright/test";
import { historyBefore, loadCourse, seedLog, sessionUrl } from "./solver.ts";

const NOW = new Date("2026-03-10T09:00:00Z");
const SEED = 7;

/** Each reading over aksara whose box reaches into its word's ink, as "word: overlap in px". */
const overlapping = (): string[] => {
  const out: string[] = [];
  const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (context === null) return ["no canvas"];
  for (const ruby of Array.from(document.querySelectorAll('[data-script="Java"] ruby'))) {
    const rt = ruby.querySelector("rt");
    if (rt === null) continue;
    const reading = rt.querySelector("[data-reading]") ?? rt;
    const word = Array.from(ruby.childNodes)
      .filter((n) => n.nodeName !== "RT")
      .map((n) => n.textContent ?? "")
      .join("");
    // The word's baseline: a zero-size box on it, set beside the word for a moment.
    const probe = document.createElement("span");
    probe.style.cssText = "display:inline-block;inline-size:0;block-size:0;vertical-align:baseline";
    ruby.insertBefore(probe, rt);
    const baseline = probe.getBoundingClientRect().top;
    probe.remove();
    // How far its ink rises over the baseline: the top inked row when the canvas draws it at its size.
    const style = getComputedStyle(ruby);
    const size = parseFloat(style.fontSize);
    const font = `${style.fontSize} ${style.fontFamily}`;
    context.font = font;
    const width = Math.ceil(context.measureText(word).width + size);
    const room = Math.ceil(3 * size);
    context.canvas.width = width;
    context.canvas.height = room + size;
    context.font = font;
    context.textBaseline = "alphabetic";
    context.fillText(word, size / 2, room);
    const pixels = context.getImageData(0, 0, width, room).data;
    let top = room;
    for (let row = 0; row < room && top === room; row += 1) {
      for (let col = 0; col < width; col += 1) {
        if ((pixels[(row * width + col) * 4 + 3] ?? 0) >= 64) {
          top = row;
          break;
        }
      }
    }
    const inkTop = baseline - (room - top);
    const bottom = reading.getBoundingClientRect().bottom;
    if (bottom > inkTop + 0.5) out.push(`${word}: ${(bottom - inkTop).toFixed(1)}`);
  }
  return out;
};

test("PUJL readings over aksara Jawa tiles stand over the marks above the letters", { tag: "@keyboard-only" }, async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  const course = loadCourse("jv", "jv-Java/simplified");
  // Its first card is a word bank whose tiles carry the pepet (ꦒꦼꦫꦃ, ꦮꦺꦴꦤ꧀ꦠꦼꦤ꧀), the wulu and the cecak (ꦲꦶꦁ).
  const node = "jv.u10.visit";
  const history = historyBefore(course, node, NOW);
  if (history.length > 0) await seedLog(page, history);
  const request = { mode: "lesson", node } as const;
  await page.goto(sessionUrl(course, request, SEED));
  const player = page.locator("[data-lesson-player]");
  await expect(player).toHaveAttribute("data-state", "answering");
  await player.locator("[data-action=display]").click();
  await page.locator("[data-display-menu] [data-toggle=readings] [data-reading=all]").click();
  await page.keyboard.press("Escape");

  const tiles = page.locator('[data-script="Java"] ruby');
  await expect(tiles.first()).toBeVisible();
  // Every word is measured (its lift set), and each reading's box ends over its word's ink.
  await expect.poll(async () => tiles.evaluateAll((rubies) => rubies.filter((r) => !r.hasAttribute("data-lift")).length)).toBe(0);
  expect(await tiles.count()).toBeGreaterThan(2);
  await expect.poll(async () => page.evaluate(overlapping)).toEqual([]);
});
