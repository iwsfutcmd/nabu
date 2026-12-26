/**
 * Merging is order-free (ADR 0158, amended 2026-12-01): a word is its base and a set of lexemes. Each lexeme's `on`
 * is read off the finished word, whatever order the lexemes were added in; a value it has or needs that nothing brings
 * yet is still needed (`missing`), never an error; `lacks` only excludes. Each side of the base is written in an order
 * derived from the lexemes' conditions (one stands outside those that bring a value its conditions mention) and their
 * `outside`. So a token gives the same word from its lexemes written in any order, and every course token does.
 */
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { compileLanguage, mergeOrder, realiseToken, type CompiledLanguage, type WrittenLexeme } from "../src/lexicon/index.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const read = (path: string): unknown => parse(readFileSync(resolve(ROOT, path), "utf8")) as unknown;
const language = (code: string): CompiledLanguage => {
  const made = compileLanguage(read(`packages/katantra/languages/${code}/language.yaml`) as never, read(`packages/katantra/languages/${code}/lexemes.yaml`) as never);
  if (!made.ok) throw new Error(made.error.join("; "));
  return made.value;
};
const hbo = language("hbo");
const chg = language("chg");

/** A token: the lexemes before its base, the base, the lexemes after it (ids without `lexeme:`). */
const token = (before: readonly string[], base: string, after: readonly string[]): readonly WrittenLexeme[] => [
  ...before.map((l) => ({ lexeme: `lexeme:${l}` })),
  { lexeme: `lexeme:${base}`, base: true },
  ...after.map((l) => ({ lexeme: `lexeme:${l}` })),
];

describe("order-free merging (hbo)", () => {
  it("gives the wayyiqtol 3ms from halakh, wayyiqtol and impf-3 written in either order", () => {
    const course = realiseToken(hbo, token(["wayyiqtol", "impf-3"], "halakh", ["ms.verb"]));
    expect(course).toMatchObject({ ok: true, value: { form: "וַ+יֵּ\u05AB+לֶכ", feats: { Person: "3", Tense: "Past", Number: "Sing" } } });
    expect(realiseToken(hbo, token(["impf-3", "wayyiqtol"], "halakh", ["ms.verb"]))).toEqual(course);
    // A verb the rules realise whole: the vav outside the person prefix whichever was written first.
    const shama = realiseToken(hbo, token(["wayyiqtol", "impf-3"], "shama", ["ms.verb"]));
    expect(shama.ok && shama.value.form).toBe("וַ+יִּ+שְׁמַ\u05ABע");
    expect(realiseToken(hbo, token(["impf-3", "wayyiqtol"], "shama", ["ms.verb"]))).toEqual(shama);
    expect(mergeOrder(hbo, "lexeme:halakh", ["lexeme:ms.verb", "lexeme:impf-3", "lexeme:wayyiqtol"])).toEqual({ before: ["lexeme:wayyiqtol", "lexeme:impf-3"], after: ["lexeme:ms.verb"] });
    expect(mergeOrder(hbo, "lexeme:halakh", ["lexeme:wayyiqtol", "lexeme:impf-3", "lexeme:ms.verb"])).toEqual({ before: ["lexeme:wayyiqtol", "lexeme:impf-3"], after: ["lexeme:ms.verb"] });
  });

  it("accepts the wayyiqtol alone on the bare verb, the person and number still needed", () => {
    const alone = realiseToken(hbo, token(["wayyiqtol"], "halakh", []));
    expect(alone.ok).toBe(true);
    expect(alone.ok && alone.value.missing).toEqual(["Person", "Number"]);
    // The person prefix brings the person; the number is still needed.
    const prefixed = realiseToken(hbo, token(["wayyiqtol", "impf-3"], "halakh", []));
    expect(prefixed.ok && prefixed.value.missing).toEqual(["Number"]);
  });

  it("still refuses what a lexeme excludes: the perfect's ending onto a wayyiqtol, which brings a tense", () => {
    expect(realiseToken(hbo, token(["wayyiqtol"], "shama", ["perf-3ms"]))).toMatchObject({ ok: false, error: { kind: "attach", lexeme: "lexeme:perf-3ms", lacks: ["Tense"] } });
    // Onto the qatal, which brings none, it is the perfect: written outside it whichever came first.
    const qatal = realiseToken(hbo, token([], "shama", ["qatal", "perf-3ms"]));
    expect(qatal.ok && qatal.value.missing).toBeUndefined();
    expect(realiseToken(hbo, token([], "shama", ["perf-3ms", "qatal"]))).toEqual(qatal);
    // The person prefix never with the qatal: whatever is added, the word cannot be completed (it waits for a tense).
    const prefixed = realiseToken(hbo, token(["impf-3"], "shama", ["qatal"]));
    expect(prefixed.ok && prefixed.value.missing).toContain("Tense");
    // On the wrong side of the base, a lexeme is refused (its `at`).
    expect(realiseToken(hbo, token([], "shama", ["wayyiqtol", "impf-3", "ms.verb"]))).toMatchObject({ ok: false, error: { kind: "attach", at: "before" } });
  });
});

describe("order-free merging (chg)", () => {
  it("writes a possessive and a case possessive-then-case whichever was given first (Schluessel 3.4)", () => {
    const right = realiseToken(chg, token([], "at.name", ["poss3", "acc"]));
    expect(right.ok).toBe(true);
    expect(realiseToken(chg, token([], "at.name", ["acc", "poss3"]))).toEqual(right);
    expect(mergeOrder(chg, "lexeme:at.name", ["lexeme:acc", "lexeme:poss3"]).after).toEqual(["lexeme:poss3", "lexeme:acc"]);
    // With the plural: plural, possessive, case.
    expect(mergeOrder(chg, "lexeme:at.name", ["lexeme:acc", "lexeme:poss3", "lexeme:pl"]).after).toEqual(["lexeme:pl", "lexeme:poss3", "lexeme:acc"]);
  });
});

/** Every order of a few items, or a few rotations and the reverse of many. */
const ordersOf = <T>(items: readonly T[]): readonly (readonly T[])[] => {
  if (items.length <= 4) {
    const all = (rest: readonly T[]): T[][] => (rest.length === 0 ? [[]] : rest.flatMap((x, i) => all([...rest.slice(0, i), ...rest.slice(i + 1)]).map((p) => [x, ...p])));
    return all(items);
  }
  return [[...items].reverse(), ...items.map((_, i) => [...items.slice(i), ...items.slice(0, i)])];
};

describe("every course token, the lexemes that merge written in any order on each side", () => {
  const COURSES: readonly (readonly [string, string])[] = [
    ["apc", "apc"],
    ["bar", "bar"],
    ["chg", "chg"],
    ["es", "es"],
    ["fa", "fa"],
    ["grc", "grc"],
    ["hbo", "hbo"],
    ["jv", "jv"],
    ["mnc", "mnc"],
    ["mr", "mr"],
    ["sk", "sk"],
    ["uz", "uz"],
    ["yue", "yue"],
  ];
  for (const [course, code] of COURSES) {
    it(`gives the same word in ${course}`, () => {
      const lang = language(code);
      const tokens = new Map<string, readonly WrittenLexeme[]>();
      const visit = (node: unknown): void => {
        if (Array.isArray(node)) return node.forEach(visit);
        if (node === null || typeof node !== "object") return;
        for (const [key, value] of Object.entries(node)) {
          if (key === "lexemes" && Array.isArray(value)) {
            const written = (value as { lexeme: string; base?: boolean; feats?: Record<string, string> }[]).map(
              (l): WrittenLexeme => ({ lexeme: `lexeme:${l.lexeme}`, ...(l.base === true && { base: true }), ...(l.feats !== undefined && { feats: l.feats }) }),
            );
            if (written.length > 2 && written.some((l) => l.base === true)) tokens.set(JSON.stringify(written), written);
          } else visit(value);
        }
      };
      for (const unit of readdirSync(resolve(ROOT, `courses/${course}/units`))) visit(read(`courses/${course}/units/${unit}`));
      // A lexeme that merges and brings values is written where the derivation puts it; one that brings none (a
      // clitic, a suffixed pronoun) or is no merge (no `on`) keeps its place, as the rules explorer's `arrange` keeps it.
      const merges = (l: WrittenLexeme): boolean => {
        const lexeme = lang.lexemes.get(l.lexeme);
        return lexeme?.on !== undefined && lexeme.realises !== undefined && ![lexeme.on, ...(lexeme.on.or ?? [])].some((c) => c.complete === true);
      };
      /** Every order of a side's merging lexemes, the others where they stand. */
      const sideOrders = (side: readonly WrittenLexeme[]): readonly (readonly WrittenLexeme[])[] => {
        const places = side.map((l, k) => (merges(l) ? k : -1)).filter((k) => k >= 0);
        if (places.length < 2) return [side];
        return ordersOf(places.map((k) => side[k] as WrittenLexeme)).map((order) => side.map((l, k) => (places.includes(k) ? (order[places.indexOf(k)] as WrittenLexeme) : l)));
      };
      /** The word a realisation gives: its form and what it still needs, or why there is none. */
      const word = (written: readonly WrittenLexeme[]): string => {
        const r = realiseToken(lang, written, { spellings: false });
        return r.ok ? `${r.value.form} ${r.value.missing?.join(",") ?? ""}` : `✗ ${r.error.kind}`;
      };
      const wrong: string[] = [];
      for (const written of tokens.values()) {
        // chg's -mu stands before or after a person (mullāmusiz, yigitmänmu): its place is free, kept as written.
        if (course === "chg" && written.some((l) => l.lexeme === "lexeme:q")) continue;
        const at = written.findIndex((l) => l.base === true);
        const before = written.slice(0, at);
        const after = written.slice(at + 1);
        const as = word(written);
        for (const b of sideOrders(before))
          for (const a of sideOrders(after)) {
            const got = word([...b, written[at] as WrittenLexeme, ...a]);
            if (got !== as) wrong.push(`${written.map((l) => l.lexeme).join(" ")} as ${[...b, ...a].map((l) => l.lexeme).join(" ")}: ${got}, not ${as}`);
          }
      }
      expect(wrong.slice(0, 10)).toEqual([]);
    });
  }
});
