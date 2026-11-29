/**
 * How a reading shown as text of its own is tagged (`shownReadingTag`): as its scheme's answer where
 * it has one, else in the scheme's language (its Latin orthography where it names one), else as the
 * text it reads. A Latin reading is never tagged as the Persian or Hebrew it reads: it would be set
 * right to left, in a face without its letters (fa's ʿ in Vazirmatn).
 */
import type { SchemeId, TaggedText } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { shownReadingTag } from "../src/index.ts";
import { readingAsText } from "../src/lesson/index.ts";

const text = (lang: string, orthography: string): Pick<TaggedText, "lang" | "orthography"> => ({ lang, orthography }) as unknown as Pick<TaggedText, "lang" | "orthography">;

describe("a reading shown as text of its own", () => {
  it("takes its scheme's answer where it has one", () => {
    expect(shownReadingTag("pinyin", text("lzh-Hant", "lzh-Hant/standard"))).toStrictEqual({ lang: "zh-Latn-pinyin", orthography: "zh-Latn/pinyin" });
    expect(shownReadingTag("schluessel", text("chg-Arab", "chg-Arab/standard"))).toStrictEqual({ lang: "chg-Latn", orthography: "chg-Latn/schluessel" });
  });

  it("takes its scheme's language, in its Latin orthography, where it is only shown", () => {
    expect(shownReadingTag("persian-transcription", text("fa-Arab-IR", "fa-Arab/standard"))).toStrictEqual({ lang: "fa-Latn", orthography: "fa-Latn/transcription" });
    // tiberian names no Latin orthography: the text's own, but its language in Latin letters.
    expect(shownReadingTag("tiberian", text("hbo-Hebr", "hbo-Hebr/tiberian"))).toStrictEqual({ lang: "hbo-Latn", orthography: "hbo-Hebr/tiberian" });
  });

  it("makes the reading's text in its own tag", () => {
    const reading = readingAsText("persian-transcription" as SchemeId, "ʿali", text("fa-Arab-IR", "fa-Arab/standard"));
    expect(reading.lang).toBe("fa-Latn");
    expect(reading.tokens).toStrictEqual([{ surface: "ʿali", kind: "lexical" }]);
  });

  it("is the text's own tag for a scheme it does not know", () => {
    expect(shownReadingTag("no-such-scheme", text("fa-Arab-IR", "fa-Arab/standard"))).toStrictEqual({ lang: "fa-Arab-IR", orthography: "fa-Arab/standard" });
  });
});
