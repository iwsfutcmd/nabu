/**
 * What a miss is (ADR 0148): the grade's labels in the order of grading, the verdict as a view of
 * them, credit per label, and a sound read off a scheme's pinned readings (`sound: {from: reading}`).
 * The conformance vectors (conformance/grade.json, grade/labels/…) pin the labels across profiles;
 * these tests pin what the vectors cannot: the course's own lexemes, the credit and the event.
 */
import type { BundleLexeme, OrthographyProfile, ReadingScheme } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { creditOf } from "../src/learner/credit.ts";
import { exerciseRefOf, learnerEventOf } from "../src/learner/events.ts";
import { allSentences, createGrader, gradeExercise, lexemesById, profileOf, seededRng, spellingsIn, type CourseView, type Outcome, type TranslateType } from "../src/lesson/index.ts";
import { baseOf } from "../src/lesson/lexemes.ts";
import { makeTranslateType } from "../src/lesson/templates.ts";
import { compileAcceptSet, grade, lexiconKey, MISS_LABELS, type GradeOptions } from "../src/match/grade.ts";
import { compileProfile, type CompiledProfile } from "../src/profile/compile.ts";
import { compareByReading } from "../src/project/by-reading.ts";
import { compileReadingProjection } from "katantra";
import { surfaceOf } from "../src/text/index.ts";
import { loadCourse } from "./learner-fixtures.ts";

const es = loadCourse("es");
const esGrader = createGrader(es);

const typed = (course: CourseView, id: string): TranslateType => {
  const s = allSentences(course).find((x) => x.id === id);
  const ex = s === undefined ? undefined : makeTranslateType({ course, rng: seededRng(1), introduced: [] }, s);
  if (ex === undefined) throw new Error(`${id} has no translate-type card`);
  return ex;
};

const answer = (ex: TranslateType, text: string): Outcome => gradeExercise(ex, { tag: "text", text }, esGrader);

describe("the order of grading, on the es course's own lexemes", () => {
  const graded = (accept: string, text: string) => esGrader.grade("es-Latn/standard", accept, text);

  it("asks the slip before the sound: nesa is a slip alone, accepted", () => {
    expect(graded("La mesa es grande.", "La nesa es grande")).toMatchObject({ verdict: "CORRECT_WITH_TYPO", labels: ["slip"] });
  });

  it("never lets the same sound pass as a slip: bolber for volver", () => {
    const g = graded("Quiero volver.", "Quiero bolber");
    expect(g).toMatchObject({ verdict: "WRONG_WORD", labels: ["orthographic"], correspondences: ["es-Latn/standard:b"] });
    expect(g.alignment[1]).toMatchObject({ op: "match", kind: "typo", labels: ["orthographic"] });
  });

  it("decides whose form by lexeme: esta is another lexeme of the course, está another form of estar's", () => {
    const words = spellingsIn(es, "es-Latn/standard");
    const profile = profileOf(es, "es-Latn/standard");
    const formsOf = (w: string) => words.lexemes.get(lexiconKey(profile, w)) ?? [];
    // A word's own forms; a regularised one (estar built by the regular rule, ADR 0145) is known apart.
    const lexemes = (w: string): readonly string[] => [...new Set(formsOf(w).filter((f) => f.regularised !== true).map((f) => f.lexeme))];
    expect(lexemes("está")).toContain("lexeme:estar");
    expect(lexemes("esta")).not.toContain("lexeme:estar");
    expect(formsOf("esta").some((f) => f.lexeme === "lexeme:estar" && f.regularised === true)).toBe(true);
    expect(graded("Mami está aquí.", "Mami esta aquí")).toMatchObject({ verdict: "WRONG_WORD", labels: ["lexical", "phonemic"], notes: ["accent-word"] });
    expect(graded("Mami está aquí.", "Mami están aquí")).toMatchObject({ verdict: "WRONG", labels: ["grammatical", "phonemic"] });
  });

  it("lists the labels worst first, each once", () => {
    const g = graded("¿Cómo está usted?", "Como esta usted");
    expect(g.labels).toEqual(MISS_LABELS.filter((l) => g.labels.includes(l)));
    expect(new Set(g.labels).size).toBe(g.labels.length);
  });
});

describe("the verdict is a view of the labels", () => {
  const options: GradeOptions = {};
  const fa = profileOf(loadCourse("fa"), "fa-Arab/standard");
  const set = (profile: CompiledProfile, accept: string) => {
    const s = compileAcceptSet(accept, profile);
    if (!s.ok) throw new Error("accept set");
    return s.value;
  };
  it("no label: the policies' verdict; a slip alone: a typo, accepted", () => {
    expect(grade(set(fa, "کتاب\u200Cها روی میز هستند"), "کتاب ها روی میز هستند", options)).toMatchObject({ verdict: "CORRECT", labels: [] });
    expect(grade(set(fa, "کتاب\u200Cها روی میز هستند"), "کتاب\u200Cها روی میز هستمد", options)).toMatchObject({ verdict: "CORRECT_WITH_TYPO", labels: ["slip"] });
  });
  it("the same sound explains a miss: WRONG_WORD, not the judge's; another sound does not: WRONG", () => {
    expect(grade(set(fa, "صد"), "سد", options)).toMatchObject({ verdict: "WRONG_WORD", labels: ["orthographic"] });
    expect(grade(set(fa, "کتاب"), "کتب", options)).toMatchObject({ verdict: "WRONG", labels: ["phonemic"] });
  });
  it("order is no explanation: WRONG", () => {
    expect(grade(set(fa, "کتاب\u200Cها روی میز هستند"), "روی میز کتاب\u200Cها هستند", options)).toMatchObject({ verdict: "WRONG", labels: ["order"] });
  });
});

describe("credit follows the labels (ADR 0146, 0148)", () => {
  // Mi casa está en Hialeah.
  const ex = typed(es, "s.u03.2");
  const statusOf = (outcome: Outcome) => {
    const credits = creditOf(ex, outcome, es.profiles, lexemesById(es));
    return (part: string, skill?: string) => credits.find((c) => c.part === part && (skill === undefined || c.skill === skill))?.status;
  };
  const tokenOf = (surface: string) => {
    const t = ex.canonical.tokens.find((x) => x.surface === surface);
    if (t === undefined) throw new Error(surface);
    return t;
  };
  const casa = baseOf(tokenOf("casa"))?.lexeme as string;
  const estar = baseOf(tokenOf("está"))?.lexeme as string;

  it("a slip: right", () => {
    const o = answer(ex, "Mi casa está en Hialeh");
    expect(o.verdict).toBe("CORRECT_WITH_TYPO");
    expect(statusOf(o)(casa)).toBe("right");
  });

  it("orthographic alone: the lexeme right by the card's skill, its spelling missed (write-script)", () => {
    const o = answer(ex, "Mi caza está en Hialeah");
    expect(o.labels).toEqual(["orthographic"]);
    const status = statusOf(o);
    expect(status(casa, "produce")).toBe("right");
    expect(status(casa, "write-script")).toBe("wrong");
    expect(status(estar)).toBe("right");
    // What no word carries follows the answer: only a spelling was missed.
    for (const part of ex.parts.filter((p) => p.startsWith("feature:"))) expect(status(part), part).toBe("right");
  });

  it("grammatical without lexical: the lexeme right, the lexeme merged into it in another's place wrong", () => {
    // es merges lexemes (ADR 0158): está is estar + pres + 3sg, están estar + pres + 3pl.
    const o = answer(ex, "Mi casa están en Hialeah");
    expect(o.labels).toEqual(["grammatical", "phonemic"]);
    const status = statusOf(o);
    expect(status(estar)).toBe("right");
    expect(baseOf(tokenOf("está"))?.merged).toEqual(["lexeme:pres", "lexeme:3sg"]);
    expect(ex.parts).toContain("lexeme:3sg");
    expect(status("lexeme:3sg")).toBe("wrong");
    expect(status("lexeme:pres")).toBe("right");
    expect(status(casa)).toBe("right");
  });

  it("anything else: wrong", () => {
    const o = answer(ex, "Mi casa esta en Hialeah");
    expect(o.labels).toEqual(["lexical", "phonemic"]);
    expect(statusOf(o)(estar)).toBe("wrong");
  });

  it("a right word shows its spelling leftover, where the bundle lists one", () => {
    // The compiler lists casa's (kasa, caza: es-Latn/standard states c and s, z for /s/).
    expect(lexemesById(es).get(casa)?.leftovers?.spelling).toEqual(["es-Latn/standard"]);
    const right = creditOf(ex, answer(ex, "Mi casa está en Hialeah"), es.profiles, lexemesById(es));
    expect(right).toContainEqual({ part: casa, skill: "write-script", status: "right" });
    // A word with no leftover gets no write-script credit: without leftovers, none at all.
    const scripted = new Set(right.filter((c) => c.skill === "write-script").map((c) => c.part));
    for (const part of scripted) expect(lexemesById(es).get(part)?.leftovers?.spelling, part).toContain("es-Latn/standard");
    const none: ReadonlyMap<string, BundleLexeme> = new Map(
      [...lexemesById(es)].map(([id, l]): [string, BundleLexeme] => {
        const { leftovers: _leftovers, ...rest } = l;
        return [id, rest];
      }),
    );
    expect(creditOf(ex, answer(ex, "Mi casa está en Hialeah"), es.profiles, none).some((c) => c.skill === "write-script")).toBe(false);
  });

  it("the answer event carries the labels and correspondences", () => {
    const graded = answer(ex, "Mi caza está en Hialeah");
    const meta = { id: "e1", clientTime: "2026-11-21T10:00:00.000Z", localDate: "2026-11-21", tz: "UTC", device: "d", session: "s", bundle: "b" };
    const e = learnerEventOf(
      { type: "answer_submitted", exercise: exerciseRefOf(ex), response: { tag: "text", text: "Mi caza está en Hialeah" }, outcome: { kind: graded.verdict, notes: graded.notes }, ex, graded },
      es,
      meta,
      { mode: "lesson", seed: 1, planner: "test" },
    );
    expect(e?.type === "answer_submitted" && e.outcome).toMatchObject({ kind: "WRONG_WORD", labels: ["orthographic"], correspondences: ["es-Latn/standard:s"] });
    expect(e?.type === "answer_submitted" && e.outcome.parts).toContainEqual({ part: casa, skill: "write-script", status: "wrong" });
  });
});

describe("a word the accepted answer leaves out is never credited (issue #4)", () => {
  // Yo hablo español, pero escribo sin tildes: '[Yo] hablo español pero [yo] escribo sin (tildes|acentos)'.
  const ex = typed(es, "s.u11.32");
  const produce = (text: string) => {
    const o = answer(ex, text);
    const credits = creditOf(ex, o, es.profiles, lexemesById(es));
    return { verdict: o.verdict, status: (part: string) => credits.find((c) => c.part === part && c.skill === "produce")?.status };
  };

  it("typed, it is credited", () => {
    const { verdict, status } = produce("Yo hablo español pero escribo sin tildes");
    expect(verdict).toBe("CORRECT");
    expect(status("lexeme:yo")).toBe("right");
  });

  it("left out of an answer accepted, it is neither right nor wrong", () => {
    const { verdict, status } = produce("Hablo español pero escribo sin tildes");
    expect(verdict).toBe("CORRECT_ALT");
    expect(status("lexeme:yo")).toBe("given");
    expect(status("lexeme:hablar")).toBe("right");
  });

  it("left out of an answer wrong elsewhere, it is neither right nor wrong", () => {
    const { verdict, status } = produce("Hablo francés pero escribo sin tildes");
    expect(verdict).toBe("WRONG");
    expect(status("lexeme:yo")).toBe("given");
    expect(status("lexeme:español")).toBe("wrong");
    expect(status("lexeme:hablar")).toBe("right");
  });
});

describe("a form built by the regular rule where the lexeme has its own (issue #5, ADR 0145)", () => {
  it("is regularised, never another sound: decido for dicho, hacido for hecho", () => {
    expect(esGrader.grade("es-Latn/standard", "Ya te he dicho que no", "Ya te he decido que no")).toMatchObject({ verdict: "WRONG_WORD", labels: ["regularised"] });
    expect(esGrader.grade("es-Latn/standard", "¿Qué tú has hecho hoy?", "¿Qué tú has hacido hoy?")).toMatchObject({ verdict: "WRONG_WORD", labels: ["regularised"] });
  });

  it("a word that is a real form of some lexeme stays that: esta for está is another word, never estar built regularly", () => {
    expect(lexemesById(es).get("lexeme:estar")?.regularised?.["es-Latn/standard"]).toBeDefined();
    expect(esGrader.grade("es-Latn/standard", "Mami está aquí.", "Mami esta aquí")).toMatchObject({ labels: ["lexical", "phonemic"] });
  });

  it("credits the lexeme shown and the form missed", () => {
    const s = allSentences(es).find((x) => surfaceOf(x.forms["es-Latn/standard"]?.text ?? { tokens: [] } as never).startsWith("¿Qué tú has hecho hoy?"));
    const ex = s === undefined ? undefined : makeTranslateType({ course: es, rng: seededRng(1), introduced: [] }, s);
    if (ex === undefined) throw new Error("es has ¿Qué tú has hecho hoy?");
    const o = answer(ex, "¿Qué tú has hacido hoy?");
    expect(o.labels).toEqual(["regularised"]);
    const hecho = ex.canonical.tokens.find((t) => t.surface === "hecho");
    const base = baseOf(hecho!)?.lexeme as string;
    const credits = creditOf(ex, o, es.profiles, lexemesById(es));
    const status = (part: string) => credits.find((c) => c.part === part && c.skill === "produce")?.status;
    expect(status(base)).toBe("right");
    for (const id of baseOf(hecho!)?.merged ?? []) if (ex.parts.includes(id)) expect(status(id), id).toBe("wrong");
  });
});

describe("a rule of the word left out (ADR 0198)", () => {
  const cardOf = (says: string) => {
    const s = allSentences(es).find((x) => surfaceOf(x.forms["es-Latn/standard"]?.text ?? { tokens: [] } as never).split(/[ ,.?!]/u).includes(says));
    const ex = s === undefined ? undefined : makeTranslateType({ course: es, rng: seededRng(1), introduced: [] }, s);
    if (ex === undefined) throw new Error(`es writes ${says}`);
    return ex;
  };

  it("is an error of the rule, never a typo, and a letter no rule explains still is one", () => {
    const ex = cardOf("tengo");
    const right = surfaceOf(ex.canonical);
    expect(answer(ex, right.replace("tengo", "tieno"))).toMatchObject({ verdict: "WRONG_WORD", labels: ["rule"] });
    expect(answer(ex, right.replace("tengo", "tenggo"))).toMatchObject({ verdict: "CORRECT_WITH_TYPO", labels: ["slip"] });
  });

  it("credits the word shown and its form missed", () => {
    const ex = cardOf("tengo");
    const o = answer(ex, surfaceOf(ex.canonical).replace("tengo", "tieno"));
    const credits = creditOf(ex, o, es.profiles, lexemesById(es));
    const status = (part: string) => credits.find((c) => c.part === part && c.skill === "produce")?.status;
    const tengo = ex.canonical.tokens.find((t) => t.surface === "tengo");
    expect(status(baseOf(tengo!)?.lexeme as string)).toBe("right");
  });
});

describe("a sound read off a scheme's pinned readings (sound: from reading)", () => {
  // A made-up orthography and scheme: k written k or c (fixed), a written or not (fixed), i written i or y (free).
  const scheme = compileReadingProjection({
    id: "toy",
    names: { en: { scheme: "toy" } },
    language: "und",
    of: "und-Latn/toy",
    correspondences: [
      { says: "k", written: ["k", "c"], kind: "fixed" },
      { says: "a", written: ["a", ""], kind: "fixed" },
      { says: "t", written: ["t"], kind: "fixed" },
      { says: "i", written: ["i", "y"], kind: "free", note: "spelling-variant" },
    ],
  } as unknown as ReadingScheme);
  const raw = {
    id: "und-Latn/toy",
    lang: "und-Latn",
    segmentation: { content: "whitespace", runtime: "grapheme" },
    normalize: ["nfc"],
    // The scheme the profile names must be a real one to compile; the grader is handed the toy one.
    sound: { from: "reading", scheme: "schluessel" },
  } as unknown as OrthographyProfile;
  const compiled = compileProfile(raw, { numberingSystems: {}, tables: {}, keyboards: {} });
  if (!compiled.ok) throw new Error(JSON.stringify(compiled.error));
  const profile = { ...compiled.value, unitKind: "token" as const, units: (t: string) => t.split(" ").filter((u) => u !== "") };
  const accept = compileAcceptSet("kati", profile);
  if (!accept.ok) throw new Error("accept set");
  const readings = new Map([[lexiconKey(profile, "kati"), ["kati"]]]);
  const options: GradeOptions = { readings, scheme };

  it("compares by the scheme: the same reading spelled otherwise", () => {
    expect(compareByReading(scheme, ["kati"], "kati", "cati")).toMatchObject({ same: true, free: false, differs: [{ expected: "k", typed: "c", rule: "k", kind: "fixed" }] });
    expect(compareByReading(scheme, ["kati"], "kati", "kty")).toMatchObject({ same: true, free: false });
    expect(compareByReading(scheme, ["kati"], "kati", "katy")).toMatchObject({ same: true, free: true });
    expect(compareByReading(scheme, ["kati"], "kati", "kata")).toMatchObject({ same: false });
  });

  it("grades by it: orthographic for a fixed place, a variant for free ones, phonemic for another sound", () => {
    expect(grade(accept.value, "cati", options)).toMatchObject({ verdict: "WRONG_WORD", labels: ["orthographic"], correspondences: ["und-Latn/toy:k"] });
    expect(grade(accept.value, "kti", options)).toMatchObject({ labels: ["orthographic"], correspondences: ["und-Latn/toy:a"] });
    expect(grade(accept.value, "katy", options)).toMatchObject({ verdict: "CORRECT_VARIANT", labels: [], notes: ["spelling-variant"] });
    expect(grade(accept.value, "kata", options)).toMatchObject({ verdict: "WRONG", labels: ["phonemic"] });
  });

  it("asks no sound of a word with no pinned reading", () => {
    expect(grade(accept.value, "cati", { scheme })).toMatchObject({ verdict: "WRONG", labels: ["lexical"] });
  });
});
