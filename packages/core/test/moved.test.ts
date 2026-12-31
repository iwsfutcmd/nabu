/**
 * Old memories of lexemes a course has cut otherwise since (ADR 0167; src/learner/moved.ts): each
 * credit goes to what its sentence has now, on a course of two present-tense verbs, two past ones, a
 * command and a story line.
 */
import type { AnswerSubmitted, LearnerEvent, Moved, PartCredit, PartId } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { asCutNow, replay, replayFor } from "../src/learner/index.ts";
import type { CourseView } from "../src/lesson/index.ts";

const L = (...ids: readonly string[]): readonly PartId[] => ids.map((id) => `lexeme:${id}`);

const MOVED: Readonly<Record<string, Moved>> = {
  "lexeme:1sg": { becomes: ["lexeme:pres.1sg", "lexeme:pret.1sg"], seeds: ["lexeme:pres.1sg"] },
  "lexeme:pret": { becomes: ["lexeme:pret.1sg", "lexeme:pret.3sg"], seeds: ["lexeme:pret.1sg", "lexeme:pret.3sg"] },
  "lexeme:pres": { becomes: ["lexeme:pres.1sg"] },
  "lexeme:3sg": { becomes: ["lexeme:pret.3sg"] },
  "lexeme:imp": { becomes: ["lexeme:imp.2sg"] },
  "lexeme:neg": { becomes: [] },
};

const COURSE = {
  id: "es",
  moved: MOVED,
  lexicon: { language: "es", lexemes: L("hablar", "comer", "yo", "pres", "3sg", "pres.1sg", "pret.1sg", "pret.3sg", "imp.2sg").map((id) => ({ id })) },
  units: [
    {
      id: "u1",
      nodes: [],
      sentences: [
        { id: "s.hablo", parts: L("yo", "hablar", "pres.1sg") },
        { id: "s.hable", parts: L("yo", "hablar", "pret.1sg") },
        { id: "s.come", parts: L("comer", "pres", "3sg") },
        { id: "s.creo-que-comio", parts: L("hablar", "pres.1sg", "comer", "pret.3sg") },
      ],
      gates: [{ id: "s.gate", parts: L("comer", "pret.1sg") }],
      composed: [{ id: "s.made", from: "s.hablo", parts: L("comer", "pret.3sg") }],
      stories: [{ id: "story.one", steps: [{}, { line: { parts: L("comer", "pret.3sg") } }] }],
    },
  ],
} as unknown as CourseView;

const META = {
  schema: 2 as const,
  device: "d",
  course: "es",
  orthography: "es-Latn/standard" as AnswerSubmitted["orthography"],
  support: "en",
  bundle: "0".repeat(64),
  session: "00000000-0000-7000-8000-00000000000a",
  clientTime: "2026-12-01T09:00:00.000Z",
  localDate: "2026-12-01",
  tz: "UTC",
};

const answer = (item: string, credits: readonly (readonly [string, PartCredit["status"]])[], more: Partial<AnswerSubmitted["exercise"]> = {}): AnswerSubmitted => ({
  ...META,
  id: "00000000-0000-7000-8000-000000000001",
  type: "answer_submitted",
  exercise: { id: `translate-type.l1-l2:${item}`, template: "translate-type.l1-l2", item, parts: L(...credits.map(([id]) => id)), ...more },
  attempt: 1,
  input: { method: "text", latencyMs: 4000 },
  outcome: { kind: "CORRECT", notes: [], labels: [], parts: credits.map(([id, status]) => ({ part: `lexeme:${id}`, skill: "produce", status })) },
});

const now = (e: LearnerEvent): LearnerEvent => asCutNow([e], COURSE)[0] as LearnerEvent;
const creditsNow = (e: LearnerEvent): readonly string[] => {
  const out = now(e);
  return out.type === "answer_submitted" || out.type === "outcome_revised" ? out.outcome.parts.map((c) => `${c.part.slice("lexeme:".length)} ${c.status}`) : [];
};

describe("a log read as the course cuts its words now", () => {
  it("credits what a sentence has in the lexeme's place", () => {
    expect(creditsNow(answer("s.hablo", [["yo", "right"], ["hablar", "right"], ["pres", "right"], ["1sg", "right"]]))).toEqual(["yo right", "hablar right", "pres.1sg right"]);
    expect(creditsNow(answer("s.hable", [["pret", "right"], ["1sg", "right"]]))).toEqual(["pret.1sg right"]);
    expect((now(answer("s.hable", [["pret", "right"], ["1sg", "right"]])) as AnswerSubmitted).exercise.parts).toEqual(L("pret.1sg"));
  });

  it("tells one verb of a sentence from another", () => {
    expect(creditsNow(answer("s.creo-que-comio", [["pres", "right"], ["1sg", "right"], ["pret", "wrong"], ["3sg", "right"]]))).toEqual(["pres.1sg right", "pret.3sg wrong"]);
  });

  it("is wrong where either old credit was", () => {
    expect(creditsNow(answer("s.hable", [["pret", "right"], ["1sg", "wrong"]]))).toEqual(["pret.1sg wrong"]);
    expect(creditsNow(answer("s.hable", [["pret", "wrong"], ["1sg", "given"]]))).toEqual(["pret.1sg wrong"]);
  });

  it("leaves an event logged since the cut as it is, and its own reading too", () => {
    const e = answer("s.come", [["comer", "right"], ["pres", "right"], ["3sg", "right"]]);
    expect(now(e)).toEqual(e);
    const once = now(answer("s.hable", [["pret", "right"], ["1sg", "right"]]));
    expect(now(once)).toEqual(once);
  });

  it("knows gate sentences, composed sentences and story lines", () => {
    expect(creditsNow(answer("s.gate", [["1sg", "right"]]))).toEqual(["pret.1sg right"]);
    expect(creditsNow(answer("s.hablo", [["pret", "right"]], { composed: "s.made" }))).toEqual(["pret.3sg right"]);
    expect(creditsNow(answer("story.one#1", [["pret", "right"]]))).toEqual(["pret.3sg right"]);
  });

  it("says no more than the log can vouch for where the sentence is gone", () => {
    expect(creditsNow(answer("s.gone", [["comer", "right"], ["1sg", "right"], ["pres", "right"], ["imp", "right"], ["neg", "right"]]))).toEqual(["comer right", "pres right", "imp.2sg right"]);
  });

  it("moves what is said of a lexeme after a bar only with a lexeme that became one", () => {
    const of = (id: string): readonly string[] => creditsNow(answer("s.gone", [[id, "right"]]));
    expect(of("imp|class:x")).toEqual(["imp.2sg|class:x right"]);
    expect(of("1sg|class:x")).toEqual([]);
  });

  it("reads a revision by the sentence of the answer it revises", () => {
    const e = answer("s.hable", [["1sg", "wrong"]]);
    const { exercise: _exercise, attempt: _attempt, input: _input, ...rest } = e;
    const revision = { ...rest, id: "00000000-0000-7000-8000-000000000002", type: "outcome_revised", answer: e.id, reason: "judge", outcome: { kind: "CORRECT", notes: [], labels: [], parts: L("1sg").map((part) => ({ part, skill: "produce", status: "right" })) } } as unknown as LearnerEvent;
    const out = asCutNow([revision, e], COURSE)[0];
    expect(out?.type === "outcome_revised" && out.outcome.parts.map((c) => c.part)).toEqual(L("pret.1sg"));
  });

  it("seeds what the table says a placement seeds", () => {
    const { attempt: _attempt, exercise: _exercise, input: _input, outcome: _outcome, ...rest } = answer("s.hablo", []);
    const done = { ...rest, type: "session_completed", mode: "placement", seeded: L("yo", "pres", "1sg", "pret", "neg") } as unknown as LearnerEvent;
    const out = now(done);
    expect(out.type === "session_completed" && out.seeded).toEqual(L("yo", "pres", "pres.1sg", "pret.1sg", "pret.3sg"));
  });

  it("is what a learner's state is folded from; the plain fold keeps the log's own names", () => {
    const log = [answer("s.hable", [["pret", "right"], ["1sg", "right"]])];
    expect(Object.keys(replayFor(COURSE, log).cards)).toEqual(["lexeme:pret.1sg|produce"]);
    expect(Object.keys(replay(log).cards).sort()).toEqual(["lexeme:1sg|produce", "lexeme:pret|produce"]);
  });

  it("reads the same log where the course has moved nothing", () => {
    const { moved: _moved, ...plain } = COURSE;
    const log = [answer("s.hable", [["1sg", "right"]])];
    expect(asCutNow(log, plain)).toBe(log);
  });

  it("reads an atom by its name now wherever an event names one", () => {
    const old = "lexeme:1sg|form=old";
    const course = { ...COURSE, moved: undefined, renamed: { [old]: "lexeme:1sg|form=new" } } as unknown as CourseView;
    const gate = { target: old, direction: "production", also: [old, "rule:x|y"] };
    const e = answer("s.gate", [["1sg|form=old", "wrong"], ["yo", "right"]], { gate } as unknown as Partial<AnswerSubmitted["exercise"]>);
    const missed = { ...e, outcome: { ...e.outcome, gate: { tested: true, others: [old], alsoUnwritten: [old], alsoMissed: [old] }, phrases: [{ atom: "phrase:amod|Gender", shows: old, decides: old, says: "right" }] } } as unknown as AnswerSubmitted;
    const read = asCutNow([missed], course);
    expect(JSON.stringify(read)).toBe(JSON.stringify([missed]).replaceAll("form=old", "form=new"));
    expect(asCutNow(read, course)).toEqual(read);
  });
});
