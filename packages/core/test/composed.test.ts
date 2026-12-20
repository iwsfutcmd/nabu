/**
 * Sentences composed by the rules (ADR 0171): chg ships them in its bundle, and two cards ask them. A
 * transformation shows the course's sentence and asks it again about another word; a gloss card shows the composed
 * sentence's words by their glosses. Both are graded by the composed sentence's accept set and credit only what the
 * change makes (the transformation) or every word typed (the gloss card). A course that has not switched them on
 * ships none and plans none.
 */
import type { SchemeId } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { askedParts, creditOf } from "../src/learner/credit.ts";
import {
  allSentences,
  COMPOSED,
  composedFrom,
  courseExclusions,
  createGrader,
  gradeExercise,
  isCorrect,
  makeComposeGloss,
  makeTransform,
  onTrack,
  seededRng,
  type MakeContext,
  type Transform,
} from "../src/lesson/index.ts";
import { partIdsOf } from "../src/lesson/lexemes.ts";
import { surfaceOf } from "../src/text/index.ts";
import { loadCourse } from "./learner-fixtures.ts";

const chg = loadCourse("chg", "chg-Arab/standard");

const cards = allSentences(chg).map((s, i) => {
  const ctx = (): MakeContext => ({ course: chg, rng: seededRng(i + 1), introduced: [] });
  return { s, transform: makeTransform(ctx(), s), gloss: makeComposeGloss(ctx(), s) };
});
const transforms = cards.flatMap((c) => (c.transform === undefined ? [] : [c.transform]));
const glosses = cards.flatMap((c) => (c.gloss === undefined ? [] : [c.gloss]));

describe("composed sentences in chg's bundle", () => {
  it("are switched on and shipped beside the sentences they are made from", () => {
    expect(chg.composed).toBe(true);
    const all = allSentences(chg).flatMap((s) => composedFrom(chg, s.id));
    expect(all.length).toBeGreaterThan(400);
    const authored = new Set(allSentences(chg).flatMap((s) => {
      const text = s.forms[chg.orthography]?.text;
      return text === undefined ? [] : [surfaceOf(text)];
    }));
    for (const c of all) {
      const form = c.forms[chg.orthography];
      expect(form, c.id).toBeDefined();
      if (form === undefined) continue;
      expect(authored.has(surfaceOf(form.text)), c.id).toBe(false);
      expect(form.changed.length, c.id).toBeGreaterThan(0);
      expect(c.provenance.status, c.id).toBe("draft");
    }
  });

  it("are left out of every course that has not switched them on", () => {
    // Every course composes now (sk, #86, was the last): chg with composition switched off stands in.
    const { composed: _composed, ...off } = chg;
    const out = courseExclusions(off);
    for (const t of COMPOSED) expect(out.has(t), t).toBe(true);
    for (const t of COMPOSED) expect(courseExclusions(chg).has(t), t).toBe(false);
  });
});

describe("a transformation", () => {
  it("is made of many of chg's sentences", () => {
    expect(transforms.length).toBeGreaterThan(50);
  });

  it("marks the word to change, says what the sentence is now about, and takes the composed sentence", () => {
    const grader = createGrader(chg);
    for (const ex of transforms) {
      expect(ex.prompt.tokens[ex.word], ex.id).toBeDefined();
      expect(surfaceOf(ex.about), ex.id).not.toBe("");
      expect(surfaceOf(ex.prompt), ex.id).not.toBe(surfaceOf(ex.canonical));
      expect(isCorrect(gradeExercise(ex, { tag: "text", text: surfaceOf(ex.canonical) }, grader).verdict), ex.id).toBe(true);
      // The sentence shown again, unchanged, is wrong.
      expect(isCorrect(gradeExercise(ex, { tag: "text", text: surfaceOf(ex.prompt) }, grader).verdict), ex.id).toBe(false);
    }
  });

  it("asks only what the change makes: the changed words' lexemes", () => {
    for (const ex of transforms) {
      const asked = askedParts(ex) ?? [];
      const changed = new Set(ex.changed.flatMap((i) => (ex.canonical.tokens[i] === undefined ? [] : partIdsOf(ex.canonical.tokens[i]))));
      expect(asked.length, ex.id).toBeGreaterThan(0);
      for (const part of asked) {
        expect(changed.has(part), `${ex.id} ${part}`).toBe(true);
        expect(ex.parts, `${ex.id} ${part}`).toContain(part);
      }
      expect(asked, ex.id).toContain(ex.swap.lexeme);
    }
  });
});

describe("a gloss card", () => {
  it("is made of many of chg's sentences, a gloss a word", () => {
    expect(glosses.length).toBeGreaterThan(50);
    for (const ex of glosses) {
      const words = ex.canonical.tokens.filter((t) => t.kind === "lexical" || t.kind === "number").length;
      expect(ex.glosses.length, ex.id).toBe(words);
      for (const word of ex.glosses) expect(word.pieces.length, ex.id).toBeGreaterThan(0);
    }
  });

  it("takes the composed sentence, and credits every word typed right", () => {
    const grader = createGrader(chg);
    for (const ex of glosses.slice(0, 50)) {
      const outcome = gradeExercise(ex, { tag: "text", text: surfaceOf(ex.canonical) }, grader);
      expect(isCorrect(outcome.verdict), ex.id).toBe(true);
      const credits = creditOf(ex, outcome, chg.profiles);
      for (const c of credits) expect(c.status === "right" || c.status === "given", `${ex.id} ${c.part}`).toBe(true);
    }
  });

  it("glosses you to one and you to several apart (sän, siz)", () => {
    const pick = (lexeme: string): Transform | undefined => transforms.find((t) => t.swap.lexeme === lexeme);
    const san = pick("lexeme:san");
    const siz = pick("lexeme:siz");
    expect(san).toBeDefined();
    expect(siz).toBeDefined();
    if (san !== undefined && siz !== undefined) expect(surfaceOf(san.about)).not.toBe(surfaceOf(siz.about));
  });
});

describe("composed sentences in jv's bundle: honour (ADR 0174, the owner's answer 6)", () => {
  const jv = loadCourse("jv", "jv-Latn/pujl");
  // Both tracks: the closed-first track's sentences compose too.
  const composed = [jv, onTrack(jv, "closed-first")].flatMap((view) => allSentences(view).flatMap((s) => composedFrom(view, s.id).map((c) => ({ s, c }))));
  const text = (c: (typeof composed)[number]["c"]): string => (c.forms["jv-Latn/pujl"]?.text.tokens ?? []).map((t) => t.surface).join("");
  const lexemes = (c: (typeof composed)[number]["c"]): readonly string[] => (c.forms["jv-Latn/pujl"]?.text.tokens ?? []).flatMap((t) => partIdsOf(t));

  it("has the verb take its honour from its subject (dhèwèké mangan → panjenengané dhahar)", () => {
    const made = composed.find(({ s, c }) => s.id === "s.cf08.3" && c.swap.lexeme === "lexeme:panjenengane");
    expect(made).toBeDefined();
    if (made === undefined) return;
    expect(text(made.c)).toBe("Saiki panjenengané lagi dhahar.");
    expect(made.c.tags).toEqual([{ register: "ngoko-lugu" }, { register: "ngoko-alus" }]);
  });

  it("tags every one with the levels all its words are said in, and mixes none", () => {
    expect(composed.length).toBeGreaterThan(0);
    for (const { s, c } of composed) {
      // Untagged is every level: only where its source is too (a noun swapped in a line said in all four).
      const levels = (tags: typeof c.tags): unknown[] => (tags ?? []).filter((t) => "register" in t);
      if (levels(c.tags).length === 0) expect(levels(s.tags), c.id).toEqual([]);
      const ids = lexemes(c);
      // A plain "you" beside an honouring word, or a question word swapped, would be a mixed or another line.
      expect(ids.includes("lexeme:kowe") && ids.some((i) => ["lexeme:ngunjuk", "lexeme:kersa", "lexeme:putra", "lexeme:rama"].includes(i))).toBe(false);
      expect(["lexeme:apa", "lexeme:sapa", "lexeme:punapa", "lexeme:sinten"]).not.toContain(c.swap.lexeme);
    }
  });

  it("puts another noun in a line (lexicalSwaps, #69)", () => {
    // Its levels are those its words are said in (checked above), not its source's tags, which an author may narrow.
    expect(composed.filter(({ c }) => c.swap.kind === "lexical").length).toBeGreaterThan(100);
  });

  it("names the composed sentence's levels on a transformation and a gloss card, not its source's", () => {
    const made = composed.find(({ c }) => JSON.stringify(c.tags) === JSON.stringify([{ register: "krama-lugu" }, { register: "krama-alus" }]));
    expect(made).toBeDefined();
    if (made === undefined) return;
    const ctx = (): MakeContext => ({ course: jv, rng: seededRng(1), introduced: [] });
    const gloss = makeComposeGloss(ctx(), made.s);
    expect(gloss?.registers).toEqual(["krama-lugu", "krama-alus"]);
    const transform = makeTransform(ctx(), made.s);
    if (transform !== undefined) expect(transform.registers).toEqual(["krama-lugu", "krama-alus"]);
  });

  it("keeps the word marks in an aksara accept set, as authored sets do", () => {
    const aksara = loadCourse("jv", "jv-Java/simplified");
    const sets = [aksara, onTrack(aksara, "closed-first")].flatMap((view) => allSentences(view).flatMap((s) => composedFrom(view, s.id))).map((c) => c.forms["jv-Java/simplified"]?.reverse ?? "");
    expect(sets.length).toBeGreaterThan(0);
    expect(sets.every((r) => r.includes("\u200b"))).toBe(true);
  });
});

describe("composed sentences in lzh's bundle: a noun each, no phrase merge (#71)", () => {
  const lzh = loadCourse("lzh", "lzh-Hant/standard");
  const composed = [lzh, onTrack(lzh, "closed-first")].flatMap((view) => allSentences(view).flatMap((s) => composedFrom(view, s.id)));

  it("ships lexical swaps alone: nothing is marked, so no subject is swapped", () => {
    expect(composed.length).toBeGreaterThan(500);
    expect(composed.every((c) => c.swap.kind === "lexical")).toBe(true);
  });

  it("pins every word's three readings, chosen by lexeme as the course's tokens pin them", () => {
    for (const c of composed) {
      for (const t of c.forms["lzh-Hant/standard"]?.text.tokens ?? []) {
        if (t.kind !== "lexical") continue;
        expect(Object.keys(t.readings ?? {}).sort(), `${c.id} ${t.surface}`).toEqual(["baxter", "jyutping", "pinyin"]);
      }
    }
  });
});

describe("composed sentences in tok's bundle: a noun each, in both orthographies (#89)", () => {
  const latin = loadCourse("tok", "tok-Latn/standard");
  const composed = allSentences(latin).flatMap((s) => composedFrom(latin, s.id));

  it("ships lexical swaps alone, each made in sitelen pona too, as the course writes its logographs", () => {
    expect(composed.length).toBeGreaterThan(200);
    expect(composed.every((c) => c.swap.kind === "lexical")).toBe(true);
    const written = new Set(allSentences(latin).flatMap((s) => (s.forms["tok-Qaap/sitelen-pona"]?.text.tokens ?? []).map((t) => t.surface)));
    for (const c of composed) {
      const pona = c.forms["tok-Qaap/sitelen-pona"]?.text.tokens ?? [];
      expect(pona.length, c.id).toBeGreaterThan(0);
      for (const t of pona) if (t.kind === "lexical") expect(written.has(t.surface), `${c.id} ${t.surface}`).toBe(true);
    }
  });
});

describe("composed sentences in mnc's bundle: a noun each, nothing marked (#76)", () => {
  const mnc = loadCourse("mnc", "mnc-Mong/standard");
  const composed = [mnc, onTrack(mnc, "closed-first")].flatMap((view) => allSentences(view).flatMap((s) => composedFrom(view, s.id)));

  it("ships lexical swaps alone, each in the script and in Möllendorff, every script word with its ruby", () => {
    expect(composed.length).toBeGreaterThan(400);
    expect(composed.every((c) => c.swap.kind === "lexical")).toBe(true);
    for (const c of composed) {
      expect(c.forms["mnc-Latn/mollendorff"]?.text.tokens.length, c.id).toBeGreaterThan(0);
      for (const t of c.forms["mnc-Mong/standard"]?.text.tokens ?? []) {
        if (t.kind === "lexical") expect(t.readings?.["mollendorff" as SchemeId], `${c.id} ${t.surface}`).toBeTruthy();
      }
    }
  });
});

describe("composed sentences in hbo's bundle: pointed, each word with its tiberian reading (#65)", () => {
  const hbo = loadCourse("hbo");
  const composed = [hbo, onTrack(hbo, "closed-first")].flatMap((view) => allSentences(view).flatMap((s) => composedFrom(view, s.id)));

  it("ships subject and noun swaps, every word with the reading the course pins on it", () => {
    // About 180 since #298: a word whose first letter the word before chooses (spirant, dagesh
    // conjunctive, וָ) is composed only beside a neighbour the course writes it beside.
    expect(composed.length).toBeGreaterThan(150);
    expect(composed.some((c) => c.swap.kind === "grammatical")).toBe(true);
    expect(composed.some((c) => c.swap.kind === "lexical")).toBe(true);
    for (const c of composed) {
      for (const t of c.forms["hbo-Hebr/tiberian"]?.text.tokens ?? []) {
        if (t.kind === "lexical") expect(t.readings?.["tiberian" as SchemeId], `${c.id} ${t.surface}`).toBeTruthy();
      }
    }
  });
});
