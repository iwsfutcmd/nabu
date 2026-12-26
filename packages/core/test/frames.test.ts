/**
 * Valency frames (ADR 0186): a head's `frame` names what it takes by each relation. Its grammatical side (`required`,
 * `has`, `lacks`) blocks a swap that breaks it; its semantic side (`expects`, against a noun's `semantic` classes) only
 * marks the swap absurd. yue's lexicon with a few frames added here (yue states no grammatical valency of its own), so
 * each kind of finding is seen; the course's own frames are pinned by packages/katantra/vectors/realise-yue-phrases.json.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { LanguageDeclaration, Lexeme, Lexicon } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { compileLanguage, findHeads, frameFindings, putsAt, type CompiledLanguage, type PhraseWord } from "../src/lexicon/index.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const declared = parse(readFileSync(`${ROOT}/packages/katantra/languages/yue/language.yaml`, "utf8")) as LanguageDeclaration;
const lexicon = parse(readFileSync(`${ROOT}/packages/katantra/languages/yue/lexemes.yaml`, "utf8")) as Lexicon;

/** yue with `frames` put on the lexemes named (ids without `lexeme:`), replacing any frame they had. */
const withFrames = (frames: Readonly<Record<string, Lexeme["frame"]>>): CompiledLanguage => {
  const lexemes = lexicon.lexemes.map((l) => {
    const frame = frames[l.id.replace(/^lexeme:/u, "")];
    return frame === undefined ? l : { ...l, frame };
  });
  const made = compileLanguage(declared, { ...lexicon, lexemes });
  if (!made.ok) throw new Error(made.error.join("; "));
  return made.value;
};

/** Words of one lexeme each (ids without `lexeme:`), each with its `head` and `rel` where given as `id>head:rel`. */
const words = (spec: string): PhraseWord[] =>
  spec.split(" ").map((w, k) => {
    const [id = "", dep] = w.split(">");
    const [head, rel] = dep?.split(":") ?? [];
    return { n: k + 1, lexemes: [{ lexeme: `lexeme:${id}` }], ...(head !== undefined && rel !== undefined && { head: Number(head), rel }) };
  });

const yue = withFrames({});
const wants: Readonly<Record<string, Lexeme["frame"]>> = { 要: { obj: { at: "after", pos: ["NOUN", "PROPN"], required: true } } };

describe("valency frames (ADR 0186)", () => {
  it("finds a word's relation by its head's frame, where nothing else attaches it", () => {
    const r = findHeads(yue, words("我 飲 咖啡"), { spellings: false });
    expect(r.ok && r.value.found).toEqual([
      { n: 1, head: 2, rel: "nsubj" },
      { n: 3, head: 2, rel: "obj" },
    ]);
  });

  it("marks a word whose classes its slot does not expect absurd, and says nothing of a word with no classes", () => {
    expect(frameFindings(yue, words("我>2:nsubj 飲 茶>2:obj"))).toEqual([]);
    expect(frameFindings(yue, words("我>2:nsubj 飲 雞>2:obj"))).toEqual([{ kind: "absurd", head: 2, rel: "obj", n: 3 }]);
    // A pronoun has no classes: the subject slot says nothing of it.
    expect(frameFindings(yue, words("佢>2:nsubj 飲 茶>2:obj"))).toEqual([]);
  });

  it("finds a required slot left empty, and a dependent breaking what its slot has or lacks", () => {
    const lang = withFrames({ ...wants, 飲: { nsubj: { at: "before", has: { PronType: "Prs" } }, obj: { at: "after", lacks: ["PronType"] } } });
    expect(frameFindings(lang, words("我>2:nsubj 要"))).toEqual([{ kind: "missing", head: 2, rel: "obj" }]);
    expect(frameFindings(lang, words("我>2:nsubj 要 咖啡>2:obj"))).toEqual([]);
    expect(frameFindings(lang, words("貓>2:nsubj 飲 我>2:obj"))).toEqual([
      { kind: "has", head: 2, rel: "nsubj", n: 1 },
      { kind: "lacks", head: 2, rel: "obj", n: 3 },
    ]);
  });

  it("makes no swap that breaks a frame, and marks one that only makes little sense", () => {
    const lang = withFrames(wants);
    // 我去 → 我要: 要 needs an object the sentence lacks, so it is not put in; 嚟 is.
    const verbs = putsAt(lang, words("我 去"), 2, ["lexeme:要", "lexeme:嚟"], { spellings: false });
    expect(verbs.ok && verbs.value.map((s) => s.lexeme)).toEqual(["lexeme:嚟"]);
    // 我飲咖啡 → 我飲茶, and 我飲雞, made but marked.
    const nouns = putsAt(lang, words("我>2:nsubj 飲 咖啡>2:obj"), 3, ["lexeme:茶", "lexeme:雞"], { spellings: false });
    expect(nouns.ok && nouns.value.map((s) => [s.lexeme, s.absurd ?? false])).toEqual([
      ["lexeme:茶", false],
      ["lexeme:雞", true],
    ]);
  });

  it("counts only what a swap adds: a finding the sentence had is its author's", () => {
    // 我要 already lacks its object: a subject swapped in adds nothing, so the swap stands.
    const r = putsAt(withFrames(wants), words("我 要"), 1, ["lexeme:你"], { spellings: false });
    expect(r.ok && r.value.map((s) => s.lexeme)).toEqual(["lexeme:你"]);
  });
});
