/**
 * Readings on new words only (ADR 0131): Cantonese shows Jyutping over the words whose reading the
 * learner has yet to read right on a reading card, and leaves it off the others; "All words" in the
 * display menu brings every reading back, and the choice holds for the course's next session. Toki Pona's
 * sitelen Lasina over its logographs starts off, and may show over new words only too.
 */
import { allLexemes, asksOf, cardGallery, lessonNodes, skillOf } from "@nabu/core/lesson";
import { surfaceOf } from "@nabu/core/text";
import type { AnswerSubmitted, LearnerEvent } from "@nabu/schema";
import { expect, test } from "@playwright/test";
import { freshIds, historyBefore, loadCourse, seedLog, sessionUrl } from "./solver.ts";

const SEED = 7;
const NOW = new Date("2026-05-12T09:00:00Z");
const DAY = 86_400_000;

/** One first try, right for every part given, on a card of `template`. */
const answered = (model: AnswerSubmitted, template: AnswerSubmitted["exercise"]["template"], parts: readonly string[], at: Date): LearnerEvent => {
  const refs = parts;
  return {
    ...model,
    session: "00000000-0000-7000-a000-00000000d0d1",
    clientTime: at.toISOString(),
    localDate: at.toISOString().slice(0, 10),
    exercise: { id: `${template}:all`, template, item: "all", parts: refs },
    attempt: 1,
    outcome: { kind: "CORRECT", notes: [], labels: [], parts: refs.map((part) => ({ part, skill: skillOf(template, part), status: asksOf(template, part) ? ("right" as const) : ("given" as const) })) },
  };
};

test("Jyutping fades from the words whose reading the learner has read right, and All words brings it back", { tag: "@keyboard-only" }, async ({ page }) => {
  const course = loadCourse("yue", "yue-Hant-HK/standard");
  const [first, second] = lessonNodes(course).map((n) => n.node.id);
  if (first === undefined || second === undefined) throw new Error("yue has two lessons");
  const model = historyBefore(course, second, new Date(NOW.getTime() - 3 * DAY)).find((e): e is AnswerSubmitted => e.type === "answer_submitted");
  if (model === undefined) throw new Error("yue's first lesson has answers");
  // Every word met two days ago, and its reading read right on a reading card the day after.
  const words = allLexemes(course).map((lexeme) => String(lexeme.id));
  const history = freshIds([answered(model, "choose-translation", words, new Date(NOW.getTime() - 2 * DAY)), answered(model, "char-read", words, new Date(NOW.getTime() - DAY))]);

  await page.clock.setFixedTime(NOW);
  await seedLog(page, history);
  await page.goto(sessionUrl(course, { mode: "lesson", node: first }, SEED));
  const player = page.locator("[data-lesson-player]");
  await expect(player).toHaveAttribute("data-state", "answering");
  // The Cantonese is on the card, its readings left off: every word's reading has been shown.
  await expect(player.locator("[data-orthography='yue-Hant-HK/standard'] [data-kind=lexical]").first()).toBeVisible();
  await expect(player.locator("rt")).toHaveCount(0);

  await player.locator("[data-action=display]").click();
  const readings = page.locator("[data-display-menu] [data-toggle=readings]");
  await expect(readings).toHaveAttribute("data-readings-shown", "new");
  await readings.locator("[data-reading=all]").click();
  await expect(player.locator("rt")).not.toHaveCount(0);

  // The course's next session keeps the choice.
  await page.goto(sessionUrl(course, { mode: "lesson", node: second }, SEED));
  await expect(page.locator("[data-lesson-player]")).toHaveAttribute("data-state", "answering");
  await expect(page.locator("[data-lesson-player] rt")).not.toHaveCount(0);
});

test("sitelen Lasina starts off over sitelen pona, and may show over new words only", { tag: "@keyboard-only" }, async ({ page }) => {
  const course = loadCourse("tok", "tok-Qaap/sitelen-pona");
  const [first, second] = lessonNodes(course).map((n) => n.node.id);
  if (first === undefined || second === undefined) throw new Error("tok has two lessons");
  const model = historyBefore(course, second, new Date(NOW.getTime() - 3 * DAY)).find((e): e is AnswerSubmitted => e.type === "answer_submitted");
  if (model === undefined) throw new Error("tok's first lesson has answers");
  // Every word met two days ago, and its reading read right on a reading card the day after.
  const words = allLexemes(course).map((lexeme) => String(lexeme.id));
  const history = freshIds([answered(model, "choose-translation", words, new Date(NOW.getTime() - 2 * DAY)), answered(model, "char-read", words, new Date(NOW.getTime() - DAY))]);

  await page.clock.setFixedTime(NOW);
  await seedLog(page, history);
  await page.goto(sessionUrl(course, { mode: "lesson", node: first }, SEED));
  const player = page.locator("[data-lesson-player]");
  await expect(player).toHaveAttribute("data-state", "answering");
  await expect(player.locator("[data-orthography='tok-Qaap/sitelen-pona'] [data-kind=lexical]").first()).toBeVisible();
  // Off until the learner asks.
  await expect(player.locator("rt")).toHaveCount(0);

  // A choice of which words, as Cantonese's: new words only leaves off every reading read before.
  await player.locator("[data-action=display]").click();
  const readings = page.locator("[data-display-menu] [data-toggle=readings]");
  await readings.locator("[data-reading=new]").click();
  await expect(readings).toHaveAttribute("data-readings-shown", "new");
  await expect(player.locator("rt")).toHaveCount(0);
  await readings.locator("[data-reading=all]").click();
  await expect(player.locator("rt")).not.toHaveCount(0);
  await expect(player.locator("rt").first()).toHaveAttribute("lang", /^tok-Latn/u);
});

test("Marathi On demand mode adds a rapid header toggle that resets on the next card", { tag: "@keyboard-only" }, async ({ page }) => {
  const course = loadCourse("mr", "mr-Deva/standard");
  const [first, second] = lessonNodes(course).map((n) => n.node.id);
  if (first === undefined || second === undefined) throw new Error("mr has two lessons");

  await page.clock.setFixedTime(NOW);
  await page.goto(sessionUrl(course, { mode: "lesson", node: first }, SEED));
  const player = page.locator("[data-lesson-player]");
  await expect(player).toHaveAttribute("data-state", "answering");
  // Marathi starts with transcription off and no quick toggle button in the header.
  await expect(player.locator("rt")).toHaveCount(0);
  await expect(player.locator("[data-action=readings-peek]")).toHaveCount(0);

  // Enable On demand in the display popover: the quick toggle appears in the header, readings stay hidden.
  await player.locator("[data-action=display]").click();
  const readings = page.locator("[data-display-menu] [data-toggle=readings]");
  await readings.locator("[data-reading=peek]").click();
  await expect(readings).toHaveAttribute("data-readings-shown", "peek");
  await page.keyboard.press("Escape");

  const peek = player.locator("[data-action=readings-peek]");
  await expect(peek).toBeVisible();
  await expect(peek).toHaveAttribute("data-readings-peek", "off");
  await expect(player.locator("rt")).toHaveCount(0);

  // One tap reveals transcription on the current card, and leaves the focus where it was, so that Enter
  // still checks; a second tap (or Shift+Enter) hides it again.
  await peek.click();
  await expect(peek).toHaveAttribute("data-readings-peek", "on");
  await expect(peek).not.toBeFocused();
  await expect(player.locator("rt")).not.toHaveCount(0);
  await expect(player.locator("rt").first()).toHaveAttribute("lang", /^mr-Latn/u);

  await page.keyboard.press("Shift+Enter");
  await expect(player).toHaveAttribute("data-state", "answering");
  await expect(peek).toHaveAttribute("data-readings-peek", "off");
  await expect(player.locator("rt")).toHaveCount(0);

  // Reveal again, then advance to the next card: transcription hides automatically.
  await page.keyboard.press("Shift+Enter");
  await expect(peek).toHaveAttribute("data-readings-peek", "on");
  await player.locator("[data-action=skip]").click();
  await player.locator("[data-action=continue]").click();
  await expect(player).toHaveAttribute("data-state", "answering");
  await expect(peek).toHaveAttribute("data-readings-peek", "off");
  await expect(player.locator("rt")).toHaveCount(0);

  // The next session remembers On demand mode, starting hidden with the quick toggle ready.
  await page.goto(sessionUrl(course, { mode: "lesson", node: second }, SEED));
  await expect(page.locator("[data-lesson-player]")).toHaveAttribute("data-state", "answering");
  await expect(page.locator("[data-lesson-player] [data-action=readings-peek]")).toHaveAttribute("data-readings-peek", "off");
  await expect(page.locator("[data-lesson-player] rt")).toHaveCount(0);
});

test("On demand readings come and go while an answer is typed: the field keeps the focus and what it holds", { tag: "@keyboard-only" }, async ({ page }) => {
  const course = loadCourse("mr", "mr-Deva/standard");
  const ex = cardGallery(course, SEED).find((c) => c.template === "translate-type.l1-l2")?.exercise;
  if (ex?.template !== "translate-type.l1-l2") throw new Error("mr's gallery has a translate-type card");
  const typed = surfaceOf(ex.canonical);

  await page.goto("/?sound=off&debug=1#/mr/mr-Deva.standard");
  await page.locator("[data-cards-link]").click();
  await page.locator('[data-card="translate-type.l1-l2"] [data-action=try-card]').click();
  const player = page.locator("[data-lesson-player]");
  await player.locator("[data-action=display]").click();
  await page.locator("[data-display-menu] [data-toggle=readings] [data-reading=peek]").click();
  await page.keyboard.press("Escape");

  const field = player.locator("[data-answer-input]");
  const peek = player.locator("[data-action=readings-peek]");
  await expect(peek).toHaveAttribute("aria-keyshortcuts", "Shift+Enter");
  await field.fill(typed);
  await expect(field).toBeFocused();
  for (const [toggle, shown] of [
    [() => page.keyboard.press("Shift+Enter"), "on"],
    [() => peek.click(), "off"],
  ] as const) {
    await toggle();
    await expect(peek).toHaveAttribute("data-readings-peek", shown);
    await expect(field).toBeFocused();
    await expect(field).toHaveValue(typed);
    await expect(player).toHaveAttribute("data-state", "answering");
  }

  // Enter alone still checks.
  await page.keyboard.press("Enter");
  await expect(player.locator("[data-feedback]")).toHaveAttribute("data-verdict", "CORRECT");
});
