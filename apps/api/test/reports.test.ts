import { describe, expect, it } from "vitest";
import { createCourses } from "../src/ai/courses.ts";
import { normalizedAnswer } from "../src/reports.ts";

describe("a reported answer's key (normalizedAnswer)", () => {
  const courses = createCourses();

  it("is one key for answers the grader sees as one: case and punctuation", () => {
    expect(normalizedAnswer(courses, "jv", "jv-Latn/pujl", "Aku mangan sega.")).toBe(normalizedAnswer(courses, "jv", "jv-Latn/pujl", "aku  mangan sega"));
  });

  it("is one key whatever spaces are typed between words a script runs together (ADR 0174)", () => {
    const together = normalizedAnswer(courses, "jv", "jv-Java/simplified", "ꦲꦏꦸꦩꦔꦤ꧀ꦱꦼꦒ꧉");
    expect(normalizedAnswer(courses, "jv", "jv-Java/simplified", "ꦲꦏꦸ ꦩꦔꦤ꧀ ꦱꦼꦒ")).toBe(together);
    expect(normalizedAnswer(courses, "jv", "jv-Java/simplified", "ꦲꦏꦸ\u200Bꦩꦔꦤ꧀\u200Bꦱꦼꦒ꧉")).toBe(together);
  });
});
