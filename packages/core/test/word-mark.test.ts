/**
 * Words that run together (ADR 0174): aksara Jawa writes no space between words, and a word's last letter
 * without its vowel (pangkon) is shaped with the next word's first letter (its pasangan). The course's
 * source marks each boundary between words with U+200B (a profile's `segmentation.wordMark`), and the
 * compiler drops the marks. These pin what the marks still decide: a token boundary between two words
 * may fall inside a cluster the shaped text makes, and tap-for-gloss keeps to the words.
 */
import type { OrthographyProfile, TaggedText } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { compileGlossary, glossTokens } from "../src/match/glossary.ts";
import { compileProfile } from "../src/profile/compile.ts";
import { checkTaggedText } from "../src/text/index.ts";

const MARK = "​";

// Sinten nami: the n of sinten, with no vowel, and the na of nami are one cluster.
const sinten: TaggedText = {
  lang: "jv-Java",
  orthography: "jv-Java/simplified",
  tokens: [
    { surface: "ꦱꦶꦤ꧀ꦠꦼꦤ꧀", kind: "lexical" },
    { surface: "ꦤꦩꦶ", kind: "lexical" },
    { surface: "꧈", kind: "punct" },
  ],
} as unknown as TaggedText;

describe("a token boundary between words that run together", () => {
  it("falls inside a cluster of the shaped text, which only the word mark allows", () => {
    expect(checkTaggedText(sinten).map((i) => i.code)).toEqual(["splits-grapheme"]);
    expect(checkTaggedText(sinten, { wordMark: MARK })).toEqual([]);
  });

  it("is checked as it is beside punctuation, where the source writes no mark", () => {
    const split: TaggedText = { ...sinten, tokens: [{ surface: "ꦱꦶꦤ", kind: "lexical" }, { surface: "꧀", kind: "punct" }] } as unknown as TaggedText;
    expect(checkTaggedText(split, { wordMark: MARK }).map((i) => i.code)).toEqual(["splits-grapheme"]);
  });
});

describe("tap-for-gloss over words that run together", () => {
  // Spaces carry no meaning in Simplified: the units are grapheme clusters, as the course's profile has them.
  const base = { id: "jv-Java/simplified", lang: "jv-Java", segmentation: { content: "hand-pinned", runtime: "grapheme" }, normalize: ["nfc", { whitespace: "remove" }] } as unknown as OrthographyProfile;
  const made = (wordMark: boolean) => {
    const profile = compileProfile(wordMark ? { ...base, segmentation: { ...base.segmentation, wordMark: MARK } } : base, { numberingSystems: {}, tables: {}, keyboards: {} });
    if (!profile.ok) throw new Error("profile");
    return profile.value;
  };
  // adhiku lagi (my younger brother is …): the last letters of adhiku and the first of lagi spell kula (I).
  const entries = [
    { id: "lexeme:adhi", text: "ꦲꦝꦶ" },
    { id: "lexeme:kula", text: "ꦏꦸꦭ" },
    { id: "lexeme:lagi", text: "ꦭꦒꦶ" },
  ];
  const tokens = [
    { surface: "ꦲꦝꦶꦏꦸ", kind: "lexical" as const },
    { surface: "ꦭꦒꦶ", kind: "lexical" as const },
  ];
  const ids = (wordMark: boolean) => {
    const profile = made(wordMark);
    return glossTokens(compileGlossary(profile, entries), profile, tokens).map((m) => m.id);
  };

  it("keeps to the words the source marks", () => {
    expect(ids(true)).toEqual(["lexeme:adhi", "lexeme:lagi"]);
  });

  it("reads across them where a script marks none", () => {
    expect(ids(false)).toEqual(["lexeme:adhi", "lexeme:kula"]);
  });
});
