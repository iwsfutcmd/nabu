/**
 * Where a realised form's stress falls, from its end (#341): the stress rule's mark, else the last syllable; an
 * unstressed suffix's mark keeps the stress before it. Read with the notation's nuclei (hbo: the points, shureq).
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { LanguageDeclaration, Lexicon } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { compileLanguage, stressFromEnd } from "../src/lexicon/index.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const read = (path: string): unknown => parse(readFileSync(resolve(ROOT, path), "utf8")) as unknown;

describe("stressFromEnd", () => {
  const made = compileLanguage(read("packages/katantra/languages/hbo/language.yaml") as LanguageDeclaration, read("packages/katantra/languages/hbo/lexemes.yaml") as Lexicon);
  if (!made.ok) throw new Error(made.error.join("; "));
  const hbo = made.value;
  const OLE = "\u05AB";
  const MAHAPAKH = "\u05A4";

  it("reads the stress mark", () => {
    expect(stressFromEnd(hbo, `\u05DE\u05B6${OLE}\u05DC\u05B6\u05DA`)).toBe(1); // מֶ֫לֶךְ
    expect(stressFromEnd(hbo, `\u05DE\u05B7\u05DC\u05B0\u05DA\u05BC+\u05D5\u05B9${OLE}`)).toBe(0); // מַלְכּוֹ
  });
  it("takes the last syllable where nothing is marked", () => {
    expect(stressFromEnd(hbo, "\u05D3\u05B8\u05BC\u05D1\u05B8\u05E8")).toBe(0); // דָּבָר
  });
  it("stresses before an unstressed suffix", () => {
    expect(stressFromEnd(hbo, `\u05E9\u05C1\u05B8\u05DE\u05B7\u05E8\u05B0+\u05EA${MAHAPAKH}\u05BC\u05B8`)).toBe(1); // שָׁמַ֫רְתָּ
  });
  it("is undefined with no nucleus", () => {
    expect(stressFromEnd(hbo, "\u05DC\u05B0")).toBeUndefined();
  });
});
