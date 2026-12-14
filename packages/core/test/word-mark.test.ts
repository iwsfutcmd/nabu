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
import { allSentences, lexemesById } from "../src/lesson/index.ts";
import { lexemeIdsOf } from "../src/lesson/lexemes.ts";
import { courseGlossary, glossAt, glossLine } from "../src/story/index.ts";
import { checkTaggedText } from "../src/text/index.ts";
import { loadCourse } from "./learner-fixtures.ts";

const MARK = "\u200B";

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

describe("tap-for-gloss in the course's aksara, its words its units (ADR 0174)", () => {
  const ORTH = "jv-Java/simplified";
  const jv = loadCourse("jv", ORTH);
  const glossary = courseGlossary(jv, ORTH);
  const lexemes = lexemesById(jv);

  it("glosses each word as its own lexemes, never by an entry that spells its start", () => {
    // ꦱꦼꦒꦮꦺꦴꦤ꧀ꦤꦶꦥꦸꦤ꧀ segawonipun (the dog) begins as ꦱꦼꦒ sega (rice) does, ꦢꦶꦧꦸꦏꦏ꧀ dibukak (opened) has ꦧꦸ bu
    // (ma'am) in it, ꦠꦶꦒꦤ꧀ꦤꦶꦥꦸꦤ꧀ tiganipun (the egg) begins as ꦠꦶꦒ tiga (three) does.
    const seen = new Map<string, readonly string[]>();
    let words = 0;
    for (const s of allSentences(jv)) {
      const text = s.forms[ORTH]?.text;
      if (text === undefined) continue;
      const glosses = glossLine(jv, glossary, text);
      for (const [i, token] of text.tokens.entries()) {
        if (token.kind !== "lexical") continue;
        const own = lexemeIdsOf(token);
        // A word of a phrase glosses its own entry where it has one (wordMeanings' rule).
        if (own.some((id) => lexemes.get(id)?.madeOf !== undefined && (lexemes.get(id)?.forms?.[ORTH] ?? []).length === 0)) continue;
        const ids = glossAt(jv, glossary, glosses, text, i).map((g) => g.id);
        expect(ids.length, `${s.id} ${token.surface}`).toBeGreaterThan(0);
        expect(ids.filter((id) => !own.includes(id)), `${s.id} ${token.surface}`).toEqual([]);
        seen.set(token.surface.replace("\u200C", ""), ids);
        words += 1;
      }
    }
    expect(words).toBeGreaterThan(2000);
    expect(seen.get("\uA9B1\uA9BC\uA992\uA9AE\uA9BA\uA9B4\uA9A4\uA9C0\uA9A4\uA9B6\uA9A5\uA9B8\uA9A4\uA9C0")).toEqual(["lexeme:segawon"]);
    expect(seen.get("\uA9A2\uA9B6\uA9A7\uA9B8\uA98F\uA98F\uA9C0")).toEqual(["lexeme:mbukak"]);
    expect(seen.get("\uA9A0\uA9B6\uA992\uA9A4\uA9C0\uA9A4\uA9B6\uA9A5\uA9B8\uA9A4\uA9C0")).toEqual(["lexeme:tigan"]);
  });
});
