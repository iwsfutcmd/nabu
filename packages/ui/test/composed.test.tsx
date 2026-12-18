/**
 * The cards on sentences composed by the rules (ADR 0171), as chg's lesson player renders them: a transformation
 * marks the word to change and names what the sentence is now about; a gloss card lists the composed sentence's
 * words by their glosses, in the sentence's direction. Neither has a clip: the composed sentence has none, and the
 * sentence a transformation shows is not its answer.
 */
import { createGrader, gradeExercise, sampleExercise, start, step, type CourseView, type Draft, type Exercise, type PlayerState, type TemplateId } from "@nabu/core/lesson";
import { surfaceOf, wordIndexes } from "@nabu/core/text";
import { describe, expect, it } from "vitest";
import { LessonPlayer } from "../src/player/LessonPlayer.tsx";
import { loadCourse } from "./course.ts";
import { render } from "./render.tsx";

const course = loadCourse("chg", "chg-Arab/standard");

const cardOf = (c: CourseView, template: TemplateId): Exercise => {
  const ex = sampleExercise(c, template, 7);
  if (ex === undefined) throw new Error(`${c.id} has no ${template} card`);
  return ex;
};

const stateOf = (ex: Exercise, draft?: Draft): PlayerState => {
  const [presenting] = start("lesson", [ex]);
  const [answering] = step(presenting, { tag: "ready" });
  if (draft === undefined) return answering;
  const [checking] = step(step(answering, { tag: "input", draft })[0], { tag: "submit" });
  if (checking.tag !== "checking") throw new Error(`not checking: ${checking.tag}`);
  return step(checking, { tag: "graded", outcome: gradeExercise(ex, checking.response, createGrader(course)) })[0];
};

/** The rendered text, tags taken out (each token is a span of its own). */
const textOf = (html: string): string => html.replace(/<[^>]+>/gu, " ").replace(/\s+/gu, " ");
const words = (text: string): string => text.replace(/\s+/gu, " ").replace(/ ?([().,]) ?/gu, "$1");

const play = (ex: Exercise, state: PlayerState): string =>
  render(<LessonPlayer course={course} lessonId="lesson" exercises={[ex]} grader={createGrader(course)} imageUrl={(p) => p} language="Chaghatay" initialState={state} />);

describe("a transformation", () => {
  const ex = cardOf(course, "transform");
  if (ex.template !== "transform") throw new Error(ex.template);

  it("marks the word to change and says what the sentence is now about, with no clip", () => {
    const html = play(ex, stateOf(ex));
    expect(html).toContain("Write the sentence again about the new word");
    expect(html).toContain('data-transform-about=""');
    expect(words(textOf(html))).toContain(words(surfaceOf(ex.about)));
    expect(html).toContain("data-emphasis");
    expect(html).not.toContain('data-audio-buttons=""');
  });

  it("takes the composed sentence typed", () => {
    const html = play(ex, stateOf(ex, { tag: "text", text: surfaceOf(ex.canonical) }));
    expect(html).toContain('data-verdict="CORRECT"');
  });
});

describe("a gloss card", () => {
  const ex = cardOf(course, "compose-gloss");
  if (ex.template !== "compose-gloss") throw new Error(ex.template);

  it("lists a gloss a word, in the sentence's direction, labels in small capitals", () => {
    const html = play(ex, stateOf(ex));
    expect(html).toContain("Write the sentence these glosses spell out in");
    const list = /<ol[^>]*data-compose-gloss=""[^>]*>/u.exec(html)?.[0] ?? "";
    expect(list).toContain('dir="rtl"');
    expect([...html.matchAll(/<li class="[^"]*glossedWord/gu)].length).toBe(ex.glosses.length);
    expect(html).not.toContain('data-audio-buttons=""');
  });

  it("sets an empty slot over each word's glosses until answered, which say where the sentence starts", () => {
    const html = play(ex, stateOf(ex));
    expect([...html.matchAll(/data-gloss-slot=""/gu)].length).toBe(ex.glosses.length);
    expect(html).not.toContain('data-gloss-slot="filled"');
    // The glosses keep their own direction (English, under an Arabic-script sentence).
    expect(html).toMatch(/class="[^"]*glossLine[^"]*" dir="ltr"/u);
  });

  it("shows each word in its slot once answered, in the sentence's order", () => {
    const html = play(ex, stateOf(ex, { tag: "text", text: surfaceOf(ex.canonical) }));
    const list = /<ol[^>]*data-compose-gloss=""[^>]*>[\s\S]*?<\/ol>/u.exec(html)?.[0] ?? "";
    const slots = [...list.matchAll(/data-gloss-slot="filled"[^>]*>([\s\S]*?)<span class="[^"]*glossLine/gu)].map((m) => textOf(m[1] ?? "").trim());
    const expected = wordIndexes(ex.canonical).map((i) => ex.canonical.tokens[i]?.surface);
    expect(slots.length).toBe(ex.glosses.length);
    slots.forEach((slot, k) => expect(slot).toContain(expected[k]));
  });

  it("lets each word shown be tapped for its meaning once answered, never before", () => {
    const listOf = (html: string): string => /<ol[^>]*data-compose-gloss=""[^>]*>[\s\S]*?<\/ol>/u.exec(html)?.[0] ?? "";
    const answered = listOf(play(ex, stateOf(ex, { tag: "text", text: surfaceOf(ex.canonical) })));
    expect([...answered.matchAll(/<button[^>]*data-index=/gu)].length).toBe(ex.glosses.length);
    expect(listOf(play(ex, stateOf(ex)))).not.toContain("<button");
  });
});
