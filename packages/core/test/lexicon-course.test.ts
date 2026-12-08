/**
 * A lexicon no course uses (lexicons/arb, Modern Standard Arabic, ADR 0158) opened as a course view with
 * no units, so the rules explorer can realise and spell with it (debug mode).
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import {
  addable,
  attachable,
  explore,
  EXPLORE_DEFAULTS,
  lexiconCourse,
  rulesExplorer,
  type LexiconSource,
} from "../src/lesson/index.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const read = (path: string): unknown =>
  parse(readFileSync(resolve(ROOT, path), "utf8")) as unknown;
const numberingSystems = JSON.parse(
  readFileSync(
    resolve(ROOT, "packages/i18n/src/generated/numbering-systems.json"),
    "utf8",
  ),
) as Record<string, string>;
const SOURCE = {
  lexemes: read("lexicons/arb/lexemes.yaml"),
  language: read("lexicons/arb/language.yaml"),
  profiles: {
    "arb-Arab/standard": read("profiles/arb-Arab.standard.yaml"),
    "en-Latn/standard": read("profiles/en-Latn.standard.yaml"),
  },
} as LexiconSource;

describe("lexiconCourse", () => {
  it("opens arb's lexicon in its own orthography, with no units, and explores it", () => {
    const course = lexiconCourse(SOURCE, {
      language: "arb",
      support: "en-Latn/standard",
      numberingSystems,
    });
    if (!course.ok) throw new Error(JSON.stringify(course.error));
    expect(course.value.orthography).toBe("arb-Arab/standard");
    expect(course.value.units).toEqual([]);
    const x = rulesExplorer(course.value, SOURCE);
    expect(x.problems).toEqual([]);
    // qāla's jussive, he: yaqul, its long vowel shortened in the closed syllable.
    const r = explore(x, {
      base: "lexeme:qala",
      feats: {},
      before: [{ lexeme: "lexeme:impf-3" }],
      after: [{ lexeme: "lexeme:ms" }, { lexeme: "lexeme:jus" }],
      ...EXPLORE_DEFAULTS,
    });
    if (!r.ok) throw new Error(JSON.stringify(r));
    expect(r.steps.map((s) => `${s.rule}|${s.branch ?? ""}`)).toEqual([
      "rule:arb-shorten|u",
    ]);
    expect(r.spellings.map((s) => s.spelling?.tokens[0]?.surface)).toEqual([
      "يقل",
      "يَقُلْ",
    ]);
  });

  it("places each lexeme on the side its entry says, and refuses it on the other", () => {
    const course = lexiconCourse(SOURCE, {
      language: "arb",
      support: "en-Latn/standard",
      numberingSystems,
    });
    if (!course.ok) throw new Error(JSON.stringify(course.error));
    const x = rulesExplorer(course.value, SOURCE);
    // Every lexeme that merges onto another says where it stands.
    const entries = (
      SOURCE.lexemes as { lexemes: { id: string; on?: { at?: string } }[] }
    ).lexemes;
    expect(
      entries
        .filter((e) => e.on !== undefined && e.on.at === undefined)
        .map((e) => e.id),
    ).toEqual([]);
    const ids = (side: "before" | "after"): readonly string[] =>
      attachable(x, side).map((l) => l.row.id.id);
    expect(ids("before")).toEqual(
      expect.arrayContaining([
        "lexeme:impf-3",
        "lexeme:al",
        "lexeme:wa",
        "lexeme:sa",
      ]),
    );
    expect(ids("before")).not.toContain("lexeme:perf-3ms");
    expect(ids("after")).toEqual(
      expect.arrayContaining([
        "lexeme:perf-3ms",
        "lexeme:imp",
        "lexeme:poss-3ms",
        "lexeme:nom",
      ]),
    );
    expect(ids("after")).not.toContain("lexeme:impf-3");
    // A person prefix written after the verb is no word.
    const wrong = explore(x, {
      base: "lexeme:kataba",
      feats: {},
      before: [],
      after: [
        { lexeme: "lexeme:impf-3" },
        { lexeme: "lexeme:ms" },
        { lexeme: "lexeme:ind" },
      ],
      ...EXPLORE_DEFAULTS,
    });
    expect(wrong.ok).toBe(false);
    expect(JSON.stringify(wrong)).toContain('"at"');
  });

  it("offers what can belong to the word in some completion, whatever was added first", () => {
    const course = lexiconCourse(SOURCE, {
      language: "arb",
      support: "en-Latn/standard",
      numberingSystems,
    });
    if (!course.ok) throw new Error(JSON.stringify(course.error));
    const x = rulesExplorer(course.value, SOURCE);
    const offered = (
      base: string,
      before: string[],
      after: string[],
    ): readonly string[] =>
      addable(x, {
        base: `lexeme:${base}`,
        feats: {},
        before: before.map((l) => ({ lexeme: `lexeme:${l}` })),
        after: after.map((l) => ({ lexeme: `lexeme:${l}` })),
      }).map((l) => l.row.id.id.slice("lexeme:".length));
    // A bare verb: what brings its tense and mood (and voice), and, the order free, what needs a person, a number or a
    // whole word (each belongs to some word on it: yaktubu, yaktubuhu, wa-yaktubu, kātibun); never a noun's plural.
    const bare = offered("kataba", [], []);
    expect(bare).toEqual(
      expect.arrayContaining(["perf-3ms", "impf-3", "imp", "ptcp", "ptcp.pass", "pass", "ms", "ind", "obj-3ms", "wa", "nom"]),
    );
    // Two participles, each a lexeme of its own (the owner, 2026-12-08): no passive onto the active one, none twice.
    expect(offered("kataba", [], ["ptcp"])).not.toContain("pass");
    expect(offered("kataba", [], ["ptcp.pass"])).not.toContain("pass");
    expect(offered("kataba", [], ["pass"])).not.toContain("ptcp");
    expect(bare).not.toContain("pl");
    // ya-: its number endings, its mood and what stands on the whole word; no second tense or person.
    const ya = offered("kataba", ["impf-3"], []);
    expect(ya).toEqual(expect.arrayContaining(["ms", "mpl", "pass", "ind", "obj-3ms"]));
    for (const id of ["perf-3ms", "impf-2", "impf-3", "imp", "ptcp"])
      expect(ya).not.toContain(id);
    // yaktubūna: complete, so its pronoun suffixes and proclitics; no second mood.
    const whole = offered("kataba", ["impf-3"], ["mpl", "ind"]);
    expect(whole).toEqual(expect.arrayContaining(["obj-3ms", "wa", "sa"]));
    for (const id of ["ind", "sub", "ms"]) expect(whole).not.toContain(id);
    // A feminine noun takes no feminine.
    expect(offered("sayyara", [], [])).not.toContain("fem");
    // A possessive suffix brings the construct state itself: onto kitābu, never onto al-kitābu or kitābun.
    expect(offered("kitab", [], ["sing", "nom"])).toEqual(
      expect.arrayContaining(["poss-3ms", "al", "indef", "cons"]),
    );
    expect(offered("kitab", ["al"], ["sing", "nom"])).not.toContain("poss-3ms");
    expect(offered("kitab", [], ["sing", "nom", "indef"])).not.toContain(
      "poss-3ms",
    );
    expect(offered("kitab", [], ["sing", "nom", "poss-3ms"])).not.toContain(
      "cons",
    );
    // Onto a verb only as its participle (on.or): kātibuhu, never kataba with a possessive.
    expect(offered("kataba", [], ["perf-3ms"])).toContain("obj-3ms");
    expect(offered("kataba", [], ["perf-3ms"])).not.toContain("poss-3ms");
    expect(offered("kataba", [], ["ptcp", "masc", "sing", "nom"])).toContain(
      "poss-3ms",
    );
    const written = (...ids: string[]) =>
      explore(x, {
        base: "lexeme:kitab",
        feats: {},
        before: ids
          .filter((i) => i === "al")
          .map((l) => ({ lexeme: `lexeme:${l}` })),
        after: ids
          .filter((i) => i !== "al")
          .map((l) => ({ lexeme: `lexeme:${l}` })),
        ...EXPLORE_DEFAULTS,
      });
    expect(written("sing", "nom", "poss-3ms").ok).toBe(true);
    expect(JSON.stringify(written("al", "sing", "nom", "poss-3ms"))).toContain(
      '"twice"',
    );
    expect(
      JSON.stringify(written("sing", "nom", "cons", "poss-3ms")),
    ).toContain('"twice"');
  });

  it("says so where the language has no orthography among the profiles", () => {
    expect(
      lexiconCourse(
        {
          ...SOURCE,
          profiles: {
            "en-Latn/standard": SOURCE.profiles?.["en-Latn/standard"],
          },
        },
        { language: "arb", support: "en-Latn/standard", numberingSystems },
      ),
    ).toEqual({ ok: false, error: { kind: "no-orthography" } });
  });
});
