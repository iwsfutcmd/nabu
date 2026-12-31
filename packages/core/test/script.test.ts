/**
 * Script tracks (ADR 0088): alphabet nodes become sessions of their own, with letters and words,
 * beside the path and never gating it. The Greek alphabet of the grc course.
 */
import { describe, expect, it } from "vitest";
import type { LearnerEvent } from "@nabu/schema";
import { cardKey, emptyLearnerState, pathOf, plan, replay, scriptPathOf } from "../src/learner/index.ts";
import { reviewed } from "../src/learner/state.ts";
import { createGrader } from "../src/lesson/course.ts";
import type { Exercise, Response } from "../src/lesson/exercise.ts";
import { lessonNodes } from "../src/lesson/nodes.ts";
import { responseOf } from "../src/lesson/player.ts";
import { SCRIPT_TEMPLATES, scriptNodes } from "../src/lesson/script.ts";
import { gradeExercise, SENTENCE_TEMPLATES } from "../src/lesson/templates.ts";
import { courseGlossary } from "../src/story/story.ts";
import { surfaceOf } from "../src/text/index.ts";
import { eventFactory, loadCourse, manifestOf } from "./learner-fixtures.ts";

const grc = loadCourse("grc");
const NOW = "2026-03-01T09:00:00.000Z";

const right = (ex: Exercise): Response => {
  switch (ex.template) {
    case "letter-read":
    case "word-read":
      return { tag: "choice", index: ex.answer };
    case "letter-pairs":
      return { tag: "pairs", mistakes: 0 };
    case "word-write":
      return { tag: "tiles", order: ex.solution };
    default:
      throw new Error(`not a script template: ${ex.template}`);
  }
};

describe("script track: the Greek alphabet (grc)", () => {
  const track = scriptNodes(grc);

  it("has eight alphabet nodes, apart from the path", () => {
    expect(track.map((n) => n.node.id)).toEqual([
      "grc.abc.letters-1",
      "grc.abc.letters-2",
      "grc.abc.letters-3",
      "grc.abc.letters-4",
      "grc.abc.letters-5",
      "grc.abc.letters-6",
      "grc.abc.diphthongs",
      "grc.abc.breathings",
    ]);
    const lessons = new Set(lessonNodes(grc).map((n) => n.node.id));
    for (const n of track) expect(lessons.has(n.node.id)).toBe(false);
  });

  it("spells words in Latin letters as the scheme does", () => {
    const first = track[0]?.node.alphabet;
    expect(first?.letters.map((l) => [surfaceOf(l.text), surfaceOf(l.latin)])).toEqual([
      ["α", "a"],
      ["ε", "e"],
      ["ι", "i"],
      ["ο", "o"],
      ["τ", "t"],
      ["ν", "n"],
    ]);
    const words = track.flatMap((n) => n.node.alphabet.lexemes);
    const latin = new Map(words.map((w) => [surfaceOf(w.text), surfaceOf(w.latin)]));
    expect(latin.get("Σωκράτης")).toBe("Sōkratēs");
    expect(latin.get("ὁδός")).toBe("hodos");
    expect(latin.get("πρῴ")).toBe("prōi");
  });

  it("plans each node from its letters and words, presents every new letter, and grades its own answers right", () => {
    const grader = createGrader(grc);
    const factory = eventFactory(grc, "test");
    const events: LearnerEvent[] = [];
    let state = emptyLearnerState();
    for (const [i, n] of track.entries()) {
      const session = plan(grc, state, { mode: "lesson", node: n.node.id }, { now: NOW, seed: 3 + i });
      expect(session.exercises.length).toBeGreaterThan(5);
      for (const ex of session.exercises) {
        expect(SCRIPT_TEMPLATES.has(ex.template)).toBe(true);
        expect(gradeExercise(ex, right(ex), grader).verdict).toBe("CORRECT");
      }
      const presented = new Set(session.exercises.flatMap((ex) => ex.parts));
      for (const part of n.node.introduces) expect(presented, `${n.node.id}: ${part}`).toContain(part);
      // Words are read before they are written.
      const firstWrite = session.exercises.findIndex((ex) => ex.template === "word-write");
      if (firstWrite >= 0) expect(session.exercises.slice(0, firstWrite).some((ex) => ex.template !== "word-write")).toBe(true);
      // Played through, every answer right: the next node builds on these letters.
      factory.session();
      events.push(factory.started("lesson", n.node.id, session.exercises.length));
      for (const ex of session.exercises) events.push(factory.answer(ex, true, 1));
      events.push(factory.completed("lesson", n.node.id, { exercises: session.exercises.length, correctFirstTry: session.exercises.length, retries: 0 }));
      state = replay(events);
    }
  });

  it("offers only letters and words taught by then", () => {
    for (const [i, n] of track.entries()) {
      const allowed = new Set(track.slice(0, i + 1).flatMap((t) => [...t.node.alphabet.letters, ...t.node.alphabet.lexemes]).map((x) => surfaceOf(x.latin)));
      const session = plan(grc, emptyLearnerState(), { mode: "lesson", node: n.node.id }, { now: NOW, seed: 11 });
      for (const ex of session.exercises) {
        if (ex.template === "letter-read" || ex.template === "word-read") for (const o of ex.options) expect(allowed).toContain(surfaceOf(o));
      }
    }
  });

  it("is a row of its own: the first node is open, the rest wait for it, and the path does not wait for the row", () => {
    const row = scriptPathOf(grc, emptyLearnerState());
    expect(row[0]?.status).toBe("available");
    expect(row.slice(1).every((n) => n.status === "locked")).toBe(true);
    expect(pathOf(grc, emptyLearnerState())[0]?.status).toBe("available");
  });

  it("submits a letter-pairs card once every pair is matched, as a match-pairs card", () => {
    const grader = createGrader(grc);
    const node = track[0];
    if (node === undefined) throw new Error("no alphabet node");
    const pairs = plan(grc, emptyLearnerState(), { mode: "lesson", node: node.node.id }, { now: NOW, seed: 5 }).exercises.find((ex) => ex.template === "letter-pairs");
    if (pairs?.template !== "letter-pairs") throw new Error("no letter-pairs card");
    const all = pairs.left.map((_, i) => i);
    expect(responseOf(pairs, { tag: "pairs", matched: all.slice(1), mistakes: 0 })).toBeUndefined();
    const response = responseOf(pairs, { tag: "pairs", matched: all, mistakes: 0 });
    expect(response).toEqual({ tag: "pairs", mistakes: 0 });
    expect(gradeExercise(pairs, response as Response, grader).verdict).toBe("CORRECT");
  });

  it("keeps letters out of the glossary and the sentence templates", () => {
    expect(courseGlossary(grc).compiled.entries.some((e) => e.id.startsWith("grapheme:"))).toBe(false);
    for (const t of SCRIPT_TEMPLATES) expect(SENTENCE_TEMPLATES[t]).toBeUndefined();
  });
});

/**
 * Chaghatay's Arabic alphabet (ADR 0128, 0133): a word is asked as its Schluessel reading, a letter as
 * its own form in his transliteration, and the row is there only for learners of the Arabic.
 */
describe("script track: the Arabic alphabet of Chaghatay (chg)", () => {
  const chg = loadCourse("chg", "chg-Arab/standard");
  const track = scriptNodes(chg);

  it("has eight alphabet nodes in the Arabic script, the course's one orthography", () => {
    expect(track.map((n) => n.node.id)).toHaveLength(8);
    expect(track.every((n) => n.node.alphabet.orthography === "chg-Arab/standard")).toBe(true);
    expect(manifestOf("chg").orthographies).toEqual(["chg-Arab/standard"]);
  });

  it("spells letters and words in Schluessel's transliteration, as the course pins them", () => {
    const first = track[0]?.node.alphabet;
    expect(first?.letters.map((l) => [surfaceOf(l.text), surfaceOf(l.latin)])).toContainEqual(["ب", "b"]);
    // The Latin side is tagged with the transliteration's own profile, which the course does not teach.
    expect(first?.letters.every((l) => l.latin.orthography === "chg-Latn/schluessel")).toBe(true);
    const latin = new Map(track.flatMap((n) => n.node.alphabet.lexemes).map((w) => [surfaceOf(w.text), surfaceOf(w.latin)]));
    expect(latin.get("نان")).toBe("nan");
    expect(latin.get("چای")).toBe("čay");
  });

  it("plans each node from its letters and words, presents every new letter, and grades its own answers right", () => {
    const grader = createGrader(chg);
    const factory = eventFactory(chg, "test");
    const events: LearnerEvent[] = [];
    let state = emptyLearnerState();
    for (const [i, n] of track.entries()) {
      const session = plan(chg, state, { mode: "lesson", node: n.node.id }, { now: NOW, seed: 3 + i });
      expect(session.exercises.length).toBeGreaterThan(3);
      for (const ex of session.exercises) {
        expect(SCRIPT_TEMPLATES.has(ex.template)).toBe(true);
        expect(gradeExercise(ex, right(ex), grader).verdict).toBe("CORRECT");
      }
      const presented = new Set(session.exercises.flatMap((ex) => ex.parts));
      for (const part of n.node.introduces) expect(presented, `${n.node.id}: ${part}`).toContain(part);
      factory.session();
      events.push(factory.started("lesson", n.node.id, session.exercises.length));
      for (const ex of session.exercises) events.push(factory.answer(ex, true, 1));
      events.push(factory.completed("lesson", n.node.id, { exercises: session.exercises.length, correctFirstTry: session.exercises.length, retries: 0 }));
      state = replay(events);
    }
  });
});

/**
 * Aksara Jawa (ADR 0174): the carakan with its signs, then the pasangan. A pasangan is a letter of its
 * own (the profile's `scriptTrack.subjoins`): a word with ꦩ꧀ꦧ needs pasangan ba, never ba, and the
 * pangkon before it is no sign of the word. A sign in two parts is found whole (ꦺ…ꦴ, o, is not ꦺ, é).
 */
describe("script track: aksara Jawa (jv)", () => {
  const jv = loadCourse("jv", "jv-Java/simplified");
  const track = scriptNodes(jv);
  const words = new Map(track.flatMap((n) => n.node.alphabet.lexemes).map((w) => [surfaceOf(w.text), w]));
  const wordOf = (word: string) => {
    const found = words.get(word);
    if (found === undefined) throw new Error(`no word ${word} on the track`);
    return found;
  };
  const lettersOf = (word: string): readonly string[] => wordOf(word).letters;

  it("has eleven alphabet nodes in aksara: four of the 22 pasangan, each taught on a bare ꦏ, then the swara", () => {
    expect(track.map((n) => n.node.id)).toEqual([
      "jv.abc.letters-1",
      "jv.abc.letters-2",
      "jv.abc.letters-3",
      "jv.abc.letters-4",
      "jv.abc.signs",
      "jv.abc.joined",
      "jv.abc.pasangan-1",
      "jv.abc.pasangan-2",
      "jv.abc.pasangan-3",
      "jv.abc.pasangan-4",
      "jv.abc.swara",
    ]);
    expect(track.every((n) => n.node.alphabet.orthography === "jv-Java/simplified")).toBe(true);
    const pasangan = track.slice(6, 10).flatMap((n) => n.node.alphabet.letters);
    expect(pasangan).toHaveLength(22);
    expect(pasangan.every((l) => surfaceOf(l.text).startsWith("ꦏ꧀"))).toBe(true);
    expect(pasangan.map((l) => [surfaceOf(l.text), surfaceOf(l.latin)])).toContainEqual(["ꦏ꧀ꦧ", "k-ba"]);
    // The Latin side is the course's own Latin orthography, PUJL.
    expect(pasangan.every((l) => l.latin.orthography === "jv-Latn/pujl")).toBe(true);
  });

  it("asks a word as its PUJL spelling and credits the pasangan it writes, never the letter", () => {
    expect(surfaceOf(wordOf("ꦱꦩ꧀ꦥꦸꦤ꧀").latin)).toBe("sampun");
    // sampun: pasangan pa after ma, and a pangkon of its own at the end.
    expect(lettersOf("ꦱꦩ꧀ꦥꦸꦤ꧀")).toEqual(expect.arrayContaining(["grapheme:ma", "grapheme:pasangan-pa", "grapheme:pangkon"]));
    expect(lettersOf("ꦱꦩ꧀ꦥꦸꦤ꧀")).not.toContain("grapheme:pa");
    // mbekta: both pangkons stand for pasangan, so the word shows none.
    expect(lettersOf("ꦲꦩ꧀ꦧꦼꦏ꧀ꦠ")).toEqual(expect.arrayContaining(["grapheme:pasangan-ba", "grapheme:pasangan-ta"]));
    expect(lettersOf("ꦲꦩ꧀ꦧꦼꦏ꧀ꦠ")).not.toContain("grapheme:pangkon");
    expect(lettersOf("ꦲꦩ꧀ꦧꦼꦏ꧀ꦠ")).not.toContain("grapheme:ba");
  });

  it("asks a pasangan among pasangan, never among plain letters it would stand out from (P2)", () => {
    // ICU reads ꦏ꧀ꦧ as one grapheme cluster, as long as ꦧ: only the node's own letters keep k-ba among its kind.
    for (const n of track.slice(6, 10)) {
      for (const seed of [1, 2, 3, 4, 5]) {
        const session = plan(jv, emptyLearnerState(), { mode: "lesson", node: n.node.id }, { now: NOW, seed });
        for (const ex of session.exercises) {
          if (ex.template !== "letter-read") continue;
          expect(ex.options.map(surfaceOf).every((o) => o.startsWith("k-")), `${n.node.id}: ${ex.options.map(surfaceOf).join(" ")}`).toBe(true);
        }
      }
    }
  });

  it("finds a sign in two parts whole: wong has the taling tarung, tèh the taling", () => {
    expect(lettersOf("ꦮꦺꦴꦁ")).toContain("grapheme:taling-tarung");
    expect(lettersOf("ꦮꦺꦴꦁ")).not.toContain("grapheme:taling");
    expect(lettersOf("ꦠꦺꦃ")).toContain("grapheme:taling");
    expect(lettersOf("ꦠꦺꦃ")).not.toContain("grapheme:taling-tarung");
  });

  it("plans each node from its letters and words, presents every new letter, and grades its own answers right", () => {
    const grader = createGrader(jv);
    const factory = eventFactory(jv, "test");
    const events: LearnerEvent[] = [];
    let state = emptyLearnerState();
    for (const [i, n] of track.entries()) {
      const session = plan(jv, state, { mode: "lesson", node: n.node.id }, { now: NOW, seed: 3 + i });
      expect(session.exercises.length).toBeGreaterThan(3);
      for (const ex of session.exercises) {
        expect(SCRIPT_TEMPLATES.has(ex.template)).toBe(true);
        expect(gradeExercise(ex, right(ex), grader).verdict).toBe("CORRECT");
      }
      const presented = new Set(session.exercises.flatMap((ex) => ex.parts));
      for (const part of n.node.introduces) expect(presented, `${n.node.id}: ${part}`).toContain(part);
      factory.session();
      events.push(factory.started("lesson", n.node.id, session.exercises.length));
      for (const ex of session.exercises) events.push(factory.answer(ex, true, 1));
      events.push(factory.completed("lesson", n.node.id, { exercises: session.exercises.length, correctFirstTry: session.exercises.length, retries: 0 }));
      state = replay(events);
    }
  });

  it("offers only letters and words taught by then", () => {
    for (const [i, n] of track.entries()) {
      const allowed = new Set(track.slice(0, i + 1).flatMap((t) => [...t.node.alphabet.letters, ...t.node.alphabet.lexemes]).map((x) => surfaceOf(x.latin)));
      const session = plan(jv, emptyLearnerState(), { mode: "lesson", node: n.node.id }, { now: NOW, seed: 11 });
      for (const ex of session.exercises) {
        if (ex.template === "letter-read" || ex.template === "word-read") for (const o of ex.options) expect(allowed).toContain(surfaceOf(o));
      }
    }
  });
});

describe("practising the script by itself (ADR 0199)", () => {
  const now = "2026-12-31T09:00:00.000Z";
  for (const id of ["grc", "chg", "jv", "mr"])
    it(`${id}: letters and words of the nodes done, and nothing else`, () => {
      const course = loadCourse(id);
      const track = scriptNodes(course);
      const done = track.slice(0, 3);
      const state = { ...emptyLearnerState(), completedNodes: done.map((n) => n.node.id) };
      const items = new Set(done.flatMap((n) => [...n.node.alphabet.letters, ...n.node.alphabet.lexemes]).map((i) => i.id));
      const made = plan(course, state, { mode: "script" }, { now, seed: 5 });
      expect(made.exercises.length).toBeGreaterThanOrEqual(8);
      expect(new Set(made.exercises.map((ex) => ex.id)).size).toBe(made.exercises.length);
      expect(made.predictions).toHaveLength(made.exercises.length);
      for (const ex of made.exercises) {
        expect(SCRIPT_TEMPLATES.has(ex.template), ex.id).toBe(true);
        expect(items.has(ex.item), ex.id).toBe(true);
      }
      expect(made).toEqual(plan(course, state, { mode: "script" }, { now, seed: 5 }));
      expect(plan(course, emptyLearnerState(), { mode: "script" }, { now, seed: 5 }).exercises).toEqual([]);
    });

  it("asks the letters known least first", () => {
    const course = loadCourse("grc");
    const track = scriptNodes(course).slice(0, 3);
    const letters = track.flatMap((n) => n.node.alphabet.letters);
    const card = (at: string) => reviewed(reviewed(undefined, true, at), true, at);
    const weak = letters.slice(0, 4);
    const known = letters.filter((l) => !weak.includes(l) && !l.letters.some((x) => weak.some((w) => w.letters.includes(x))));
    const cards = Object.fromEntries(known.flatMap((l) => l.letters).map((part) => [cardKey(part, "read-script", course.orthography), card("2026-12-30T09:00:00.000Z")]));
    const made = plan(course, { ...emptyLearnerState(), completedNodes: track.map((n) => n.node.id), cards }, { mode: "script" }, { now, seed: 5 });
    expect(new Set(made.exercises.filter((ex) => ex.template === "letter-read").map((ex) => ex.item))).toEqual(new Set(weak.map((l) => l.id)));
  });
});
