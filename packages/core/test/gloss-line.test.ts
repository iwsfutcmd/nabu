/**
 * The Leipzig line (ADR 0164): a bound lexeme's gloss label from the shared table (packages/katantra/languages/gloss-labels.yaml), a
 * language's overrides and its own label (`glossLabel`); a realised word parted as its orthography spells it
 * (`segmentSpelling`, the realiser's `morphs`); and the line a tapped word shows (`leipzigLine`) from a bundle.
 */
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { GlossLabels, LanguageDeclaration, TaggedText } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { labelParts, leipzigLine } from "../src/lesson/index.ts";
import { compileSpeller, glossLabel, segmentSpelling, type Speller } from "../src/lexicon/index.ts";
import { loadCourse } from "./learner-fixtures.ts";
import { readProfile } from "../scripts/read-profile.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const read = <T>(path: string): T => parse(readFileSync(join(ROOT, path), "utf8")) as T;
const table = read<GlossLabels>("packages/katantra/languages/gloss-labels.yaml");
const grc = read<LanguageDeclaration>("packages/katantra/languages/grc/language.yaml");

const label = (lexeme: Parameters<typeof glossLabel>[1], overrides?: Parameters<typeof glossLabel>[2]): string | undefined => {
  const made = glossLabel(table, lexeme, overrides);
  if (!made.ok) throw new Error(made.error.value);
  return made.value;
};

describe("glossLabel (ADR 0164)", () => {
  it("labels a lexeme's values in the table's order, finite and indicative left out beside another", () => {
    expect(label({ realises: { Mood: "Ind", Tense: "Pres", VerbForm: "Fin" } })).toBe("PRS");
    expect(label({ realises: { Mood: "Ind", Tense: "Imp", VerbForm: "Fin" } })).toBe("PST.IPFV");
    expect(label({ realises: { Mood: "Sub", Tense: "Imp", VerbForm: "Fin" } })).toBe("PST.IPFV.SBJV");
    expect(label({ realises: { Aspect: "Perf", Tense: "Past", Mood: "Ind", VerbForm: "Fin" } })).toBe("PST.PFV");
    expect(label({ realises: { Gender: "Fem", Number: "Sing", Tense: "Past", VerbForm: "Part" } })).toBe("PST.PTCP.SG.F");
  });

  it("keeps an unmarked value that is a lexeme's only one (apc b-: IND)", () => {
    expect(label({ realises: { Mood: "Ind" } })).toBe("IND");
  });

  it("runs person and number together, gender after them", () => {
    expect(label({ realises: { Aspect: "Perf", Person: "3", Gender: "Masc", Number: "Sing" } })).toBe("PFV.3SG.M");
    expect(label({ realises: { Aspect: "Imp", Person: "3" } })).toBe("IPFV.3");
  });

  it("writes a layer's values, then the layer, a formal person with them", () => {
    expect(label({ realises: { "Person[psor]": "3", "Gender[psor]": "Fem", "Number[psor]": "Sing", Definite: "Cons" } })).toBe("CONS.3SG.F.POSS");
    expect(label({ realises: { "Person[psor]": "2", Polite: "Form" } })).toBe("2.FORM.POSS");
    expect(label({ realises: { "Person[obj]": "1", "Number[obj]": "Plur" } })).toBe("1PL.OBJ");
  });

  it("joins the values of a syncretic case by /", () => {
    expect(label({ realises: { Case: "Acc,Nom,Voc", Number: "Sing" } })).toBe("NOM/ACC/VOC.SG");
  });

  it("labels a bound lexeme that brings nothing by its own features the table names, else not at all", () => {
    expect(label({ feats: { Case: "Dat", Number: "Sing", Person: "1", PronType: "Prs" } })).toBe("DAT.1SG");
    expect(label({ feats: { Gender: "Masc", Number: "Sing", Person: "3", Poss: "Yes", PronType: "Prs" } })).toBe("3SG.M.POSS");
    expect(label({ feats: { PartType: "Int" } })).toBe("Q");
    expect(label({ feats: { PronType: "Dem" } })).toBeUndefined();
    expect(label({})).toBeUndefined();
  });

  it("puts a lexeme's own label first", () => {
    expect(label({ feats: { Number: "Sing", Person: "1" }, label: "COP" })).toBe("COP.1SG");
    expect(label({ label: "EZ" })).toBe("EZ");
  });

  it("takes a language's override where UD's value means the other thing (grc's perfect)", () => {
    expect(label({ realises: { Aspect: "Perf", Mood: "Ind", VerbForm: "Fin" } })).toBe("PFV");
    expect(label({ realises: { Aspect: "Perf", Mood: "Ind", VerbForm: "Fin" } }, grc.glossLabels)).toBe("PRF");
  });

  it("labels several values together where a language says so (grc's aorist)", () => {
    expect(label({ realises: { Aspect: "Perf", Mood: "Ind", Tense: "Past", VerbForm: "Fin" } }, grc.glossLabels)).toBe("AOR");
    expect(label({ realises: { Aspect: "Perf", Mood: "Sub", Tense: "Past", VerbForm: "Fin" } }, grc.glossLabels)).toBe("AOR.SBJV");
    expect(label({ realises: { Aspect: "Perf", Tense: "Past" } }, grc.glossLabels)).toBe("AOR");
  });

  it("names a value the table has no row for", () => {
    const made = glossLabel(table, { realises: { Clusivity: "In" } });
    expect(made.ok ? made.value : made.error.value).toBe("Clusivity=In");
  });

  it("gives no two values of the table one label", () => {
    const labels = table.labels.map((r) => r.label);
    expect(new Set(labels).size).toBe(labels.length - 1);
    // The one shared label is the participle's: apc's Aspect=Part is its departure for the same thing.
    expect(table.labels.filter((r) => r.label === "PTCP").map((r) => r.value)).toEqual(["Aspect=Part", "VerbForm=Part"]);
  });

  it("parts a label into its abbreviations, each with its name's key", () => {
    expect(labelParts("3SG.F.POSS")).toEqual([
      { abbr: "3", key: "gloss.abbr.3" },
      { abbr: "SG", key: "gloss.abbr.sg" },
      { sign: "." },
      { abbr: "F", key: "gloss.abbr.f" },
      { sign: "." },
      { abbr: "POSS", key: "gloss.abbr.poss" },
    ]);
    expect(labelParts("NOM/ACC")).toEqual([{ abbr: "NOM", key: "gloss.abbr.nom" }, { sign: "/" }, { abbr: "ACC", key: "gloss.abbr.acc" }]);
  });
});

describe("segmentSpelling (ADR 0164)", () => {
  const speller = (lang: string, profile: string, layer?: string): Speller => {
    const notation = read<LanguageDeclaration>(`packages/katantra/languages/${lang}/language.yaml`).notation;
    if (notation === undefined) throw new Error(`${lang} declares no notation`);
    const made = compileSpeller(readProfile(profile.replace(".", "/")), notation, layer);
    if (!made.ok) throw new Error(made.error.join("; "));
    return made.value;
  };

  it("parts a word where each run of pieces spells the start of what is written", () => {
    expect(segmentSpelling(speller("es", "es-Latn.standard"), "habl+aba", "hablaba")).toEqual(["habl", "aba"]);
  });

  it("spells each run of pieces with its boundaries (chg's ه and ZWNJ after a final -a only before one)", () => {
    expect(segmentSpelling(speller("chg", "chg-Arab.standard"), "qaṣaba+si+ni", "قصبه\u200cسینی")).toEqual(["قصبه\u200c", "سی", "نی"]);
  });

  it("compares letters without their marks, and cuts at a character's edge (a shadda stays on its letter)", () => {
    expect(segmentSpelling(speller("apc", "apc-Arab.standard"), "بَدِّ+ي", "بدّي")).toEqual(["بدّ", "ي"]);
  });

  it("does not part a word whose pieces spell otherwise where they meet", () => {
    // Arabizi spells the stem's last vowel one way inside the word and another at its end (esme, esmi).
    expect(segmentSpelling(speller("apc", "apc-Latn.arabizi"), "اِسْمِ+ي", "esmi")).toBeUndefined();
  });

  it("takes a run's last letter in the shape the word writes it in, where the orthography shapes letters by position", () => {
    // מִמֶּ spelled alone ends in ם; inside מִמֶּנּוּ the same letter is מ (hbo-Hebr's final-letter `map`).
    expect(segmentSpelling(speller("hbo", "hbo-Hebr.tiberian"), "מִמֶּ\u05AB+נּוּ", "מִמֶּנּוּ")).toEqual(["מִמֶּ", "נּוּ"]);
    expect(segmentSpelling(speller("hbo", "hbo-Hebr.tiberian"), "הִנֵּ\u05AB+נִי", "הִנֵּנִי")).toEqual(["הִנֵּ", "נִי"]);
  });

  it("reads a run in any of its free spellings (a long vowel's letter left out)", () => {
    // The lexical אֲדוֹן writes ô's vav; the Codex's אֲדֹנִי leaves it out (hbo-Hebr's `defective` alternative).
    expect(segmentSpelling(speller("hbo", "hbo-Hebr.tiberian"), "אֲדוֹןִ֫+י", "אֲדֹנִי")).toEqual(["אֲדֹנִ", "י"]);
  });

  it("gives a piece that a free spelling writes as a mark alone no letters", () => {
    // The plural's -û written defectively, the qibbuts on the stem's last letter: the piece writes nothing here.
    expect(segmentSpelling(speller("hbo", "hbo-Hebr.tiberian"), "תְ+מִית+וּ֫+הוּ", "תְּמִיתֻהוּ")).toEqual(["תְּ", "מִיתֻ", "", "הוּ"]);
    expect(segmentSpelling(speller("hbo", "hbo-Hebr.tiberian"), "יְ+נַחֲמ+וּ֫+נִי", "יְנַחֲמֻנִי")).toEqual(["יְ", "נַחֲמֻ", "", "נִי"]);
  });

  it("gives a word of one piece whole", () => {
    expect(segmentSpelling(speller("es", "es-Latn.standard"), "casa", "casa")).toEqual(["casa"]);
  });
});

describe("leipzigLine (ADR 0164)", () => {
  const es = loadCourse("es");
  const sentence = es.units.flatMap((u) => u.sentences).find((s) => Object.values(s.forms).some((f) => f.text.tokens.some((t) => t.surface === "hablaba")));
  const text = sentence === undefined ? undefined : Object.values(sentence.forms)[0]?.text;

  it("glosses each piece of a word, a zero with the ending that says it", () => {
    expect(text).toBeDefined();
    if (text === undefined) return;
    const at = text.tokens.findIndex((t) => t.surface === "hablaba");
    const line = leipzigLine(es, text, at);
    expect(line?.whole).toBeUndefined();
    expect(line?.cells.map((c) => c.text?.tokens.map((t) => t.surface).join("") ?? "∅")).toEqual(["habl", "aba"]);
    expect(line?.cells.map((c) => c.gloss.map((g) => ("label" in g ? g.label : g.meaning.tokens.map((t) => t.surface).join(""))).join("."))).toEqual(["to speak", "PST.IPFV.SG"]);
  });

  it("fuses a lexeme a stored form writes into that form's piece, never a ∅ (mr आहेस, होतास, करतेस)", () => {
    const mr = loadCourse("mr");
    /** Every text of the course's units, sentences and stories alike. */
    const texts = (o: unknown): TaggedText[] =>
      typeof o !== "object" || o === null ? [] : "tokens" in o && "lang" in o ? [o as TaggedText] : Object.values(o).flatMap(texts);
    const all = mr.units.flatMap(texts);
    /** The line of the course's first token written so, of lexeme `of` where given (कर alone or in काम करणे). */
    const lineOf = (surface: string, of?: string): readonly string[] | undefined => {
      const is = (k: TaggedText["tokens"][number]): boolean => k.surface === surface && (of === undefined || (k.lexemes ?? []).some((l) => l.lexeme === of));
      const text = all.find((t) => t.tokens.some(is));
      if (text === undefined) return undefined;
      const line = leipzigLine(mr, text, text.tokens.findIndex(is));
      return line?.cells.map((c) => `${c.text?.tokens.map((t) => t.surface).join("") ?? "∅"} ${c.gloss.map((g) => ("label" in g ? g.label : g.meaning.tokens.map((t) => t.surface).join(""))).join(".")}`);
    };
    expect(lineOf("आहेस")).toEqual(["आहेस to be.PRS.2SG"]);
    expect(lineOf("होतास")).toEqual(["होता to be.PST", "स M.2SG"]);
    expect(lineOf("करतेस", "lexeme:kar")).toEqual(["कर to do, to make", "ते PRS.F", "स 2SG"]);
    // A phrase's word (ADR 0170: काम करणे, kam-kar) is parted as its inflecting word is, the verb glossed by the phrase.
    expect(lineOf("करतेस", "lexeme:kam-kar")).toEqual(["कर to work", "ते PRS.F", "स 2SG"]);
    expect(lineOf("जाईन")).toEqual(["जा to go", "ईन FUT.1SG"]);
    expect(lineOf("मुंबईत")?.[0]).toBe("मुंबई Mumbai.OBL.SG");
  });

  it("gives no line for a word of one lexeme", () => {
    if (text === undefined) return;
    const at = text.tokens.findIndex((t) => t.kind === "lexical" && (t.lexemes?.length ?? 0) === 1 && t.lexemes?.[0]?.merged === undefined && t.morphs === undefined);
    expect(at).toBeGreaterThanOrEqual(0);
    expect(leipzigLine(es, text, at)).toBeUndefined();
  });
});
