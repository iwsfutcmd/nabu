/**
 * What a word is made of (ADR 0163): the bundle's `madeOf`, each part shown as a word's part is (a base
 * as the course writes it, with what it means; a pattern by its gloss), in the order the word writes them.
 */
import { describe, expect, it } from "vitest";
import { madeOf } from "../src/lesson/index.ts";
import { loadCourse } from "./learner-fixtures.ts";

const surface = (part: { readonly text?: { readonly tokens: readonly { readonly surface: string }[] } | undefined }): string | undefined =>
  part.text?.tokens.map((t) => t.surface).join("");

describe("what a word is made of (ADR 0163)", () => {
  const fa = loadCourse("fa");

  it("a compound: its bases as the course writes them, in order", () => {
    const parts = madeOf(fa, "lexeme:daneshju") ?? [];
    expect(parts.map((p) => p.id)).toEqual(["lexeme:danesh", "lexeme:jostan"]);
    expect(parts.map(surface)).toEqual(["دانش", "جستن"]);
  });

  it("a derivative: its base, then its pattern by its gloss (no spelling of its own)", () => {
    const parts = madeOf(fa, "lexeme:daneshgah") ?? [];
    expect(parts.map((p) => p.id)).toEqual(["lexeme:danesh", "lexeme:gah"]);
    expect(parts[1]?.text).toBeUndefined();
    expect(parts[1]?.gloss.tokens.map((t) => t.surface).join("")).toMatch(/^-gāh: place of/u);
  });

  it("a prefix stands before its base", () => {
    expect(madeOf(fa, "lexeme:dirooz")?.map((p) => p.id)).toEqual(["lexeme:di", "lexeme:ruz"]);
  });

  it("a word the lexicon lists no parts for has none", () => {
    expect(madeOf(fa, "lexeme:ketab")).toBeUndefined();
  });
});
