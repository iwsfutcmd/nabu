/**
 * Word-bank drag-and-drop and keyboard reordering e2e tests:
 * reordering placed tiles, inserting a bank tile into the middle of the answer row,
 * dragging a placed tile back to the bank, Escape cancellation, Shift+Arrow reordering,
 * and RTL / vertical-rl layouts.
 */
import type { Exercise } from "@nabu/core/lesson";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { answer, expectRightAndContinue, historyBefore, loadCourse, planned, seedLog, sessionUrl, waitFor } from "./solver.ts";

const SEED = 7;
const NOW = new Date("2026-03-10T09:00:00Z");

type WordBankExercise = Extract<Exercise, { template: "translate-tap.l1-l2" | "translate-tap.l2-l1" | "listen-tap" }>;

const isMultiTileBank = (ex: Exercise): ex is WordBankExercise =>
  (ex.template === "translate-tap.l1-l2" || ex.template === "translate-tap.l2-l1" || ex.template === "listen-tap") &&
  ex.solution.length >= 3;

const centerOf = async (locator: Locator): Promise<{ x: number; y: number }> => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error("expected visible bounding box");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const dragToPoint = async (page: Page, from: Locator, to: { x: number; y: number }): Promise<void> => {
  const start = await centerOf(from);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 10 });
  await page.mouse.up();
};

const placedOrder = (page: Page): Promise<number[]> =>
  page.locator("[data-answer-row] [data-placed-tile]").evaluateAll((els) =>
    els.map((el) => Number(el.getAttribute("data-placed-tile"))),
  );

const advanceToWordBank = async (
  page: Page,
  courseId: string,
  orthography: string,
  node: string,
): Promise<WordBankExercise> => {
  const course = loadCourse(courseId, orthography);
  const history = historyBefore(course, node, NOW);
  if (history.length > 0) await seedLog(page, history);
  const exercises = planned(course, history, { mode: "lesson", node }, NOW, SEED);
  const idx = exercises.findIndex(isMultiTileBank);
  if (idx < 0) throw new Error(`no multi-tile word bank in ${node}`);
  await page.goto(sessionUrl(course, { mode: "lesson", node }, SEED));
  for (const ex of exercises.slice(0, idx)) {
    await waitFor(page, ex);
    await answer(page, ex, "keyboard");
    await expectRightAndContinue(page, "keyboard", ex);
  }
  const target = exercises[idx] as WordBankExercise;
  await waitFor(page, target);
  return target;
};

test("reorders placed word tiles, inserts from bank, returns to bank, and supports Escape and Shift+Arrow", { tag: "@keyboard-only" }, async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  const ex = await advanceToWordBank(page, "yue", "yue-Hant-HK/standard", "yue.yum-cha");
  const sol = ex.solution;
  expect(sol.length).toBeGreaterThanOrEqual(3);

  // Place tiles out of order: [sol[1], sol[2], sol[0]].
  await page.locator(`[data-tile="${sol[1]}"]`).click();
  await page.locator(`[data-tile="${sol[2]}"]`).click();
  await page.locator(`[data-tile="${sol[0]}"]`).click();
  expect(await placedOrder(page)).toEqual([sol[1], sol[2], sol[0]]);

  // Drag sol[0] (currently last) before sol[1] (currently first).
  const firstBox = await page.locator(`[data-placed-tile="${sol[1]}"]`).boundingBox();
  if (firstBox === null) throw new Error("missing first tile");
  await dragToPoint(page, page.locator(`[data-placed-tile="${sol[0]}"]`), {
    x: firstBox.x + 4,
    y: firstBox.y + firstBox.height / 2,
  });
  expect(await placedOrder(page)).toEqual([sol[0], sol[1], sol[2]]);

  // Drag sol[1] down into the word bank to remove it.
  const bankPoint = await centerOf(page.locator("[data-word-bank]"));
  await dragToPoint(page, page.locator(`[data-placed-tile="${sol[1]}"]`), bankPoint);
  expect(await placedOrder(page)).toEqual([sol[0], sol[2]]);

  // Drag sol[1] directly from the bank between sol[0] and sol[2].
  const secondBox = await page.locator(`[data-placed-tile="${sol[2]}"]`).boundingBox();
  if (secondBox === null) throw new Error("missing second tile");
  await dragToPoint(page, page.locator(`[data-tile="${sol[1]}"]`), {
    x: secondBox.x + 4,
    y: secondBox.y + secondBox.height / 2,
  });
  expect(await placedOrder(page)).toEqual([sol[0], sol[1], sol[2]]);

  // Pressing Escape mid-drag cancels without changing the order.
  const start = await centerOf(page.locator(`[data-placed-tile="${sol[2]}"]`));
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(firstBox.x + 4, firstBox.y + firstBox.height / 2, { steps: 6 });
  await expect(page.locator("[data-drag-ghost]")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(page.locator("[data-drag-ghost]")).toHaveCount(0);
  expect(await placedOrder(page)).toEqual([sol[0], sol[1], sol[2]]);

  // Keyboard Shift+ArrowLeft / Shift+ArrowRight reorders a focused placed tile.
  await page.locator(`[data-placed-tile="${sol[2]}"]`).focus();
  await page.keyboard.press("Shift+ArrowLeft");
  expect(await placedOrder(page)).toEqual([sol[0], sol[2], sol[1]]);
  await page.keyboard.press("Shift+ArrowRight");
  expect(await placedOrder(page)).toEqual([sol[0], sol[1], sol[2]]);

  // Place any remaining solution tiles and verify the reordered answer grades as correct.
  for (const tile of sol.slice(3)) await page.locator(`[data-tile="${tile}"]`).click();
  await page.locator("[data-action=check]").click();
  await expect(page.locator("[data-feedback]")).toHaveAttribute("data-verdict", /^CORRECT/u);
});

// RTL and vertical-rl run as separate tests: each needs a fresh page, as the app plans a lesson over
// the whole log, and a lesson answered in one course first would make it plan another than `planned`.
test("reorders placed word tiles in an RTL word bank", { tag: "@keyboard-only" }, async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  // RTL (Persian)
  const faEx = await advanceToWordBank(page, "fa", "fa-Arab/standard", "fa.book");
  const faSol = faEx.solution;
  await page.locator(`[data-tile="${faSol[1]}"]`).click();
  await page.locator(`[data-tile="${faSol[0]}"]`).click();
  expect(await placedOrder(page)).toEqual([faSol[1], faSol[0]]);

  // In RTL, the first tile is on the right: dragging faSol[0] to the right edge of faSol[1] places it first.
  const rtlFirst = await page.locator(`[data-placed-tile="${faSol[1]}"]`).boundingBox();
  if (rtlFirst === null) throw new Error("missing rtl first tile");
  await dragToPoint(page, page.locator(`[data-placed-tile="${faSol[0]}"]`), {
    x: rtlFirst.x + rtlFirst.width - 4,
    y: rtlFirst.y + rtlFirst.height / 2,
  });
  expect(await placedOrder(page)).toEqual([faSol[0], faSol[1]]);
});

test("reorders placed word tiles in a vertical-rl word bank", { tag: "@keyboard-only" }, async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  // Vertical-RL (Cantonese)
  const yueEx = await advanceToWordBank(page, "yue", "yue-Hant-HK/standard", "yue.yum-cha");
  const player = page.locator("[data-lesson-player]");
  await player.locator("[data-action=display]").click();
  await page.locator("[data-display-menu] [data-toggle=vertical]").click();
  await page.keyboard.press("Escape");
  await expect(player.locator("[data-target-region]")).toHaveAttribute("data-writing-mode", "vertical-rl");

  const yueSol = yueEx.solution;
  await page.locator(`[data-tile="${yueSol[1]}"]`).click();
  await page.locator(`[data-tile="${yueSol[0]}"]`).click();
  expect(await placedOrder(page)).toEqual([yueSol[1], yueSol[0]]);

  // In vertical-rl, tiles flow top-to-bottom: dragging yueSol[0] above yueSol[1]'s midpoint places it first.
  const vFirst = await page.locator(`[data-placed-tile="${yueSol[1]}"]`).boundingBox();
  if (vFirst === null) throw new Error("missing vertical first tile");
  await dragToPoint(page, page.locator(`[data-placed-tile="${yueSol[0]}"]`), {
    x: vFirst.x + vFirst.width / 2,
    y: vFirst.y + 4,
  });
  expect(await placedOrder(page)).toEqual([yueSol[0], yueSol[1]]);
});
