/**
 * A reading card's sentence (ADR 0098, 0131): it shows the readings of its other words as the learner's readings
 * choice does, and the word asked about only once the card is answered, since before then it is the answer.
 */
import { createGrader, gradeExercise, sampleExercise, start, step, type Exercise, type PlayerState } from "@nabu/core/lesson";
import { surfaceOf } from "@nabu/core/text";
import type { TaggedText } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { LessonPlayer } from "../src/player/LessonPlayer.tsx";
import { loadCourse } from "./course.ts";
import { render } from "./render.tsx";

const chg = loadCourse("chg");
const grader = createGrader(chg);
/** Each reading's text, boxed (an ink-lifted script's: <T>'s `.reading`) or not. */
const rts = (html: string): readonly string[] => [...html.matchAll(/<rt[^>]*>(?:<span[^>]*>)?([^<]*)(?:<\/span>)?<\/rt>/gu)].map((m) => m[1] as string);
const sentenceOf = (html: string): string => html.slice(html.indexOf("data-pronounce-word"), html.indexOf("data-pronounce-meaning"));
const play = (ex: Exercise, state: PlayerState): string =>
  sentenceOf(render(<LessonPlayer course={chg} lessonId="lesson" exercises={[ex]} grader={grader} imageUrl={(p) => p} language="Chaghatay" initialState={state} />));

describe("a reading card's sentence", () => {
  // char-read asks a word's reading among others in its sentence; transcribe (typed) shows the sentence alike.
  const card = sampleExercise(chg, "char-read", 1, (ex) => ex.template === "char-read" && ex.word !== undefined && ex.prompt.tokens.filter((t) => t.ruby !== undefined).length > 1);

  it("keeps the other words' readings and hides the asked word's until the card is answered", () => {
    if (card?.template !== "char-read" || card.word === undefined) throw new Error("chg has a char-read card in a sentence of several words");
    const answer = surfaceOf(card.options[card.answer] as TaggedText);
    const [presenting] = start("lesson", [card]);
    const [answering] = step(presenting, { tag: "ready" });
    const before = rts(play(card, answering));
    expect(before.length).toBeGreaterThan(0);
    expect(before).not.toContain(answer);
    const [chosen] = step(answering, { tag: "input", draft: { tag: "choice", index: card.answer } });
    const [submitted] = step(chosen, { tag: "submit" });
    const [graded] = step(submitted, { tag: "graded", outcome: gradeExercise(card, { tag: "choice", index: card.answer }, grader) });
    expect(rts(play(card, graded))).toContain(answer);
  });
});
