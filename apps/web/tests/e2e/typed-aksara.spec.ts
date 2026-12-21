/**
 * Typed aksara Jawa is graded word by word (ADR 0174): the script runs its words together, so what
 * the learner types, run together or spaced, is cut into the words of the accepted answer it is
 * closest to. A code point left out of a long word is a slip of that word: the answer is accepted,
 * its words shown again as they were typed (run together, no space put between them) with that word
 * alone marked.
 */
import { createGrader, gradeExercise, lessonNodes, type Exercise, type TranslateType } from "@nabu/core/lesson";
import { surfaceOf } from "@nabu/core/text";
import type { LearnerEvent } from "@nabu/schema";
import { expect, test } from "@playwright/test";
import { answer, expectRightAndContinue, freshIds, historyBefore, loadCourse, planned, seedLog, seriousAxeViolations, sessionUrl, waitFor } from "./solver.ts";

const NOW = new Date("2026-05-12T09:00:00Z");
const SEED = 11;
const ZWNJ = "\u200c";

interface Found {
  readonly node: string;
  readonly history: readonly LearnerEvent[];
  readonly exercises: readonly Exercise[];
  readonly card: TranslateType;
  readonly typed: string;
  /** The word as typed, its last code point left out. */
  readonly slipped: string;
  /** The answer's words as feedback shows them again: run together, as the script writes them, punctuation aside. */
  readonly shown: string;
}

test("typed aksara Jawa, its words run together and one slipped: accepted, and that word alone marked", { tag: "@keyboard-only" }, async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const course = loadCourse("jv", "jv-Java/simplified");
  const grader = createGrader(course);

  // The first lesson whose session asks for a sentence typed in aksara, of at least three words and no
  // ZWNJ (its words compared as typed): the sentence with its longest word's last code point left out.
  const found = ((): Found | undefined => {
    for (const { node } of lessonNodes(course)) {
      const history = freshIds(historyBefore(course, node.id, NOW));
      const exercises = planned(course, history, { mode: "lesson", node: node.id }, NOW, SEED);
      for (const ex of exercises) {
        if (ex.template !== "translate-type.l1-l2" || ex.orthography !== "jv-Java/simplified") continue;
        const right = surfaceOf(ex.canonical).normalize("NFC");
        const words = ex.canonical.tokens.filter((t) => t.kind === "lexical").map((t) => t.surface.normalize("NFC"));
        if (words.length < 3 || right.includes(ZWNJ)) continue;
        const longest = [...words].sort((a, b) => Array.from(b).length - Array.from(a).length)[0] ?? "";
        if (Array.from(longest).length < 6 || words.filter((w) => w === longest).length > 1) continue;
        const slipped = Array.from(longest).slice(0, -1).join("");
        const typed = right.replace(longest, slipped);
        const o = gradeExercise(ex, { tag: "text", text: typed }, grader);
        if (o.verdict !== "CORRECT_WITH_TYPO" || o.labels?.join() !== "slip") continue;
        const shown = words.map((w) => (w === longest ? slipped : w)).join("");
        return { node: node.id, history, exercises, card: ex, typed, slipped, shown };
      }
    }
    return undefined;
  })();
  if (found === undefined) throw new Error("jv's lessons type an aksara sentence with a long word");
  const { card, typed, slipped, shown } = found;

  await page.clock.setFixedTime(NOW);
  if (found.history.length > 0) await seedLog(page, found.history);
  await page.goto(sessionUrl(course, { mode: "lesson", node: found.node }, SEED));
  // Every card before it answered right, as the solver does.
  for (const ex of found.exercises) {
    await waitFor(page, ex);
    if (ex.id === card.id) break;
    await answer(page, ex, "keyboard");
    await expectRightAndContinue(page, "keyboard", ex);
  }

  await page.keyboard.type(typed);
  await page.keyboard.press("Enter");
  const feedback = page.locator("[data-feedback]");
  await expect(feedback).toHaveAttribute("data-verdict", "CORRECT_WITH_TYPO");
  // The answer's words as they were typed, run together with no space put between them, the slipped word alone
  // marked.
  const yours = feedback.locator("[data-answer-diff] p").first();
  await expect(yours).toHaveText(shown);
  const marked = yours.locator("[data-highlight]");
  await expect(marked).toHaveCount(1);
  await expect(marked).toHaveText(slipped);
  await expect(yours).toHaveAttribute("lang", /^jv/u);
  // Nothing calls it another word.
  await expect(feedback.locator("[data-label=lexical], [data-label=scope]")).toHaveCount(0);
  expect(await seriousAxeViolations(page)).toEqual([]);
  expect(errors).toEqual([]);
});
