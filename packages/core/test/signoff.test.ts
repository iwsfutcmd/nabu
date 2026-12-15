import { createHash } from "node:crypto";
import type { BundleTag } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { composedSignoffText, draftCount, sentenceSignoffText, signedOff, storySignoffText } from "../src/corrections/index.ts";
import { loadCourse } from "./learner-fixtures.ts";

/** apc's s.1 as the app shows it: pinned here and in pipeline/tests/test_review.py (the Python twin). */
const APC_S1 = ["sentence\ts.1", "form\tapc-Arab/standard\t\u0645\u064E\u0631\u0652\u062D\u064E\u0628\u0627!", "form\tapc-Latn/arabizi\tmar7aba!", "translation\ten\tHello!"].join("\n");

/** apc's s.6, a question to a man: its persons tag is part of what it says (ADR 0147). Pinned on both sides too. */
const APC_S6 = ["sentence\ts.6", "form\tapc-Arab/standard\t\u0643\u064A\u0641\u064E\u0643\u061F", "form\tapc-Latn/arabizi\tkifak?", "translation\ten\tHow are you?", "tag\tpersons\taddressee\tm"].join("\n");

/** chg's s.01.3 with another noun in its first noun's place, a lexical swap (ADR 0171): pinned in test_review.py too. */
const CHG_LEXICAL = ["composed\ts.01.3.c1-tuz", "from\ts.01.3", "swap\tlexical\tlexeme:nan\tlexeme:tuz", "form\tchg-Arab/standard\t\u062A\u0648\u0632 \u0648 \u0686\u0627\u06CC."].join("\n");

const sha256 = (t: string): string => createHash("sha256").update(t, "utf8").digest("hex");

describe("sign-off text (ADR 0072)", () => {
  const apc = loadCourse("apc");
  const sentences = apc.units.flatMap((u) => u.sentences);
  const stories = apc.units.flatMap((u) => u.stories ?? []);

  it("pins a sentence: every form and translation, as compiled", () => {
    const s1 = sentences.find((s) => s.id === "s.1");
    expect(s1 && sentenceSignoffText(s1)).toBe(APC_S1);
  });

  it("pins a sentence's prompt tags", () => {
    const s6 = sentences.find((s) => s.id === "s.6");
    expect(s6 && sentenceSignoffText(s6)).toBe(APC_S6);
  });

  it("is invalidated by re-tagging: kifak said to a woman is not what was signed off", () => {
    const s6 = sentences.find((s) => s.id === "s.6");
    if (s6 === undefined) throw new Error("apc has s.6");
    const signed = sha256(sentenceSignoffText(s6));
    expect(sha256(sentenceSignoffText({ ...s6, tags: [{ persons: { addressee: "f" } }] }))).not.toBe(signed);
    expect(sha256(sentenceSignoffText({ ...s6, tags: [{ persons: { addressee: "m", speaker: "f" } }] }))).not.toBe(signed);
    const { tags: _, ...untagged } = s6;
    expect(sha256(sentenceSignoffText(untagged))).not.toBe(signed);
  });

  it("writes tags canonically: kinds in a fixed order, each kind's lines sorted, whatever the source's order", () => {
    const s1 = sentences.find((s) => s.id === "s.1");
    if (s1 === undefined) throw new Error("apc has s.1");
    // As pipeline/tests/test_review.py: both sides write these lines.
    const situation = { en: s1.translations.en?.text };
    const tags = [{ register: "krama-lugu" }, { situation }, { persons: { speaker: "f", addressee: "pl", address: "polite" } }, { register: "ngoko-alus" }, { variety: "jv-ID" }] as unknown as BundleTag[];
    const text = sentenceSignoffText({ ...s1, tags });
    expect(text.split("\n").filter((l) => l.startsWith("tag\t"))).toEqual([
      "tag\tpersons\taddress\tpolite",
      "tag\tpersons\taddressee\tpl",
      "tag\tpersons\tspeaker\tf",
      "tag\tregister\tkrama-lugu",
      "tag\tregister\tngoko-alus",
      "tag\tsituation\ten\tHello!",
      "tag\tvariety\tjv-ID",
    ]);
    expect(sentenceSignoffText({ ...s1, tags: [...tags].reverse() })).toBe(text);
  });

  it("pins a story by its lines, in order, and leaves its questions out", () => {
    const story = stories[0];
    if (story === undefined) throw new Error("apc has stories");
    const text = storySignoffText(story);
    expect(text.startsWith(`story\t${story.id}\nline\t0\nform\t`)).toBe(true);
    const lines = story.steps.filter((s) => s.line !== undefined).length;
    expect(text.split("\n").filter((l) => l.startsWith("line\t"))).toHaveLength(lines);
  });

  it("tells every item apart", () => {
    const all = [...sentences.map(sentenceSignoffText), ...stories.map(storySignoffText)];
    const hashes = new Set(all.map(sha256));
    expect(hashes.size).toBe(all.length);
  });

  it("knows a signed-off provenance", () => {
    expect(signedOff({ author: "llm:x@y", status: "draft" })).toBe(false);
    expect(signedOff({ author: "llm:x@y", status: "reviewed", reviewedBy: "human:ben", reviewedAt: "2026-11-06" })).toBe(true);
    expect(signedOff(undefined)).toBe(false);
  });

  it("counts the sentences no reviewer has signed off, story lines included", () => {
    const lines = stories.reduce((n, story) => n + story.steps.filter((s) => s.line !== undefined).length, 0);
    const reviewed = sentences.filter((s) => signedOff(s.provenance)).length;
    expect(draftCount(apc.units)).toEqual({ drafts: sentences.length - reviewed + lines, total: sentences.length + lines });
    const signed = apc.units.map((u) => ({
      ...u,
      sentences: u.sentences.map((s) => ({ ...s, provenance: { author: "llm:x@y", status: "reviewed" as const } })),
      stories: (u.stories ?? []).map((s) => ({ ...s, provenance: { author: "llm:x@y", status: "published" as const } })),
    }));
    expect(draftCount(signed)).toEqual({ drafts: 0, total: sentences.length + lines });
  });

  it("pins a composed sentence: its source, its swap and its forms (no translation: ADR 0171)", () => {
    const chg = loadCourse("chg", "chg-Arab/standard");
    const composed = chg.units.flatMap((u) => u.composed ?? []);
    const c = composed.find((x) => x.id === "s.01.3.c1-tuz");
    expect(c && composedSignoffText(c)).toBe(CHG_LEXICAL);
    // Its kind is part of what was read: a release keeps the two kinds apart.
    if (c === undefined) throw new Error("chg composes s.01.3.c1-tuz");
    expect(composedSignoffText({ ...c, swap: { ...c.swap, kind: "grammatical" } })).not.toBe(CHG_LEXICAL);
    expect(new Set(composed.map((x) => sha256(composedSignoffText(x)))).size).toBe(composed.length);
  });
});
