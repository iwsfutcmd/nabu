/**
 * A checkpoint (a gate, ADR 0173) as chg's lesson player renders it: its tag, the sentence's meaning or the sentence,
 * the field, and nothing else (no clip, no tappable words); once answered, what it tested and never the answer.
 */
import { createGrader, gateNames, gateSentences, gradeExercise, makeGate, start, step, type Draft, type Exercise, type GateProduce, type GateUnderstand, type PlayerState } from "@nabu/core/lesson";
import { gateIndex } from "@nabu/core/learner";
import { surfaceOf } from "@nabu/core/text";
import { createTranslator, sourceCatalog } from "@nabu/i18n";
import { describe, expect, it } from "vitest";
import { LessonPlayer } from "../src/player/LessonPlayer.tsx";
import { loadCourse } from "./course.ts";
import { render } from "./render.tsx";

const course = loadCourse("chg", "chg-Arab/standard");
const grader = createGrader(course);

const first = <E extends GateProduce | GateUnderstand>(direction: "production" | "understanding"): E => {
  for (const { sentence } of gateSentences(course))
    for (const test of sentence.tests ?? []) {
      const card = makeGate(course, sentence, test, direction);
      if (card !== undefined) return card as E;
    }
  throw new Error(`no ${direction} gate`);
};

const stateOf = (ex: Exercise, draft?: Draft): PlayerState => {
  const [presenting] = start("lesson", [ex]);
  const [answering] = step(presenting, { tag: "ready" });
  if (draft === undefined) return answering;
  const [checking] = step(step(answering, { tag: "input", draft })[0], { tag: "submit" });
  if (checking.tag !== "checking") throw new Error(`not checking: ${checking.tag}`);
  return step(checking, { tag: "graded", outcome: gradeExercise(ex, checking.response, grader) })[0];
};

const play = (ex: Exercise, state: PlayerState): string =>
  render(<LessonPlayer course={course} lessonId="lesson" exercises={[ex]} grader={grader} imageUrl={(p) => p} language="Chaghatay" initialState={state} />);

/** The rendered text, tags taken out. */
const textOf = (html: string): string => html.replace(/<[^>]+>/gu, " ").replace(/\s+/gu, " ");

describe("a production gate", () => {
  const ex = first<GateProduce>("production");

  it("shows the Checkpoint tag, the meaning and the field: no clip, no word to tap", () => {
    const html = play(ex, stateOf(ex));
    expect(html).toContain('data-gate-tag=""');
    expect(html).toContain('data-gate="production"');
    expect(html).toContain("data-answer-input");
    expect(html).not.toContain('data-audio-buttons=""');
    expect(html).not.toContain("data-gate-hint");
  });

  it("passed, says what it tested and never shows the answer", () => {
    const html = play(ex, stateOf(ex, { tag: "text", text: surfaceOf(ex.canonical) }));
    expect(html).toContain('data-gate-feedback="passed"');
    expect(html).not.toContain("data-solution");
    expect(html).not.toContain('data-action="report"');
  });

  it("missed, names what it tested, says it comes back, and never shows the answer", () => {
    const html = play(ex, stateOf(ex, { tag: "text", text: "x" }));
    expect(html).toMatch(/data-gate-feedback="missed/u);
    expect(textOf(html)).toContain("It comes back later, with another new sentence.");
    expect(html).not.toContain("data-solution");
    expect(html).not.toContain("data-marked-answer");
  });
});

describe("an understanding gate", () => {
  const ex = first<GateUnderstand>("understanding");

  it("shows the sentence and asks what it means", () => {
    const html = play(ex, stateOf(ex));
    expect(html).toContain('data-gate="understanding"');
    expect(textOf(html)).toContain("Type what it means");
    expect(html).not.toContain('data-audio-buttons=""');
  });
});

describe("gate names", () => {
  it("names every chg target's rule (ADR 0173 §3a)", () => {
    const unnamed = [...gateIndex(course).targets.keys()].filter((target) => gateNames(course, target).rule.kind === "unnamed");
    expect(unnamed).toEqual([]);
  });

  it("words every rule of a phrase the courses' gates test (#756)", () => {
    const messages = createTranslator({ locale: "en", catalogs: [sourceCatalog()] });
    for (const id of ["es", "sk", "apc", "bar", "chg", "fa", "grc", "hbo", "jv", "lzh", "mnc", "mr", "tok", "uz", "yue"])
      for (const target of gateIndex(loadCourse(id)).targets.keys()) {
        const name = gateNames(course, target).rule;
        if (name.kind !== "phrase") continue;
        expect(messages.has(`player.gate.phrase.words.${name.relation.replaceAll(":", "-")}`), target).toBe(true);
        expect(messages.has(`player.gate.phrase.what.${name.asks}`), target).toBe(true);
      }
  });

  it("names a bound lexeme by its label, a free one as the word, a rule by its stored name", () => {
    const kinds = new Set([...gateIndex(course).targets.keys()].map((target) => gateNames(course, target).rule.kind));
    expect([...kinds].sort()).toEqual(expect.arrayContaining(["label", "reading", "text", "word", "writing"]));
  });
});

describe("an ending as it sounds (ADR 0172: form=)", () => {
  const passedOn = (view: typeof course, target: string): string => {
    const g = createGrader(view);
    for (const { sentence } of gateSentences(view))
      for (const test of sentence.tests ?? []) {
        if (test.target !== target) continue;
        const ex = makeGate(view, sentence, test, "production");
        if (ex?.template !== "gate-produce" || ex.tested.length === 0) continue;
        const [presenting] = start("lesson", [ex]);
        const [answering] = step(presenting, { tag: "ready" });
        const [checking] = step(step(answering, { tag: "input", draft: { tag: "text", text: surfaceOf(ex.canonical) } })[0], { tag: "submit" });
        if (checking.tag !== "checking") continue;
        const state = step(checking, { tag: "graded", outcome: gradeExercise(ex, checking.response, g) })[0];
        return render(<LessonPlayer course={view} lessonId="lesson" exercises={[ex]} grader={g} imageUrl={(p) => p} language="x" initialState={state} />);
      }
    throw new Error(`no gate on ${target}`);
  };

  it("names chg's ending as the sentence writes it, in its script, never form=", () => {
    const html = passedOn(course, "lexeme:poss1s|form=Ŭm");
    expect(html).toContain('data-gate-feedback="passed"');
    expect(textOf(html)).toMatch(/written -/u);
    expect(html).toContain('lang="chg-Arab"');
    expect(textOf(html)).not.toMatch(/form=|Gender=/u);
  });

  it("names jv's empty krama passive as no ending", () => {
    const jv = loadCourse("jv", "jv-Latn/pujl");
    const html = passedOn(jv, "lexeme:pass.kr|form=");
    expect(textOf(html)).toContain("with no ending");
    expect(textOf(html)).not.toMatch(/form=/u);
  });
});
