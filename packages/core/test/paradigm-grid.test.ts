/**
 * Paradigm tables (debug mode): several lexemes of one part of speech over every word the rules make of them (in a
 * language that merges lexemes, every complete merge of the category's dimensions), each row named by the
 * language's label, each place realised and spelled, marked where the course writes it; rows narrowed by value; a
 * request kept in an address.
 */
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import {
  decodeParadigms,
  defaultColumns,
  encodeParadigms,
  NO_VALUE,
  paradigmCategories,
  paradigmTable,
  realiseRow,
  rowFacets,
  rowFilter,
  rulesExplorer,
  type LexiconSource,
  type ParadigmTable,
  type RulesExplorer,
} from "../src/lesson/index.ts";
import { loadCourse } from "./learner-fixtures.ts";
import { readProfile } from "../scripts/read-profile.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const yaml = (path: string): unknown => parse(readFileSync(join(ROOT, path), "utf8")) as unknown;
const sourceOf = (lang: string, orthographies: readonly string[]): LexiconSource =>
  ({
    lexemes: yaml(`packages/katantra/languages/${lang}/lexemes.yaml`),
    language: yaml(`packages/katantra/languages/${lang}/language.yaml`),
    profiles: Object.fromEntries(orthographies.map((o) => [o, readProfile(o)])),
  }) as LexiconSource;

const chg = (): RulesExplorer => rulesExplorer(loadCourse("chg"), sourceOf("chg", ["chg-Arab/standard"]));

/** The row of these lexemes, realised; the Latin reading is the course's alone (chg has one orthography: its Arabic). */
const spelled = (x: RulesExplorer, table: ParadigmTable, lexemes: readonly string[]): readonly (string | undefined)[] => {
  const key = lexemes.map((l) => `lexeme:${l}`).sort().join("+");
  const row = table.rows.find((r) => r.key === key);
  if (row === undefined) return [];
  return realiseRow(x, table, row).map((p) => (p.result.ok ? p.result.spellings[0]?.spelling?.tokens[0]?.surface : undefined));
};

describe("paradigm tables", () => {
  it("lists the parts of speech the language gives dimensions", () => {
    const pos = paradigmCategories(chg()).map((c) => c.pos);
    expect(pos).toContain("VERB");
    expect(pos).toContain("NOUN");
  });

  it("opens with lexemes the course writes most, at most four", () => {
    const x = chg();
    const columns = defaultColumns(x, "VERB");
    expect(columns.length).toBe(4);
    expect(new Set(columns).size).toBe(4);
    expect(columns.every((id) => x.lexemes.find((l) => l.row.id.id === id)?.pos === "VERB")).toBe(true);
  });

  it("makes every word the rules make: a noun in each number, possessor and case", () => {
    const x = chg();
    const table = paradigmTable(x, "NOUN", ["lexeme:kitab"]);
    // 2 numbers × 7 possessors (none, my, your ×3, his, our) × 7 cases.
    expect(table.rows.length).toBe(98);
    expect(table.truncated).toBe(false);
    // The nominative singular with no possessor first: a cell with no value of a feature comes first.
    expect(table.rows[0]?.key).toBe("lexeme:nom");
    expect(spelled(x, table, ["poss2", "poss.pl", "nom"])).toEqual(["کتابینکیزلار"]);
  });

  it("names a row by the language's label for its cell", () => {
    const x = chg();
    const table = paradigmTable(x, "VERB", ["lexeme:kal"]);
    const row = table.rows.find((r) => r.key === "lexeme:past+lexeme:pp2s+lexeme:p3pl".split("+").sort().join("+"));
    expect(row?.feats).toMatchObject({ Tense: "Past", Person: "2", Number: "Plur" });
    expect(row?.labels.map((l) => l.tokens.map((t) => t.surface).join(""))).toEqual(["past (-di): you (to several)"]);
    expect(row?.unnamed).toEqual([]);
  });

  it("names a cell no one label names by labels that cover it exactly, never one that says more", () => {
    const x = chg();
    const table = paradigmTable(x, "VERB", ["lexeme:kal"]);
    const names = (lexemes: readonly string[]): readonly string[] =>
      table.rows.find((r) => r.key === lexemes.map((l) => `lexeme:${l}`).sort().join("+"))?.labels.map((l) => l.tokens.map((t) => t.surface).join("")) ?? [];
    // The participle's "we" is its subject's: never "plural, nominative".
    expect(names(["pcp", "nom", "p1p"])).toEqual(["past participle (-ǧan: who did)", "we", "nominative"]);
    // The even split: never "conditional: you (to one)" + "plural".
    expect(names(["cond", "pp2s", "p3pl"])).toEqual(["conditional (-sa: if, when)", "you (to several)"]);
  });

  it("realises each column with the row's lexemes, and marks what the course writes", () => {
    const x = chg();
    const table = paradigmTable(x, "VERB", ["lexeme:bar.go", "lexeme:kal"]);
    const key = ["lexeme:past", "lexeme:pp1s"].sort().join("+");
    const row = table.rows.find((r) => r.key === key);
    expect(row).toBeDefined();
    if (row === undefined) return;
    const places = realiseRow(x, table, row);
    expect(places.map((p) => (p.result.ok ? p.result.spellings[0]?.spelling?.tokens[0]?.surface : undefined))).toEqual(["باردیم", "کلدیم"]);
    // bardim is written by the course, and as the rules give it.
    expect(places[0]?.attested?.agrees).toBe(true);
    expect(places[0]?.attested?.items.length).toBeGreaterThan(0);
  });

  it("narrows rows by the values of their cells, or by a feature they have none of", () => {
    const x = chg();
    const table = paradigmTable(x, "NOUN", ["lexeme:kitab"]);
    const facets = rowFacets(x, table);
    expect(facets.find((f) => f.feature === "Case")?.values).toContain("Dat");
    expect(facets.find((f) => f.feature === "Person[psor]")?.values[0]).toBe(NO_VALUE);
    const kept = table.rows.filter(rowFilter({ Case: ["Dat"], "Person[psor]": [NO_VALUE] }));
    expect(kept.map((r) => r.key).sort()).toEqual(["lexeme:dat", "lexeme:dat+lexeme:pl"]);
  });

  it("keeps a request in an address", () => {
    const request = { pos: "VERB", lexemes: ["lexeme:bar.go", "lexeme:kal"], filters: { Tense: ["Past"], Polarity: [NO_VALUE] }, blocking: true, pinned: false };
    expect(decodeParadigms(encodeParadigms(request))).toEqual(request);
  });
});
