/**
 * ADR 0198 over real courses: every word their sentences write, typed with each of its rules left out,
 * graded with the lexicon's `skipped` and without it. A script written with spaces, one read without
 * its points, and one that writes no spaces.
 */
import { describe, expect, it } from "vitest";
import { allSentences, createGrader, spellingsIn, type CourseView } from "../src/lesson/index.ts";
import { surfaceOf } from "../src/text/index.ts";
import { loadCourse } from "./learner-fixtures.ts";

const without = (course: CourseView): CourseView => {
  const { skipped: _, ...lexicon } = course.lexicon;
  // The spellings are kept by the units: a copy of its own.
  return { ...course, lexicon, units: [...course.units] };
};

describe.each(["es", "hbo", "jv"])("%s: a word with a rule left out", (id) => {
  const course = loadCourse(id);
  const before = createGrader(without(course));
  const after = createGrader(course);

  it.each(Object.entries(course.lexicon.skipped ?? {}))("is never a typo, and what is accepted for itself still is: %s", (orthography, words) => {
    const sentences = new Map<string, string>();
    for (const s of allSentences(course)) {
      const text = s.forms[orthography]?.text;
      if (text === undefined) continue;
      for (const t of text.tokens) if (words[t.surface] !== undefined && !sentences.has(t.surface)) sentences.set(t.surface, surfaceOf(text));
    }
    expect(spellingsIn(course, orthography).skipped.size).toBeGreaterThan(0);
    let refused = 0;
    for (const [word, sentence] of sentences) {
      for (const [form, rule] of Object.entries(words[word] ?? {})) {
        const answer = sentence.replace(word, () => form);
        const was = before.grade(orthography, sentence, answer);
        const is = after.grade(orthography, sentence, answer);
        const said = `${word} as ${form} (${rule})`;
        expect(is.verdict, said).not.toBe("CORRECT_WITH_TYPO");
        if (was.verdict === "CORRECT_WITH_TYPO") {
          refused++;
          expect(is.labels, said).toEqual(["rule"]);
        } else if (was.verdict.startsWith("CORRECT")) expect(is.verdict, said).toBe(was.verdict);
        if (is.labels?.includes("rule") === true) expect(is.alignment?.flatMap((op) => ("rule" in op ? [op.rule] : [])), said).toHaveLength(1);
      }
    }
    expect(refused).toBeGreaterThan(20);
  });
});
