/**
 * The speech levels a prompt into the target names (ADR 0175): a sentence's register tags, where its course teaches
 * several registers and the sentence is not right in every one (untagged: right in all). Only cards whose answer
 * writes the sentence's words carry them; a card that asks a word's reading or marks does not.
 */
import { describe, expect, it } from "vitest";
import { allSentences, createGrader, gradeExercise, lexemesById, promptRegisters, seededRng, sentenceRegisters, type TranslateType } from "../src/lesson/index.ts";
import { surfaceOf } from "../src/text/index.ts";
import { makeCharRead, makeTranslateType } from "../src/lesson/templates.ts";
import { loadCourse } from "./learner-fixtures.ts";

const JAVANESE = ["ngoko-lugu", "ngoko-alus", "krama-lugu", "krama-alus"];
const tagged = (...registers: string[]) => ({ tags: registers.map((register) => ({ register })) });

describe("promptRegisters", () => {
  it("names a sentence's levels in the order its course lists them", () => {
    expect(promptRegisters(JAVANESE, tagged("krama-alus", "ngoko-alus"))).toEqual(["ngoko-alus", "krama-alus"]);
  });

  it("names none where the sentence is right in every level, or says nothing", () => {
    expect(promptRegisters(JAVANESE, tagged(...JAVANESE))).toBeUndefined();
    expect(promptRegisters(JAVANESE, tagged())).toBeUndefined();
  });

  it("names none in a course of one register, or none", () => {
    expect(promptRegisters(["colloquial"], tagged("colloquial"))).toBeUndefined();
    expect(promptRegisters(undefined, tagged("formal"))).toBeUndefined();
  });

  it("leaves out a register the course does not teach", () => {
    expect(promptRegisters(JAVANESE, tagged("krama-madya", "krama-lugu"))).toEqual(["krama-lugu"]);
  });
});

describe("Javanese cards into the target (ADR 0175)", () => {
  const course = loadCourse("jv", "jv-Latn/pujl");
  const sentences = allSentences(course).filter((s) => s.production);

  it("teaches four levels, and tags most sentences with some of them", () => {
    expect(course.registers).toEqual(JAVANESE);
    const some = sentences.filter((s) => promptRegisters(course.registers, s) !== undefined);
    expect(some.length).toBeGreaterThan(sentences.length / 2);
  });

  it("carry the sentence's levels on a typed translation, and none on a reading card", () => {
    let named = 0;
    for (const [i, s] of sentences.entries()) {
      const ctx = { course, rng: seededRng(i), introduced: s.parts };
      const typed = makeTranslateType(ctx, s);
      const levels = promptRegisters(course.registers, s);
      expect(typed?.registers, s.id).toEqual(levels);
      if (levels !== undefined) {
        named++;
        expect(levels.every((r) => sentenceRegisters(s).includes(r)), s.id).toBe(true);
      }
      const reading = makeCharRead(ctx, s);
      expect(reading === undefined || !("registers" in reading), s.id).toBe(true);
    }
    expect(named).toBeGreaterThan(0);
  });
});

describe("a word of another speech level typed for the one asked (ADR 0175)", () => {
  const ORTH = "jv-Latn/pujl";
  const course = loadCourse("jv", ORTH);
  const grader = createGrader(course);
  const byId = lexemesById(course);
  const krama = new Set(["krama-lugu", "krama-alus"]);
  // A word the course writes alone, by its lexeme: how a learner would type its counterpart.
  const written = new Map<string, string>();
  for (const s of allSentences(course))
    for (const t of s.forms[ORTH]?.text.tokens ?? []) {
      const only = t.lexemes?.length === 1 ? t.lexemes[0] : undefined;
      if (only !== undefined && only.merged === undefined && !written.has(only.lexeme)) written.set(only.lexeme, t.surface.toLocaleLowerCase("jv"));
    }
  const ngokoOf = (lexeme: string): string | undefined => {
    const concept = byId.get(lexeme)?.concept;
    if (concept === undefined) return undefined;
    const other = course.lexicon.lexemes.find((l) => l.concept === concept && l.feats?.["Polite"] === "Infm" && written.has(l.id));
    return other === undefined ? undefined : written.get(other.id);
  };
  // A sentence said only in krama, one of whose words is krama with a ngoko counterpart the course writes.
  const found = allSentences(course).flatMap((s) => {
    const form = s.forms[ORTH];
    const levels = sentenceRegisters(s);
    if (!s.production || form?.reverse === undefined || levels.length === 0 || !levels.every((r) => krama.has(r))) return [];
    return form.text.tokens.flatMap((t) => {
      const only = t.lexemes?.length === 1 ? t.lexemes[0] : undefined;
      // Not the sentence's first word, whose capital the counterpart would need.
      if (only === undefined || only.merged !== undefined || byId.get(only.lexeme)?.feats?.["Polite"] !== "Form" || surfaceOf(form.text).startsWith(t.surface)) return [];
      const ngoko = ngokoOf(only.lexeme);
      return ngoko === undefined ? [] : [{ s, form, word: t.surface, ngoko }];
    });
  });

  it("is the scope label, never another word: WRONG, the pair named", () => {
    expect(found.length).toBeGreaterThan(0);
    for (const { s, form, word, ngoko } of found.slice(0, 20)) {
      const ex: TranslateType = { template: "translate-type.l1-l2", id: `translate-type.l1-l2:${s.id}`, item: s.id, parts: s.parts, orthography: ORTH, prompt: s.translations[course.supportKey]?.text ?? form.text, accept: form.reverse ?? "", canonical: form.text };
      const typed = surfaceOf(form.text).replace(new RegExp(`(?<![\\p{L}\\p{M}])${word}(?![\\p{L}\\p{M}])`, "u"), ngoko);
      expect(typed, s.id).not.toBe(surfaceOf(form.text));
      const outcome = gradeExercise(ex, { tag: "text", text: typed }, grader);
      expect(outcome.verdict, `${s.id}: ${typed}`).toBe("WRONG");
      expect(outcome.labels, `${s.id}: ${typed}`).toContain("scope");
      expect(outcome.labels, `${s.id}: ${typed}`).not.toContain("lexical");
    }
  });
});
