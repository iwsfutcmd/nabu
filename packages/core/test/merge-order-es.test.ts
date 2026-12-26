/**
 * es's order follows from what each of its affixes merges onto (ADR 0158 §2; packages/katantra/languages/es/notes/rules.md): after a verb's stem
 * its tense or mood (a zero), the negative command's zero, then the person; after an adjective, a determiner, a
 * numeral, a participle or lo its gender, then its number. Every es token that writes a base and two lexemes or more,
 * the lexemes picked in any order, is put back by `mergeOrder` into the order the token writes them, and every token
 * is complete. A phrase (tener que) is realised a word at a time, as the token check realises it.
 */
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { parse } from "yaml";
import { compileLanguage, mergeOrder, realiseToken, type WrittenLexeme } from "../src/lexicon/index.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const read = (path: string): unknown => parse(readFileSync(resolve(ROOT, path), "utf8")) as unknown;

/** Every order of a few lexemes, or a few rotations and reversals of many. */
const ordersOf = (ids: readonly string[]): readonly (readonly string[])[] => {
  if (ids.length <= 5) {
    const all = (rest: readonly string[]): string[][] => (rest.length === 0 ? [[]] : rest.flatMap((x, i) => all([...rest.slice(0, i), ...rest.slice(i + 1)]).map((p) => [x, ...p])));
    return all(ids);
  }
  return [ids, [...ids].reverse(), ...ids.map((_, i) => [...ids.slice(i), ...ids.slice(0, i)])];
};

it("puts every es token's lexemes, picked in any order, back as the token writes them, each token complete", () => {
  const es = compileLanguage(read("packages/katantra/languages/es/language.yaml") as never, read("packages/katantra/languages/es/lexemes.yaml") as never);
  if (!es.ok) throw new Error(String(es.error));
  const tokens = new Map<string, readonly WrittenLexeme[]>();
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (node === null || typeof node !== "object") return;
    for (const [key, value] of Object.entries(node)) {
      if (key === "lexemes" && Array.isArray(value)) {
        const written = (value as { lexeme: string; base?: boolean; feats?: Record<string, string> }[]).map(
          (l): WrittenLexeme => ({ lexeme: `lexeme:${l.lexeme}`, ...(l.base === true && { base: true }), ...(l.feats !== undefined && { feats: l.feats }) }),
        );
        if (written.length > 1 && written.some((l) => l.base === true)) tokens.set(JSON.stringify(written), written);
      } else visit(value);
    }
  };
  for (const unit of readdirSync(resolve(ROOT, "courses/es/units"))) visit(read(`courses/es/units/${unit}`));
  expect(tokens.size).toBeGreaterThan(100);
  const wrong: string[] = [];
  for (const [key, written] of tokens) {
    // A phrase (tener que) is realised a word at a time, as the token check realises it: its word that takes the lexemes.
    // A phrase is a tuple of words (ADR 0170, amended 2026-12-11): its words are its composite's, or its form's (ropa vieja).
    const id = (written.find((l) => l.base === true) as WrittenLexeme).lexeme;
    const form = es.value.lexemes.get(id)?.form;
    const words = es.value.composites.get(id)?.words?.length ?? (typeof form === "string" ? form.split(" ").length : 1);
    const tried = [...Array(words).keys()].map((k) => realiseToken(es.value, written, { spellings: false, word: k }));
    const complete = tried.findIndex((r) => r.ok && r.value.missing === undefined);
    const word = words === 1 ? undefined : complete >= 0 ? complete : tried.findIndex((r) => r.ok);
    const options = { spellings: false, ...(word !== undefined && { word }) };
    const as = realiseToken(es.value, written, options);
    if (!as.ok) {
      wrong.push(`${key}: ✗ ${as.error.kind}`);
      continue;
    }
    if (as.value.missing !== undefined) wrong.push(`${key}: needs ${as.value.missing.join(", ")}`);
    const at = written.findIndex((l) => l.base === true);
    const base = written[at] as WrittenLexeme;
    const merges = (l: WrittenLexeme): boolean => es.value.lexemes.get(l.lexeme)?.on !== undefined;
    const outsideBefore = written.slice(0, at).filter((l) => !merges(l));
    const outsideAfter = written.slice(at + 1).filter((l) => !merges(l));
    for (const picked of ordersOf(written.filter((l) => l.base !== true && merges(l)).map((l) => l.lexeme))) {
      const order = mergeOrder(es.value, base.lexeme, picked);
      // A lexeme keeps the values its token chooses on it (lo's number: a clitic, ADR 0166).
      const as_ = (lexeme: string): WrittenLexeme => written.find((l) => l.lexeme === lexeme && l.base !== true) ?? { lexeme };
      const r = realiseToken(es.value, [...outsideBefore, ...order.before.map(as_), base, ...order.after.map(as_), ...outsideAfter], options);
      const form = r.ok ? r.value.form : `✗ ${r.error.kind}`;
      if (form !== as.value.form) wrong.push(`${key} picked ${picked.join(" ")}: ${form}`);
    }
  }
  expect(wrong.slice(0, 20)).toEqual([]);
});
