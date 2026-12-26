/**
 * Merging across words in Chaghatay (packages/katantra/languages/chg `phrase`): a subject marks its person and number on its head
 * (`marks`, head-marking agreement), on a finite verb's person ending and on a predicate's copula, as the course
 * writes them (Schluessel 2018, 4.3 and 6.3.1).
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { realisePhrase, type PhraseWord } from "../src/lexicon/index.ts";
import { lexiconCourse, rulesExplorer, type LexiconSource, type RulesExplorer } from "../src/lesson/index.ts";
import { readProfile } from "../scripts/read-profile.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const read = (path: string): unknown => parse(readFileSync(resolve(ROOT, path), "utf8")) as unknown;
const numberingSystems = JSON.parse(readFileSync(resolve(ROOT, "packages/i18n/src/generated/numbering-systems.json"), "utf8")) as Record<string, string>;
const SOURCE = {
  lexemes: read("packages/katantra/languages/chg/lexemes.yaml"),
  language: read("packages/katantra/languages/chg/language.yaml"),
  profiles: {
    "chg-Arab/standard": readProfile("chg-Arab/standard"),
    "chg-Latn/schluessel": readProfile("chg-Latn/schluessel"),
    "en-Latn/standard": readProfile("en-Latn/standard"),
  },
} as LexiconSource;

let made: RulesExplorer | undefined;
export const chgLang = () => chg().compiled as NonNullable<RulesExplorer["compiled"]>;
const chg = (): RulesExplorer => {
  if (made !== undefined) return made;
  const course = lexiconCourse(SOURCE, { language: "chg", support: "en-Latn/standard", numberingSystems });
  if (!course.ok) throw new Error(JSON.stringify(course.error));
  made = rulesExplorer(course.value, SOURCE);
  return made;
};

const subject = (pronoun: string): PhraseWord => ({ n: 1, lexemes: [{ lexeme: `lexeme:${pronoun}`, base: true }, { lexeme: "lexeme:nom" }], head: 2, rel: "nsubj" });
const head = (base: string, ...rest: string[]): PhraseWord => ({ n: 2, lexemes: [{ lexeme: `lexeme:${base}`, base: true }, ...rest.map((l) => ({ lexeme: `lexeme:${l}` }))] });

/** The head word's lexemes after the merge, but its base, as ids without their prefix. */
const headOf = (words: readonly PhraseWord[]): string => {
  const lang = chg().compiled;
  if (lang === undefined) return "error: no compiled language";
  const r = realisePhrase(lang, words);
  if (!r.ok) return `error: ${JSON.stringify(r.error)}`;
  const w = r.value[1];
  return (w?.lexemes ?? []).filter((l) => l.base !== true).map((l) => l.lexeme.replace(/^lexeme:/, "")).join(" ");
};

describe("chg subjects mark their verb", () => {
  // kättim "I left" (s.cf07.1), its subject swapped: the past's endings (S 6.3.1).
  const past = head("kat", "past", "pp1s");
  it.each([
    ["man", "past pp1s"],
    ["san", "past pp2s"],
    ["siz", "past pp2"],
    ["sizlar", "past pp2s p3pl"],
    ["biz", "past pp1p"],
    ["bizlar", "past pp1p"],
    ["ul", "past p3"],
    ["ular", "past p3 p3pl"],
  ])("past: %s", (pronoun, expected) => {
    expect(headOf([subject(pronoun), past])).toBe(expected);
  });
  // kätämän "I leave" (s.cf04.2): the present's endings.
  const present = head("kat", "pres", "p1s");
  it.each([
    ["man", "pres p1s"],
    ["san", "pres p2s"],
    ["siz", "pres p2"],
    ["sizlar", "pres p2 p3pl"],
    ["biz", "pres p1p"],
    ["bizlar", "pres p1p"],
    ["ul", "pres p3.dur"],
    ["ular", "pres p3.dur p3pl"],
  ])("present: %s", (pronoun, expected) => {
    expect(headOf([subject(pronoun), present])).toBe(expected);
  });
  // inimän "I am a younger brother" (s.cf01.2): the copula's person under [subj] (S 4.3.2).
  const predicate = head("ini", "nom", "cop.1s");
  it.each([
    ["man", "nom cop.1s"],
    ["san", "nom cop.2s"],
    ["siz", "nom cop.2"],
    ["sizlar", "nom cop.2 cop.pl"],
    ["biz", "nom cop.1p"],
    ["bizlar", "nom cop.1p"],
    ["ul", "nom dur"],
    ["ular", "nom dur cop.pl"],
  ])("predicate: %s", (pronoun, expected) => {
    expect(headOf([subject(pronoun), predicate])).toBe(expected);
  });
  it("leaves a predicate with no copula as written (män bay, S 4.3.3)", () => {
    expect(headOf([subject("ular"), head("ini", "nom")])).toBe("nom");
  });
});
