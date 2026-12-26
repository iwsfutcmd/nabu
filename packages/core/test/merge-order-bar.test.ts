/**
 * bar's order follows from what each of its affixes merges onto (ADR 0158 §2; packages/katantra/languages/bar/notes/rules.md): after a verb's stem
 * its tense or mood (a zero), then the person; after a noun its number, then its case; after an adjective or an article
 * its gender and number, then its case. Every bar token that writes a base and two lexemes or more, the lexemes that
 * merge picked in any order, is put back by `mergeOrder` into the order the token writes them, and every token is
 * complete; a word of its own written onto its host (the clitic 's, the article's n in afn: no `on`) stays outside them.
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

it("puts every bar token's lexemes, picked in any order, back as the token writes them, each token complete", () => {
  const bar = compileLanguage(read("packages/katantra/languages/bar/language.yaml") as never, read("packages/katantra/languages/bar/lexemes.yaml") as never);
  if (!bar.ok) throw new Error(String(bar.error));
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
  for (const unit of readdirSync(resolve(ROOT, "courses/bar/units"))) visit(read(`courses/bar/units/${unit}`));
  expect(tokens.size).toBeGreaterThan(100);
  const wrong: string[] = [];
  for (const [key, written] of tokens) {
    const as = realiseToken(bar.value, written, { spellings: false });
    if (!as.ok) {
      wrong.push(`${key}: ✗ ${as.error.kind}`);
      continue;
    }
    if (as.value.missing !== undefined) wrong.push(`${key}: needs ${as.value.missing.join(", ")}`);
    const at = written.findIndex((l) => l.base === true);
    const base = written[at] as WrittenLexeme;
    const merges = (l: WrittenLexeme): boolean => bar.value.lexemes.get(l.lexeme)?.on !== undefined;
    const outsideBefore = written.slice(0, at).filter((l) => !merges(l));
    const outsideAfter = written.slice(at + 1).filter((l) => !merges(l));
    for (const picked of ordersOf(written.filter((l) => l.base !== true && merges(l)).map((l) => l.lexeme))) {
      const order = mergeOrder(bar.value, base.lexeme, picked);
      const r = realiseToken(bar.value, [...outsideBefore, ...order.before.map((lexeme) => ({ lexeme })), base, ...order.after.map((lexeme) => ({ lexeme })), ...outsideAfter], { spellings: false });
      const form = r.ok ? r.value.form : `✗ ${r.error.kind}`;
      if (form !== as.value.form) wrong.push(`${key} picked ${picked.join(" ")}: ${form}`);
    }
  }
  expect(wrong.slice(0, 20)).toEqual([]);
});
