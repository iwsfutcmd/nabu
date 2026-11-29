/**
 * hbo's order follows from what each of its lexemes merges onto (ADR 0158 §2; docs/rules/hbo.md): after the stem the
 * verb form (qatal's zero, the imperative's, the infinitives', the participle's), then the person (the perfect's
 * endings, onto the perfect) or the gender and number (the endings the imperfect and the imperative share); before it
 * the person prefix, and the wayyiqtol's or the weqatal's vav outside it; the passive after the agreement ending,
 * whose stem it chooses; a noun's number, then its state. Every hbo token that writes a base and two lexemes or more,
 * the lexemes that merge picked in any order, is put back by `mergeOrder` into the order the token writes them; the
 * clitics and suffixed pronouns, which merge onto a complete word, stay outside them. Every token is complete but
 * the one whose infinitive the course leaves unnamed (שְׂחוֹק: docs/rules/hbo.md).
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

/** As the compiler's token check realises them: a form that pins spellings only passed over. */
const AS_CHECKED = { spellings: false } as const;

const hbo = compileLanguage(read("lexicons/hbo/language.yaml") as never, read("lexicons/hbo/lexemes.yaml") as never);

/** Every token of the course that writes several lexemes, one its base, as the realiser is given it. */
const tokens = (): ReadonlyMap<string, readonly WrittenLexeme[]> => {
  const out = new Map<string, readonly WrittenLexeme[]>();
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (node === null || typeof node !== "object") return;
    for (const [key, value] of Object.entries(node)) {
      if (key === "lexemes" && Array.isArray(value)) {
        const written = (value as { lexeme: string; base?: boolean; feats?: Record<string, string> }[]).map(
          (l): WrittenLexeme => ({ lexeme: `lexeme:${l.lexeme}`, ...(l.base === true && { base: true }), ...(l.feats !== undefined && { feats: l.feats }) }),
        );
        if (written.some((l) => l.base === true)) out.set(written.map((l) => `${l.lexeme}${l.feats === undefined ? "" : JSON.stringify(l.feats)}`).join(" "), written);
      } else visit(value);
    }
  };
  for (const unit of readdirSync(resolve(ROOT, "courses/hbo/units"))) visit(read(`courses/hbo/units/${unit}`));
  return out;
};

it("puts every hbo token's lexemes, picked in any order, back as the token writes them", () => {
  if (!hbo.ok) throw new Error(String(hbo.error));
  const all = [...tokens()].filter(([, written]) => written.length > 2);
  expect(all.length).toBeGreaterThan(100);
  const wrong: string[] = [];
  for (const [key, written] of all) {
    const as = realiseToken(hbo.value, written, AS_CHECKED);
    if (!as.ok) {
      wrong.push(`${key}: ✗ ${as.error.kind}`);
      continue;
    }
    const at = written.findIndex((l) => l.base === true);
    const base = written[at] as WrittenLexeme;
    // A lexeme that brings no value (a clitic, a suffixed pronoun) or merges onto a complete word (the directional
    // -â) stays outside, as the rules explorer's `arrange` keeps it.
    const merges = (l: WrittenLexeme): boolean => {
      const lexeme = hbo.value.lexemes.get(l.lexeme);
      return lexeme?.on !== undefined && lexeme.on.complete !== true && lexeme.realises !== undefined;
    };
    const outsideBefore = written.slice(0, at).filter((l) => !merges(l)).map((l) => l.lexeme);
    const outsideAfter = written.slice(at + 1).filter((l) => !merges(l)).map((l) => l.lexeme);
    for (const picked of ordersOf(written.filter((l) => l.base !== true && merges(l)).map((l) => l.lexeme))) {
      const order = mergeOrder(hbo.value, base.lexeme, base.feats ?? {}, picked);
      const before = [...outsideBefore, ...order.before];
      const after = [...order.after, ...outsideAfter];
      const r = realiseToken(hbo.value, [...before.map((lexeme) => ({ lexeme })), base, ...after.map((lexeme) => ({ lexeme }))], AS_CHECKED);
      const form = r.ok ? r.value.form : `✗ ${r.error.kind}`;
      if (form !== as.value.form) wrong.push(`${key} picked ${picked.join(" ")}: ${form}`);
    }
  }
  expect(wrong.slice(0, 20)).toEqual([]);
});

it("leaves no hbo token incomplete but שְׂחוֹק, whose verb form the course does not name", () => {
  if (!hbo.ok) throw new Error(String(hbo.error));
  const incomplete: string[] = [];
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (node === null || typeof node !== "object") return;
    const token = node as { lexeme?: string; feats?: Record<string, string>; lexemes?: { lexeme: string; base?: boolean; feats?: Record<string, string> }[] };
    if (typeof token.lexeme === "string" || Array.isArray(token.lexemes)) {
      const written: readonly WrittenLexeme[] =
        token.lexemes?.map((l) => ({ lexeme: `lexeme:${l.lexeme}`, ...(l.base === true && { base: true }), ...(l.feats !== undefined && { feats: l.feats }) })) ??
        [{ lexeme: `lexeme:${token.lexeme ?? ""}`, base: true, ...(token.feats !== undefined && { feats: token.feats }) }];
      const r = realiseToken(hbo.value, written, AS_CHECKED);
      if (r.ok && r.value.missing !== undefined) incomplete.push(`${written.map((l) => l.lexeme).join(" ")}: ${r.value.missing.join(",")}`);
      return;
    }
    Object.values(node).forEach(visit);
  };
  for (const unit of readdirSync(resolve(ROOT, "courses/hbo/units"))) visit(read(`courses/hbo/units/${unit}`));
  expect([...new Set(incomplete)]).toEqual(["lexeme:le lexeme:sachaq: VerbForm"]);
});
