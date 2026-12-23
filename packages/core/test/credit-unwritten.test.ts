/**
 * A typed lesson answer accepted on a line that leaves something out credits what that line writes, and nothing it
 * leaves out (#592): an ending the language may leave unmarked, a pronoun it may drop. A line that only spells a word
 * otherwise credits it whole.
 */
import { describe, expect, it } from "vitest";
import { learnerEventOf } from "../src/learner/events.ts";
import { allSentences, createGrader, gradeExercise, isCorrect, onTrack, seededRng, type CourseView, type TranslateType } from "../src/lesson/index.ts";
import { makeTranslateType } from "../src/lesson/templates.ts";
import { loadCourse } from "./learner-fixtures.ts";

const cardOf = (course: CourseView, id: string): TranslateType => {
  const s = allSentences(course).find((x) => x.id === id);
  const ex = s === undefined ? undefined : makeTranslateType({ course, rng: seededRng(1), introduced: [] }, s);
  if (ex === undefined) throw new Error(`${id} has no translate-type card`);
  return ex;
};

/** The status of each part the card asks to produce, as the player logs an accepted answer. */
const produced = (course: CourseView, ex: TranslateType, text: string): ReadonlyMap<string, string> => {
  const graded = gradeExercise(ex, { tag: "text", text }, createGrader(course));
  expect(isCorrect(graded.verdict), text).toBe(true);
  const meta = { id: "00000000-0000-7000-8000-000000000001", device: "d", bundle: "0".repeat(64), session: "00000000-0000-7000-8000-000000000002", clientTime: "2026-03-01T10:00:00Z", localDate: "2026-03-01", tz: "UTC" };
  const e = learnerEventOf({ type: "answer_submitted", ex, response: { tag: "text", text }, graded } as never, course, meta, { mode: "lesson", seed: 1, planner: "test" });
  if (e?.type !== "answer_submitted") throw new Error("no answer event");
  return new Map(e.outcome.parts.filter((p) => p.skill === "produce").map((p) => [p.part, p.status]));
};

describe("an accepted line that leaves an ending unmarked (mr -स beside तू, #458)", () => {
  // s.cf09.66 तू आंबा खाल्लास "You ate the mango": तू आंबा खाल्ला is right too.
  const mr = onTrack(loadCourse("mr"), "closed-first");
  const ex = cardOf(mr, "s.cf09.66");

  it("credits the ending where it is typed", () => {
    expect(produced(mr, ex, "तू आंबा खाल्लास").get("lexeme:2sg.subj")).toBe("right");
  });

  it("credits the rest of the word, and not the ending, where it is not", () => {
    const parts = produced(mr, ex, "तू आंबा खाल्ला");
    expect(parts.get("lexeme:2sg.subj")).toBe("given");
    for (const part of ["lexeme:tu", "lexeme:amba", "lexeme:kha", "lexeme:pst", "lexeme:m"]) expect(parts.get(part), part).toBe("right");
  });

  it("credits nothing of the pronoun the line leaves out", () => {
    const parts = produced(mr, ex, "आंबा खाल्लास");
    expect(parts.get("lexeme:tu")).toBe("given");
    expect(parts.get("lexeme:2sg.subj")).toBe("right");
  });
});

describe("an accepted line that says a word another way", () => {
  const fa = loadCourse("fa");

  it("credits the word's base, and not the suffix the line has a pronoun for (fa مادر من for مادرم)", () => {
    const parts = produced(fa, cardOf(fa, "s.family.5"), "مادر من خوب است");
    expect(parts.get("lexeme:poss-1sg")).toBe("given");
    expect(parts.get("lexeme:khub")).toBe("right");
    expect(produced(fa, cardOf(fa, "s.family.5"), "مادرم خوب است").get("lexeme:poss-1sg")).toBe("right");
  });
});
