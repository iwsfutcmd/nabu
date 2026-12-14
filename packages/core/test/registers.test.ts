/**
 * The speech levels a prompt into the target names (ADR 0175): a sentence's register tags, where its course teaches
 * several registers and the sentence is not right in every one (untagged: right in all). Only cards whose answer
 * writes the sentence's words carry them; a card that asks a word's reading or marks does not.
 */
import { describe, expect, it } from "vitest";
import { creditOf } from "../src/learner/index.ts";
import { allSentences, createGrader, gradeExercise, lexemeForms, lexemesById, mixedOfLexeme, onTrack, paradigmWords, profileOf, promptLevel, promptRegisters, seededRng, sentenceRegisters, type TranslateType } from "../src/lesson/index.ts";
import type { TaggedText } from "@nabu/schema";
import { surfaceOf } from "../src/text/index.ts";
import { levelCounterparts, makeCharRead, makeLevelChange, makeTranslateType } from "../src/lesson/templates.ts";
import { isCorrect } from "../src/lesson/exercise.ts";
import { loadCourse } from "./learner-fixtures.ts";

const JAVANESE = ["ngoko-lugu", "ngoko-alus", "krama-lugu", "krama-alus"];
const tagged = (...registers: string[]) => ({ tags: registers.map((register) => ({ register })) });

describe("promptLevel (ADR 0175, the owner's answer 2: the level alone first, then situations)", () => {
  const main = loadCourse("jv");
  const closed = onTrack(main, "closed-first");
  const levelOf = (unit: string) => {
    const jv = unit.startsWith("c") ? closed : main;
    const u = jv.units.find((x) => x.id === unit);
    if (u === undefined) throw new Error(unit);
    return u.sentences.filter((s) => promptRegisters(jv.registers, s) !== undefined).map((s) => promptLevel(jv, s));
  };
  const jv = main;

  it("names the level alone in the first units", () => {
    const levels = levelOf("u02");
    expect(levels.length).toBeGreaterThan(10);
    expect(levels.every((l) => l.situation === undefined && (l.registers?.length ?? 0) > 0)).toBe(true);
  });

  it("names a situation or the level, by the sentence, in the middle units, and a situation later", () => {
    const mixed = levelOf("u06");
    const named = mixed.filter((l) => l.situation !== undefined).length;
    expect(named).toBeGreaterThan(mixed.length / 4);
    expect(named).toBeLessThan((mixed.length * 3) / 4);
    expect(levelOf("u11").every((l) => l.situation !== undefined)).toBe(true);
  });

  it("names a situation that calls for a level the sentence is right in, the same on every call", () => {
    const by = new Map((jv.situations ?? []).map((x) => [x.id, x.register]));
    for (const unit of ["u06", "u11", "cf02", "cf07", "cv04"])
      for (const l of levelOf(unit)) if (l.situation !== undefined) expect(l.registers).toContain(by.get(l.situation));
    const u = jv.units.find((x) => x.id === "u11")?.sentences.find((s) => promptRegisters(jv.registers, s) !== undefined);
    if (u === undefined) throw new Error("u11");
    expect(promptLevel(jv, u)).toEqual(promptLevel(jv, u));
  });

  it("takes every situation the course names somewhere", () => {
    const seen = new Set(["u06", "u07", "u08", "u09", "u10", "u11", "u12"].flatMap((u) => levelOf(u).flatMap((l) => (l.situation === undefined ? [] : [l.situation]))));
    expect([...seen].sort()).toEqual((jv.situations ?? []).map((x) => x.id).sort());
  });
});

describe("promptRegisters", () => {
  it("names a sentence's levels in the order its course lists them", () => {
    expect(promptRegisters(JAVANESE, tagged("krama-alus", "ngoko-alus"))).toEqual(["ngoko-alus", "krama-alus"]);
  });

  it("names none where the sentence is right in every level, or says nothing", () => {
    expect(promptRegisters(JAVANESE, tagged(...JAVANESE))).toBeUndefined();
    expect(promptRegisters(JAVANESE, tagged())).toBeUndefined();
  });

  it("names none in a course of one register, or none", () => {
    expect(promptRegisters(["colloquial"], tagged("colloquial"))).toBeUndefined();
    expect(promptRegisters(undefined, tagged("formal"))).toBeUndefined();
  });

  it("leaves out a register the course does not teach", () => {
    expect(promptRegisters(JAVANESE, tagged("krama-madya", "krama-lugu"))).toEqual(["krama-lugu"]);
  });
});

describe("Javanese cards into the target (ADR 0175)", () => {
  const course = loadCourse("jv", "jv-Latn/pujl");
  const sentences = allSentences(course).filter((s) => s.production);

  it("teaches four levels, and tags most sentences with some of them", () => {
    expect(course.registers).toEqual(JAVANESE);
    const some = sentences.filter((s) => promptRegisters(course.registers, s) !== undefined);
    expect(some.length).toBeGreaterThan(sentences.length / 2);
  });

  it("carry the sentence's levels on a typed translation, and none on a reading card", () => {
    let named = 0;
    for (const [i, s] of sentences.entries()) {
      const ctx = { course, rng: seededRng(i), introduced: s.parts };
      const typed = makeTranslateType(ctx, s);
      const levels = promptRegisters(course.registers, s);
      expect(typed?.registers, s.id).toEqual(levels);
      if (levels !== undefined) {
        named++;
        expect(levels.every((r) => sentenceRegisters(s).includes(r)), s.id).toBe(true);
      }
      const reading = makeCharRead(ctx, s);
      expect(reading === undefined || !("registers" in reading), s.id).toBe(true);
    }
    expect(named).toBeGreaterThan(0);
  });
});

describe("a word's forms, made only of lexemes said in a level in common (ADR 0175)", () => {
  const course = loadCourse("jv", "jv-Latn/pujl");
  const byId = lexemesById(course);
  const row = (id: string) => byId.get(id)?.paradigm?.["jv-Latn/pujl"];

  it("give a krama noun the krama definite, and no ngoko possessive or definite", () => {
    // Cells: my, your, the. Krama says "my fish" apart (ulam kula); -ku, -mu and -é are ngoko, -ipun krama.
    expect(byId.get("lexeme:ulam")?.feats?.["Polite"]).toBe("Form");
    expect(row("lexeme:ulam")).toEqual([null, null, "ulamipun"]);
    expect(row("lexeme:omah")).toEqual(["omahku", "omahmu", "omahé"]);
    expect(row("lexeme:buku")).toEqual(["bukuku", "bukumu", "bukuné"]);
    // Krama inggil is said in every level (of someone spoken about), in ngoko with the ngoko endings.
    expect(row("lexeme:soca")).toEqual(["socaku", "socamu", "socané"]);
  });

  it("give a krama verb the krama passive, and no ngoko one", () => {
    // Cells: a verb of no voice doubled (tura-turu), its command (turua) and its irrealis; the active, doubled
    // (moca-maca), its command and its irrealis; the passive, formal (ka-), literary (-in-), its command, by accident
    // (ke-), by me, by you. The commands and the irrealis are ngoko alone (Horne § 19.10: krama says mangga with the
    // passive), and so are dak- and kok- (krama's passive by a person is the bare verb, kula waos, which the passive's
    // cell shows as dipunwaos). maos doubles not: dwilingga salin swara is its verb's own (maca's).
    expect(row("lexeme:maos")).toEqual([null, null, null, "maos", null, null, null, "dipunwaos", "kawaos", "winaos", null, "kewaos", null, null]);
    expect(row("lexeme:maca")).toEqual([null, null, null, "maca", "moca-maca", "macaa", "macaa", "diwaca", "kawaca", "winaca", "wacanen", "kewaca", "dakwaca", "kokwaca"]);
    expect(row("lexeme:turu")).toEqual(["tura-turu", "turua", "turua", null, null, null, null, null, null, null, null, null, null, null]);
  });

  it.each(["jv-Latn/pujl", "jv-Java/simplified"])("show no form said in no level among a tapped word's forms, though grading knows it, in %s", (orth) => {
    // ulamé, diwaos, dipunwaca: a learner mixing levels builds them (the bundle lexeme's `mixed`); nothing shows them.
    const view = loadCourse("jv", orth);
    const known = paradigmWords(view.lexicon, orth, (text) => [text]);
    const mixed = view.lexicon.lexemes.flatMap((lexeme) => mixedOfLexeme(lexeme, orth).map((f) => ({ lexeme, word: f.spelling })));
    expect(mixed.map((m) => m.word)).toContain(orth === "jv-Latn/pujl" ? "ulamé" : "ꦲꦸꦭꦩ꧀ꦩꦺ");
    for (const { lexeme, word } of mixed) {
      expect(known.some((k) => k.key === word && k.lexeme === lexeme.id), `${lexeme.id}: ${word} graded`).toBe(true);
      const shown = (lexemeForms(view, lexeme.id, orth)?.rows ?? []).flatMap((r) => r.texts.map((t) => surfaceOf(t)));
      expect(shown, `${lexeme.id}: ${word} shown`).not.toContain(word);
    }
  });
});

describe.each(["jv-Latn/pujl", "jv-Java/simplified"])("a word of another speech level typed for the one asked, in %s (ADR 0175)", (ORTH) => {
  const course = loadCourse("jv", ORTH);
  const grader = createGrader(course);
  const byId = lexemesById(course);
  const krama = new Set(["krama-lugu", "krama-alus"]);
  // A word the course writes alone, by its lexeme: how a learner would type its counterpart.
  const written = new Map<string, string>();
  for (const s of allSentences(course))
    for (const t of s.forms[ORTH]?.text.tokens ?? []) {
      const only = t.lexemes?.length === 1 ? t.lexemes[0] : undefined;
      if (only !== undefined && only.merged === undefined && !written.has(only.lexeme)) written.set(only.lexeme, t.surface.toLocaleLowerCase("jv"));
    }
  const ngokoOf = (lexeme: string): string | undefined => {
    const concept = byId.get(lexeme)?.concept;
    if (concept === undefined) return undefined;
    const other = course.lexicon.lexemes.find((l) => l.concept === concept && l.feats?.["Polite"] === "Infm" && written.has(l.id));
    return other === undefined ? undefined : written.get(other.id);
  };
  // A sentence said only in krama, one of whose words is krama with a ngoko counterpart the course writes: the sentence
  // typed with the counterpart in its place (aksara Jawa run together, as its words are written; ADR 0174).
  const found = allSentences(course).flatMap((s) => {
    const form = s.forms[ORTH];
    const levels = sentenceRegisters(s);
    if (!s.production || form?.reverse === undefined || levels.length === 0 || !levels.every((r) => krama.has(r))) return [];
    const first = form.text.tokens.findIndex((t) => t.kind === "lexical");
    return form.text.tokens.flatMap((t, i) => {
      const only = t.lexemes?.length === 1 ? t.lexemes[0] : undefined;
      // Not the sentence's first word, whose capital the counterpart would need.
      if (only === undefined || only.merged !== undefined || byId.get(only.lexeme)?.feats?.["Polite"] !== "Form" || i === first) return [];
      const ngoko = ngokoOf(only.lexeme);
      if (ngoko === undefined) return [];
      return [{ s, form, word: t.surface, ngoko, typed: form.text.tokens.map((u, j) => (j === i ? ngoko : u.surface)).join("") }];
    });
  });

  // A word as grading compares it: aksara Jawa's ZWNJ after a pangkon (KAJ) changes no letter.
  const normalized = (word: string): string => profileOf(course, ORTH).normalize(word);

  it("is the scope label, never another word: WRONG, the pair named", () => {
    expect(found.length).toBeGreaterThan(0);
    for (const { s, form, word, ngoko, typed } of found) {
      const ex: TranslateType = { template: "translate-type.l1-l2", id: `translate-type.l1-l2:${s.id}`, item: s.id, parts: s.parts, orthography: ORTH, prompt: s.translations[course.supportKey]?.text ?? form.text, accept: form.reverse ?? "", canonical: form.text };
      expect(typed, s.id).not.toBe(surfaceOf(form.text));
      const outcome = gradeExercise(ex, { tag: "text", text: typed }, grader);
      // WRONG_WORD where the counterpart is a slip away (banget for sanget): the slip explains the miss, and it is
      // never the judge's; scope all the same.
      expect(["WRONG", "WRONG_WORD"], `${s.id}: ${typed}`).toContain(outcome.verdict);
      expect(outcome.labels, `${s.id}: ${typed}`).toContain("scope");
      expect(outcome.labels, `${s.id}: ${typed}`).not.toContain("lexical");
      // The pair is the word and its counterpart, each whole: in aksara too, though no space sets them apart.
      const paired = outcome.alignment?.some((a) => (a.op === "substitute" || a.op === "match") && a.expected === normalized(word) && a.actual === normalized(ngoko));
      expect(paired, `${s.id}: ${word} → ${ngoko}`).toBe(true);
    }
  });
});

describe.each(["jv-Latn/pujl", "jv-Java/simplified"])("a form made with another speech level's affix, typed for the one asked, in %s (ADR 0175)", (ORTH) => {
  const course = loadCourse("jv", ORTH);
  const grader = createGrader(course);
  const byId = lexemesById(course);
  const krama = new Set(["krama-lugu", "krama-alus"]);
  const definite = course.lexicon.cells?.["NOUN"]?.indexOf("Definite=Def") ?? -1;
  // A krama sentence's noun said in every level, made definite with krama's -ipun: typed with the definite its
  // paradigm lists, ngoko's (kopiné for kopinipun), the sentence's other words as they are.
  const found = allSentences(course).flatMap((s) => {
    const form = s.forms[ORTH];
    const levels = sentenceRegisters(s);
    if (!s.production || form?.reverse === undefined || levels.length === 0 || !levels.every((r) => krama.has(r))) return [];
    const first = form.text.tokens.findIndex((t) => t.kind === "lexical");
    return form.text.tokens.flatMap((t, i) => {
      const only = t.lexemes?.length === 1 ? t.lexemes[0] : undefined;
      const base = only === undefined ? undefined : byId.get(only.lexeme);
      if (only === undefined || base === undefined || i === first || base.feats?.["Polite"] !== undefined || only.merged?.join() !== "lexeme:ipun") return [];
      const ngoko = base.paradigm?.[ORTH]?.[definite];
      const typed = typeof ngoko === "string" ? ngoko : ngoko?.[0];
      if (typed === undefined || typed === null) return [];
      return [{ s, form, base: base.id, typed: form.text.tokens.map((u, j) => (j === i ? typed : u.surface)).join("") }];
    });
  });

  it("is the scope label, and misses the affix alone: the noun is right", () => {
    expect(found.length).toBeGreaterThan(0);
    for (const { s, form, base, typed } of found) {
      const ex: TranslateType = { template: "translate-type.l1-l2", id: `translate-type.l1-l2:${s.id}`, item: s.id, parts: s.parts, orthography: ORTH, prompt: s.translations[course.supportKey]?.text ?? form.text, accept: form.reverse ?? "", canonical: form.text };
      const outcome = gradeExercise(ex, { tag: "text", text: typed }, grader);
      expect(outcome.labels, `${s.id}: ${typed}`).toContain("scope");
      expect(outcome.labels, `${s.id}: ${typed}`).not.toContain("lexical");
      const credits = new Map(creditOf(ex, outcome, new Map([[ORTH, profileOf(course, ORTH)]]), byId).map((c) => [c.part, c.status]));
      if (credits.has(base)) expect(credits.get(base), `${s.id}: ${base}`).toBe("right");
      if (credits.has("lexeme:ipun")) expect(credits.get("lexeme:ipun"), `${s.id}: -ipun`).toBe("wrong");
    }
  });
});

describe.each(["jv-Latn/pujl", "jv-Java/simplified"])("a form said in no speech level, typed for the one asked, in %s (ADR 0175)", (ORTH) => {
  const course = loadCourse("jv", ORTH);
  const grader = createGrader(course);
  const byId = lexemesById(course);
  const concept = (lexeme: string): string | undefined => byId.get(lexeme)?.concept;
  // A word of a sentence made with one affix of a level (ulamipun: krama ulam, krama -ipun; diwaca: ngoko di-), typed as
  // its lexeme's form said in no level that its counterpart affix makes (ulamé; dipunwaca): a lexeme's `mixed`.
  const found = allSentences(course).flatMap((s) => {
    const form = s.forms[ORTH];
    if (!s.production || form?.reverse === undefined) return [];
    const first = form.text.tokens.findIndex((t) => t.kind === "lexical");
    return form.text.tokens.flatMap((t, i) => {
      const only = t.lexemes?.length === 1 ? t.lexemes[0] : undefined;
      const affix = only?.merged?.length === 1 ? only.merged[0] : undefined;
      const base = only === undefined ? undefined : byId.get(only.lexeme);
      if (affix === undefined || base?.mixed === undefined || i === first || concept(affix) === undefined) return [];
      return Object.values(base.mixed).flatMap((made) => {
        const other = made.merged.length === 1 ? made.merged[0] : undefined;
        const spelled = made.forms[ORTH];
        const typed = typeof spelled === "string" ? spelled : spelled?.[0];
        if (other === undefined || other === affix || concept(other) !== concept(affix) || typed === undefined || typed === null) return [];
        return [{ s, form, base, affix, typed: form.text.tokens.map((u, j) => (j === i ? typed : u.surface)).join("") }];
      });
    });
  });

  it("is known as the word's own form, and graded the scope label: the base right, the affix missed", () => {
    // Bases of a level (ulam, griya, omah, maos) as well as words said in every level: none of these forms is made by
    // the merge, so grading knows them only from the bundle.
    expect(found.some((f) => f.base.feats?.["Polite"] !== undefined)).toBe(true);
    for (const { s, form, base, affix, typed } of found) {
      const ex: TranslateType = { template: "translate-type.l1-l2", id: `translate-type.l1-l2:${s.id}`, item: s.id, parts: s.parts, orthography: ORTH, prompt: s.translations[course.supportKey]?.text ?? form.text, accept: form.reverse ?? "", canonical: form.text };
      const outcome = gradeExercise(ex, { tag: "text", text: typed }, grader);
      expect(outcome.labels, `${s.id}: ${typed}`).toContain("scope");
      expect(outcome.labels, `${s.id}: ${typed}`).not.toContain("lexical");
      expect(outcome.labels, `${s.id}: ${typed}`).not.toContain("phonemic");
      const credits = new Map(creditOf(ex, outcome, new Map([[ORTH, profileOf(course, ORTH)]]), byId).map((c) => [c.part, c.status]));
      if (credits.has(base.id)) expect(credits.get(base.id), `${s.id}: ${base.id}`).toBe("right");
      if (credits.has(affix)) expect(credits.get(affix), `${s.id}: ${affix}`).toBe("wrong");
    }
  });
});

describe("aksara Jawa typed as its words are written, run together (ADR 0174)", () => {
  const ORTH = "jv-Java/simplified";
  const course = loadCourse("jv", ORTH);
  const grader = createGrader(course);
  const { normalize } = profileOf(course, ORTH);
  const sentences = allSentences(course).filter((s) => s.production && s.forms[ORTH]?.reverse !== undefined);
  const exercise = (s: (typeof sentences)[number]): TranslateType => {
    const form = s.forms[ORTH];
    if (form?.reverse === undefined) throw new Error(s.id);
    return { template: "translate-type.l1-l2", id: `translate-type.l1-l2:${s.id}`, item: s.id, parts: s.parts, orthography: ORTH, prompt: s.translations[course.supportKey]?.text ?? form.text, accept: form.reverse, canonical: form.text };
  };

  it("is right run together, as the course shows it, or with a space between each word", () => {
    expect(sentences.length).toBeGreaterThan(500);
    for (const s of sentences) {
      const ex = exercise(s);
      for (const text of [surfaceOf(ex.canonical), ex.canonical.tokens.map((t) => t.surface).join(" ")]) {
        expect(gradeExercise(ex, { tag: "text", text }, grader).verdict, `${s.id}: ${text}`).toBe("CORRECT");
      }
    }
  });

  it("is a slip where one code point of a long word is left out, never another word", () => {
    let tried = 0;
    for (const s of sentences) {
      const ex = exercise(s);
      const tokens = ex.canonical.tokens;
      // The sentence's longest word, its last code point left out (a final cecak, pangkon or vowel sign).
      const length = (t: (typeof tokens)[number] | undefined): number => (t?.kind === "lexical" ? Array.from(normalize(t.surface)).length : 0);
      const at = tokens.reduce((best, t, i) => (length(t) > length(tokens[best]) ? i : best), 0);
      const word = Array.from(normalize(tokens[at]?.surface ?? ""));
      if (word.length < 7) continue;
      const short = word.slice(0, -1).join("");
      const typed = tokens.map((t, i) => (i === at ? short : t.surface)).join("");
      const outcome = gradeExercise(ex, { tag: "text", text: typed }, grader);
      // A word the course also writes is another word, rightly (the lexicon); any other is a slip.
      if (outcome.verdict === "WRONG_WORD") continue;
      tried++;
      expect(outcome.verdict, `${s.id}: ${typed}`).toBe("CORRECT_WITH_TYPO");
      expect(outcome.labels, `${s.id}: ${typed}`).toEqual(["slip"]);
    }
    expect(tried).toBeGreaterThan(100);
  });
});

describe("level-change (ADR 0175, the owner's answer 3)", () => {
  const course = loadCourse("jv", "jv-Latn/pujl");
  const formOf = (x: { readonly forms: Readonly<Record<string, { readonly text: TaggedText }>> }): TaggedText => {
    const form = x.forms["jv-Latn/pujl"];
    if (form === undefined) throw new Error("no jv-Latn form");
    return form.text;
  };
  const grader = createGrader(course);

  it("shows a sentence in another level, the same meaning, and asks the words that level writes otherwise", () => {
    const s = allSentences(course).find((x) => surfaceOf(formOf(x)) === "Aku arep ngombé kopi.");
    expect(s).toBeDefined();
    if (s === undefined) return;
    const others = levelCounterparts(course, s);
    expect(others.map((o) => surfaceOf(formOf(o)))).toEqual(["Kula badhé ngombé kopi."]);
    const other = others[0];
    if (other === undefined) return;
    const ex = makeLevelChange({ course, rng: seededRng(1), introduced: other.parts }, other);
    expect(ex).toBeDefined();
    if (ex === undefined) return;
    expect(ex.from).toBe(s.id);
    expect(surfaceOf(ex.prompt)).toBe("Aku arep ngombé kopi.");
    expect(ex.fromRegisters).toEqual(["ngoko-lugu", "ngoko-alus"]);
    expect(ex.registers).toEqual(["krama-lugu", "krama-alus"]);
    // Kula and badhé: ngombé and kopi are the same in both.
    expect(ex.changed.map((i) => ex.canonical.tokens[i]?.surface)).toEqual(["Kula", "badhé"]);
    expect(isCorrect(gradeExercise(ex, { tag: "text", text: "Kula badhé ngombé kopi." }, grader).verdict)).toBe(true);
    // Said back in the level shown, it is wrong: the words of that level are another level's.
    expect(isCorrect(gradeExercise(ex, { tag: "text", text: "Aku arep ngombé kopi." }, grader).verdict)).toBe(false);
    // Only the words that change are credited.
    const outcome = gradeExercise(ex, { tag: "text", text: "Kula badhé ngombé kopi." }, grader);
    const credits = creditOf(ex, outcome, new Map([["jv-Latn/pujl", profileOf(course, "jv-Latn/pujl")]]), lexemesById(course));
    const asked = credits.filter((c) => c.status === "right").map((c) => c.part);
    expect(asked).toContain("lexeme:kula");
    expect(asked).not.toContain("lexeme:kopi");
  });

  it("is made only where the course teaches levels, of a sentence with a counterpart", () => {
    const es = loadCourse("es");
    expect(allSentences(es).every((s, i) => makeLevelChange({ course: es, rng: seededRng(i), introduced: s.parts }, s) === undefined)).toBe(true);
    const made = allSentences(course).filter((s, i) => makeLevelChange({ course, rng: seededRng(i), introduced: s.parts }, s) !== undefined);
    expect(made.length).toBeGreaterThan(300);
  });
});
