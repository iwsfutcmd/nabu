/**
 * Theta roles (ADR 0190): the part each argument plays, worked out from its head's frame by the language's `roles` and
 * overridden by a slot's own; and which of two nouns beside a copula is its subject, by the language's `predication`. The languages' own data is pinned
 * by the `find-heads` and `frame-roles` vectors of packages/katantra/vectors/realise-*-phrases.json.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { LanguageDeclaration, Lexeme, Lexicon } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { compileLanguage, findHeads, frameRoles, type CompiledLanguage, type PhraseWord } from "../src/lexicon/index.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const language = (id: string, change: (d: LanguageDeclaration) => LanguageDeclaration = (d) => d): CompiledLanguage => {
  const read = (file: string): unknown => parse(readFileSync(`${ROOT}/packages/katantra/languages/${id}/${file}`, "utf8"));
  const made = compileLanguage(change(read("language.yaml") as LanguageDeclaration), read("lexemes.yaml") as Lexicon);
  if (!made.ok) throw new Error(made.error.join("; "));
  return made.value;
};

/** Words as `*base,lexeme,…`, each with its head and relation as `>head:rel` where stated. */
const words = (spec: string): PhraseWord[] =>
  spec.split(" ").map((w, k) => {
    const [ids = "", dep] = w.split(">");
    const [head, rel] = dep?.split(":") ?? [];
    const lexemes = ids.split(",").map((id) => ({ lexeme: `lexeme:${id.replace("*", "")}`, ...(id.startsWith("*") && { base: true as const }) }));
    return { n: k + 1, lexemes, ...(head !== undefined && rel !== undefined && { head: Number(head), rel }) };
  });
const heads = (lang: CompiledLanguage, spec: string): readonly string[] => {
  const r = findHeads(lang, words(spec), { spellings: false });
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return [...r.value.found.map((f) => `${String(f.n)} ${f.rel}`), ...r.value.unsettled.map((u) => `${String(u.n)}?`)];
};

describe("a slot's role (ADR 0190)", () => {
  const roles: LanguageDeclaration["roles"] = [
    { rel: "nsubj", has: { Voice: "Pass" }, role: "patient" },
    { rel: "nsubj", as: { Case: "Dat" }, role: "experiencer" },
    { rel: "nsubj", with: ["obj"], role: "agent" },
    { rel: "nsubj", pos: ["AUX"], role: "theme" },
    { rel: "obj", role: "patient" },
  ];
  const head = (frame: Lexeme["frame"], pos: Lexeme["pos"] = "VERB"): Lexeme => ({ id: "lexeme:x", pos, frame }) as Lexeme;

  it("is the first rule's that fits, and none where no rule does", () => {
    expect(frameRoles({ roles }, head({ nsubj: {}, obj: {} }))).toEqual([
      { rel: "nsubj", role: "agent" },
      { rel: "obj", role: "patient" },
    ]);
    expect(frameRoles({ roles }, head({ nsubj: { as: { Case: "Dat" } }, obj: {} }))[0]).toEqual({ rel: "nsubj", role: "experiencer" });
    expect(frameRoles({ roles }, head({ nsubj: {} }, "AUX"))).toEqual([{ rel: "nsubj", role: "theme" }]);
    expect(frameRoles({ roles }, head({ nsubj: {} }))).toEqual([{ rel: "nsubj" }]);
    expect(frameRoles({}, head({ nsubj: {} }))).toEqual([{ rel: "nsubj" }]);
  });

  it("reads the head's voice only off a word as written", () => {
    expect(frameRoles({ roles }, head({ nsubj: {}, obj: {} }), { Voice: "Pass" })[0]?.role).toBe("patient");
    expect(frameRoles({ roles }, head({ nsubj: {}, obj: {} }), { Voice: "Act" })[0]?.role).toBe("agent");
  });

  it("is the slot's own where it states one, redundant where the rules give the same", () => {
    expect(frameRoles({ roles }, head({ nsubj: { role: "experiencer" }, obj: { role: "patient" } }))).toEqual([
      { rel: "nsubj", role: "experiencer", derived: "agent" },
      { rel: "obj", role: "patient", derived: "patient", redundant: true },
    ]);
  });
});

describe("a copula (ADR 0190)", () => {
  it("gives no role, to its predicate or its subject", () => {
    const roles: LanguageDeclaration["roles"] = [{ rel: "nsubj", role: "agent" }];
    const byt = { id: "lexeme:x", pos: "AUX", frame: { nsubj: {}, xcomp: { of: "nsubj" } } } as Lexeme;
    expect(frameRoles({ roles }, byt)).toEqual([{ rel: "nsubj" }, { rel: "xcomp" }]);
  });
});

describe("which of two nouns is the subject (ADR 0190, #472)", () => {
  const sk = language("sk");

  it("is the name on either side, the other said of it, else the first", () => {
    expect(heads(sk, "*marta,nom.sg *byť,pres,3sg *poľka,nom.sg")).toEqual(["1 nsubj", "3 xcomp"]);
    expect(heads(sk, "*poľka,nom.sg *byť,pres,3sg *marta,nom.sg")).toEqual(["1 xcomp", "3 nsubj"]);
    expect(heads(sk, "*marta,nom.sg *byť,pres,3sg *lucka,nom.sg")).toEqual(["1 nsubj", "3 xcomp"]);
  });

  it("reads bar's definite article, never a possessive or an indefinite, and hoaßn's predicate is a name", () => {
    const bar = language("bar");
    expect(heads(bar, "*mei,ms,nom *bruader,sg,nom *sein,pres,3sg *der,ms,nom *hannes,sg,nom").filter((r) => /nsubj|xcomp/u.test(r))).toEqual(["2 xcomp", "5 nsubj"]);
    expect(heads(bar, "*mei,ms,nom *bruader,sg,nom *sein,pres,3sg *der,ms,nom *freind,sg,nom").filter((r) => /nsubj|xcomp/u.test(r))).toEqual(["2 xcomp", "5 nsubj"]);
    expect(heads(bar, "*mei,fs,nom *freindin,sg,nom *hoaßn,pres,3sg *giulia,sg,nom").filter((r) => /nsubj|xcomp/u.test(r))).toEqual(["2 nsubj", "4 xcomp"]);
  });

  it("is unsettled where both stand on one side, or a conjunction stands between", () => {
    expect(heads(sk, "*byť,pres,3sg *marta,nom.sg *poľka,nom.sg")).toEqual(["2?", "3?"]);
    expect(heads(sk, "*marta,nom.sg *byť,pres,3sg a *poľka,nom.sg")).toEqual(["1?", "4?"]);
  });

  it("is no word that has its own word of comparison, which leaves the other the subject, in either order", () => {
    // Lucka je ako Samko, Lucka is like Samko: Samko is what she is compared with (#560), neither subject nor predicate.
    expect(heads(sk, "*lucka,nom.sg *byť,pres,3sg ako>4:case *samko,nom.sg")).toEqual(["1 nsubj"]);
    expect(heads(sk, "ako>2:case *samko,nom.sg *byť,pres,3sg *lucka,nom.sg")).toEqual(["4 nsubj"]);
  });

  it("is unsettled where the language states no predication, or its verb no frame", () => {
    const { predication: _, ...rest } = sk.declared;
    expect(heads(language("sk", () => rest as LanguageDeclaration), "*marta,nom.sg *byť,pres,3sg *poľka,nom.sg")).toEqual(["1?", "3?"]);
    expect(heads(sk, "*lucka,nom.sg *piť,pres,3sg *samko,nom.sg")).toEqual(["1?", "3?"]);
  });

  it("reads grc's names, then its article, in any order, and leaves two names alone", () => {
    const grc = language("grc");
    expect(heads(grc, "*ho,masc,nom.sg *pais,masc,nom.sg *hellen,nom.sg *eimi,pres,3sg").filter((r) => /nsubj|xcomp/u.test(r))).toEqual(["2 nsubj", "3 xcomp"]);
    expect(heads(grc, "*xanthippe,nom.sg *ho,fem,nom.sg *gyne,nom.sg *eimi,pres,3sg").filter((r) => /nsubj|xcomp/u.test(r))).toEqual(["1 nsubj", "3 xcomp"]);
    expect(heads(grc, "*theos,nom.sg *eimi,pres,3sg *ho,masc,nom.sg *asklepios,nom.sg")).toEqual(["1 xcomp", "4 nsubj"]);
    expect(heads(grc, "*sokrates,nom.sg *eimi,pres,3sg *kriton,nom.sg")).toEqual(["1?", "3?"]);
  });
});
