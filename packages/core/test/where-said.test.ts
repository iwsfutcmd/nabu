/**
 * Where a word is said, and the words said elsewhere for its meaning (ADR 0177): from the lexicon alone (a
 * lexeme's `scope`, its language's `scopes` and `labels`, its `concept`), never a list of levels in code.
 */
import { describe, expect, it } from "vitest";
import { counterparts, whereSaid, type WhereSaid } from "../src/lesson/index.ts";
import { loadCourse } from "./learner-fixtures.ts";

const name = (where: WhereSaid | undefined): string | undefined =>
  where?.kind === "named" ? where.name.tokens.map((t) => t.surface).join("") : where?.kind;

describe("where a word is said (ADR 0177)", () => {
  const jv = loadCourse("jv");

  it("names a word by the language's label for its own values", () => {
    expect(name(whereSaid(jv, "lexeme:punika"))).toBe("krama");
    expect(name(whereSaid(jv, "lexeme:iki"))).toBe("ngoko");
    expect(name(whereSaid(jv, "lexeme:dhahar"))).toBe("krama inggil");
    expect(name(whereSaid(jv, "lexeme:matur"))).toBe("krama andhap");
  });

  it("keeps where it is said beside its name: krama in the krama levels, krama inggil in all (no limit)", () => {
    const punika = whereSaid(jv, "lexeme:punika");
    expect(punika?.kind === "named" && punika.scope.registers).toEqual(["krama-lugu", "krama-alus"]);
    const dhahar = whereSaid(jv, "lexeme:dhahar");
    expect(dhahar?.kind === "named" && dhahar.scope).toEqual({});
  });

  it("names a lexeme with a scope of its own by the value whose scope it is (-ipun, dipun-: krama)", () => {
    expect(name(whereSaid(jv, "lexeme:ipun"))).toBe("krama");
    expect(name(whereSaid(jv, "lexeme:di"))).toBe("ngoko");
  });

  it("a word of no level is said anywhere", () => {
    expect(whereSaid(jv, "lexeme:adhi")).toEqual({ kind: "anywhere" });
  });

  it("lists the other words of its concept in the language's order, each with where it is said", () => {
    const eat = counterparts(jv, "lexeme:nedha", jv.orthography);
    expect(eat.map((c) => c.id)).toEqual(["lexeme:mangan", "lexeme:dhahar"]);
    expect(eat.map((c) => name(c.where))).toEqual(["ngoko", "krama inggil"]);
    expect(eat[0]?.text?.orthography).toBe(jv.orthography);
    const say = counterparts(jv, "lexeme:kandha", jv.orthography);
    expect(say.map((c) => c.id)).toEqual(["lexeme:criyos", "lexeme:ngendika", "lexeme:matur"]);
    expect(counterparts(jv, "lexeme:rayi", jv.orthography).map((c) => [c.id, name(c.where)])).toEqual([["lexeme:adhi", "anywhere"]]);
    expect(counterparts(jv, "lexeme:e", jv.orthography).map((c) => c.id)).toEqual(["lexeme:ipun"]);
  });

  it("a word with no concept has none, and a language that says nothing of where words are said names none", () => {
    expect(counterparts(jv, "lexeme:kopi", jv.orthography)).toEqual([]);
    const es = loadCourse("es");
    const any = es.lexicon.lexemes[0]?.id ?? "";
    expect(whereSaid(es, any)).toEqual({ kind: "anywhere" });
    expect(counterparts(es, any, es.orthography)).toEqual([]);
  });
});
