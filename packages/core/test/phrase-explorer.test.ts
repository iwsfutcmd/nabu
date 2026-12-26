/**
 * The phrase explorer (debug mode): words joined by their relations put through the one merge across words
 * (`realisePhrase`, packages/katantra/languages/arb's `phrase`), each realised and spelled as the rules explorer realises a token, the
 * phrase spelled whole; a request kept in an address.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import {
  decodePhrase,
  encodePhrase,
  explorePhrase,
  lexiconCourse,
  phraseDeclared,
  phraseRelations,
  rulesExplorer,
  type LexiconSource,
  type RulesExplorer,
} from "../src/lesson/index.ts";
import { readProfile } from "../scripts/read-profile.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const read = (path: string): unknown => parse(readFileSync(resolve(ROOT, path), "utf8")) as unknown;
const numberingSystems = JSON.parse(readFileSync(resolve(ROOT, "packages/i18n/src/generated/numbering-systems.json"), "utf8")) as Record<string, string>;
const SOURCE = {
  lexemes: read("packages/katantra/languages/arb/lexemes.yaml"),
  language: read("packages/katantra/languages/arb/language.yaml"),
  profiles: {
    "arb-Arab/standard": readProfile("arb-Arab/standard"),
    "en-Latn/standard": readProfile("en-Latn/standard"),
  },
} as LexiconSource;

let made: RulesExplorer | undefined;
const arb = (): RulesExplorer => {
  if (made !== undefined) return made;
  const course = lexiconCourse(SOURCE, { language: "arb", support: "en-Latn/standard", numberingSystems });
  if (!course.ok) throw new Error(JSON.stringify(course.error));
  made = rulesExplorer(course.value, SOURCE);
  return made;
};

const surface = (t: { tokens: readonly { surface: string }[] } | undefined): string => (t?.tokens ?? []).map((x) => x.surface).join("");
const vocalized = (r: ReturnType<typeof explorePhrase>): string => (r.ok ? surface(r.spellings.find((s) => s.layer === "vocalized")?.spelling) : "");

describe("explorePhrase", () => {
  it("knows the relations each part of speech merges by", () => {
    const x = arb();
    expect(phraseDeclared(x)).toBe(true);
    const byId = (id: string) => x.lexemes.find((l) => l.row.id.id === id);
    expect(phraseRelations(x, byId("lexeme:jadid"))).toEqual(["amod"]);
    expect(phraseRelations(x, byId("lexeme:kitab"))).toEqual(["nmod:poss"]);
  });

  it("merges an adjective onto its noun's phrase, its lexemes added, and spells the phrase whole", () => {
    const request = decodePhrase(encodePhrase(decodePhrase("w=al,*kitab,sing,nom jadid>1:amod")));
    expect(request.words[1]).toEqual({ base: "lexeme:jadid", before: [], after: [], head: 1, rel: "amod" });
    const r = explorePhrase(arb(), request);
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    const adjective = r.words[1];
    // Its second host: the first is a plural that names no person (deflected agreement).
    expect(adjective?.host).toBe(1);
    expect(adjective?.added.length).toBeGreaterThan(0);
    expect(adjective?.agrees.map((d) => `${d.feature}=${d.value}:${d.by}`)).toContain("Definite=Def:agrees");
    expect(adjective?.result.ok).toBe(true);
    // Each word opens alone in the rules explorer as it is written in the phrase.
    expect([...(adjective?.request.before ?? []), ...(adjective?.request.after ?? [])].map((a) => a.lexeme)).toEqual(expect.arrayContaining([...(adjective?.added ?? [])]));
    expect(vocalized(r)).toBe("اَلْكِتَابُ اَلْجَدِيدُ");
  });

  it("says where a phrase fails: an owner with no construct to merge onto", () => {
    const r = explorePhrase(arb(), decodePhrase("w=al,*kitab,sing,nom rajul>1:nmod:poss"));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.error.n).toBe(2);
    expect(r.error.kind).toBe("attach");
  });

  it("keeps a request in its address", () => {
    const request = decodePhrase("w=*kitab,sing,nom,cons rajul>1:nmod:poss&o=blocking");
    expect(request.blocking).toBe(false);
    expect(decodePhrase(encodePhrase(request))).toEqual(request);
    expect(decodePhrase("")).toEqual({ words: [], blocking: true });
  });
});
