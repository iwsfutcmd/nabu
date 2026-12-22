/**
 * A gate credits its target only where the answer writes it (ADR 0173, Rulings of 2026-12-15): an answer
 * accepted on a line that leaves the tested word out (chg's pronoun dropped, its copula left out beside the
 * pronoun) is right, and neither a pass nor a miss of the target; a claim accepted credits it only where the
 * claimed text writes it.
 */
import type { AnswerReported, AnswerSubmitted, LearnerEvent } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { creditOf, gateWrites } from "../src/learner/credit.ts";
import { learnerEventOf, type EventMeta, type SessionMeta } from "../src/learner/events.ts";
import { replay } from "../src/learner/index.ts";
import { createGrader, gateSentences, onTrack, gradeExercise, isCorrect, makeGate, type CourseView, type GateProduce } from "../src/lesson/index.ts";
import { surfaceOf } from "../src/text/index.ts";
import { replayBefore } from "./fold-before-r2.ts";
import { loadCourse } from "./learner-fixtures.ts";

const chg = onTrack(loadCourse("chg", "chg-Arab/standard"), "closed-first");
const grader = createGrader(chg);

/** s.cv07.20 بیز شهرده\u200cمیز "We are in the city": its production gate on a target. */
const cardOn = (target: string): GateProduce => {
  const found = gateSentences(chg).find(({ sentence }) => sentence.id === "s.cv07.20");
  if (found === undefined) throw new Error("s.cv07.20 is not in chg's pool");
  const test = (found.sentence.tests ?? []).find((t) => t.target === target);
  if (test === undefined) throw new Error(`s.cv07.20 does not test ${target}`);
  const card = makeGate(chg, found.sentence, test, "production");
  if (card?.template !== "gate-produce") throw new Error("no production gate");
  return card;
};

const ZWNJ = "\u200c";
const FULL = `بیز شهرده${ZWNJ}میز`;
const PRO_DROP = `شهرده${ZWNJ}میز`;
const NO_COPULA = "بیز شهرده";

const meta = (n: number): EventMeta => ({
  id: `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`,
  device: "d",
  bundle: "0".repeat(64),
  session: "00000000-0000-7000-8000-999999999999",
  clientTime: `2026-03-0${n}T10:00:00Z`,
  localDate: `2026-03-0${n}`,
  tz: "UTC",
});
const session: SessionMeta = { mode: "lesson", seed: 1, planner: "test" };

const answer = (course: CourseView, card: GateProduce, text: string, n: number): AnswerSubmitted => {
  const graded = gradeExercise(card, { tag: "text", text }, grader);
  const e = learnerEventOf({ type: "answer_submitted", ex: card, response: { tag: "text", text }, graded } as never, course, meta(n), session, { latencyMs: 3000 });
  if (e?.type !== "answer_submitted") throw new Error("no answer event");
  return e;
};

const claim = (of: AnswerSubmitted, n: number): AnswerReported => ({
  ...(({ user: _, ...m }) => m)(meta(n)),
  type: "answer_reported",
  schema: 2,
  course: of.course,
  orthography: of.orthography,
  support: of.support,
  answer: of.id,
  exercise: of.exercise,
  text: of.input.raw ?? "",
});

/** The fold and its oracle agree on a log. */
const both = (log: readonly LearnerEvent[]) => {
  const state = replay(log);
  expect(replayBefore(log).gates).toEqual(state.gates);
  return state;
};

describe("a gate's pass on a line that leaves its target out", () => {
  it("accepts the pro-drop line and the line without the copula", () => {
    for (const text of [FULL, PRO_DROP, NO_COPULA]) expect(isCorrect(gradeExercise(cardOn("lexeme:biz"), { tag: "text", text }, grader).verdict), text).toBe(true);
  });

  it("writes biz only where the answer types it", () => {
    const card = cardOn("lexeme:biz");
    const writes = (text: string): boolean | undefined => gateWrites(card, gradeExercise(card, { tag: "text", text }, grader), chg.profiles);
    expect(writes(FULL)).toBe(true);
    expect(writes(NO_COPULA)).toBe(true);
    expect(writes(PRO_DROP)).toBe(false);
  });

  it("writes the copula only where the answer types it", () => {
    const card = cardOn("lexeme:cop.1p");
    const writes = (text: string): boolean | undefined => gateWrites(card, gradeExercise(card, { tag: "text", text }, grader), chg.profiles);
    expect(writes(FULL)).toBe(true);
    expect(writes(PRO_DROP)).toBe(true);
    expect(writes(NO_COPULA)).toBe(false);
  });

  it("credits nothing of the word the line leaves out", () => {
    const card = cardOn("lexeme:biz");
    const credits = creditOf(card, gradeExercise(card, { tag: "text", text: PRO_DROP }, grader), chg.profiles);
    expect(credits.find((c) => c.part === "lexeme:biz")?.status).toBe("given");
    expect(credits.find((c) => c.part === "lexeme:cop.1p")?.status).toBe("right");
  });

  it("logs it unwritten, and the fold counts neither a pass nor a miss, the sentence used up", () => {
    const card = cardOn("lexeme:biz");
    const dropped = answer(chg, card, PRO_DROP, 1);
    expect(dropped.outcome.gate).toEqual({ tested: false, others: [], unwritten: true });
    const state = both([dropped]);
    expect(state.gates["lexeme:biz"]?.production ?? []).toEqual([]);
    expect(state.gates["lexeme:biz"]?.missed).toBeUndefined();
    expect(state.gateSentences["s.cv07.20"]?.shown).toBe("2026-03-01");
    expect(state.gateSentences["s.cv07.20"]?.answered).toBe("2026-03-01");
    // Written, it passes as before.
    const full = answer(chg, card, FULL, 2);
    expect(full.outcome.gate).toBeUndefined();
    expect(both([full]).gates["lexeme:biz"]?.production).toEqual(["2026-03-02"]);
  });
});

describe("a gate's pass on a line that leaves its ending unmarked", () => {
  // mr s.u08.300 तू दूध आणलेस "You brought milk": -स may be left out beside तू (language.yaml `unmarked`, #458), so the
  // tested word is written, without what is tested.
  const mr = loadCourse("mr");
  const g = createGrader(mr);
  const found = gateSentences(mr).find(({ sentence }) => sentence.id === "s.u08.300");
  const test = (found?.sentence.tests ?? []).find((t) => t.target === "lexeme:2sg.subj");
  const card = found === undefined || test === undefined ? undefined : makeGate(mr, found.sentence, test, "production");
  if (card?.template !== "gate-produce") throw new Error("s.u08.300 has no production gate on -स");
  const graded = (text: string) => gradeExercise(card, { tag: "text", text }, g);

  it("accepts तू without -स and -स without तू, never neither", () => {
    for (const text of ["तू दूध आणलेस", "तू दूध आणले", "दूध आणलेस"]) expect(isCorrect(graded(text).verdict), text).toBe(true);
    expect(isCorrect(graded("दूध आणले").verdict)).toBe(false);
  });

  it("logs the line without -स unwritten: neither a pass nor a miss", () => {
    expect(gateWrites(card, graded("दूध आणलेस"), mr.profiles)).toBe(true);
    const log = (text: string, n: number): AnswerSubmitted => {
      const e = learnerEventOf({ type: "answer_submitted", ex: card, response: { tag: "text", text }, graded: graded(text) } as never, mr, meta(n), session, { latencyMs: 3000 });
      if (e?.type !== "answer_submitted") throw new Error("no answer event");
      return e;
    };
    const plain = log("तू दूध आणले", 1);
    expect(plain.outcome.gate).toMatchObject({ tested: false, others: [], unwritten: true });
    const state = both([plain]);
    expect(state.gates["lexeme:2sg.subj"]?.production ?? []).toEqual([]);
    expect(state.gates["lexeme:2sg.subj"]?.missed).toBeUndefined();
    expect(both([log("तू दूध आणलेस", 2)]).gates["lexeme:2sg.subj"]?.production).toEqual(["2026-03-02"]);
  });
});

describe("a claim on a gate", () => {
  it("credits the target where the claimed text writes it", () => {
    const card = cardOn("lexeme:biz");
    // biz typed right, the copula wrong: a miss elsewhere, which the learner claims.
    const missed = answer(chg, card, `بیز شهرده${ZWNJ}سیز`, 1);
    expect(isCorrect(missed.outcome.kind)).toBe(false);
    expect(missed.outcome.gate?.tested).toBe(false);
    expect(missed.outcome.gate?.unwritten).toBeUndefined();
    const state = both([missed, claim(missed, 2)]);
    expect(state.gates["lexeme:biz"]?.production).toEqual(["2026-03-01"]);
    expect(state.suspended).toEqual({});
  });

  it("credits nothing of a target the claimed text leaves out or writes otherwise", () => {
    const card = cardOn("lexeme:cop.1p");
    // The copula of another person: what the gate tests, missed.
    const missed = answer(chg, card, `بیز شهرده${ZWNJ}سیز`, 1);
    expect(missed.outcome.gate).toMatchObject({ tested: true, unwritten: true });
    const state = both([missed, claim(missed, 2)]);
    expect(state.gates["lexeme:cop.1p"]?.production ?? []).toEqual([]);
    expect(state.gates["lexeme:cop.1p"]?.missed).toBeUndefined();
    expect(state.gateSentences["s.cv07.20"]?.answered).toBe("2026-03-01");
  });
});

describe("every gate of chg's and jv's pools", () => {
  it("writes its target where the sentence is typed as shown", () => {
    for (const id of ["chg", "jv"]) {
      const course = id === "chg" ? chg : loadCourse("jv");
      // Both tracks' pools.
      for (const view of [course, onTrack(course, "closed-first")]) {
      const g = id === "chg" ? grader : createGrader(course);
      for (const { sentence } of gateSentences(view))
        for (const test of sentence.tests ?? []) {
          const card = makeGate(view, sentence, test, "production");
          if (card?.template !== "gate-produce") continue;
          const outcome = gradeExercise(card, { tag: "text", text: surfaceOf(card.canonical) }, g);
          expect(gateWrites(card, outcome, view.profiles), `${id} ${sentence.id} ${test.target}`).not.toBe(false);
        }
      }
    }
  });
});
