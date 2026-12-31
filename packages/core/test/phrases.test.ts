/**
 * The rules of phrases as rules with a memory (ADR 0172, amendment of 2026-12-30): what a typed sentence says of each,
 * and what it takes to establish one. On es's own sentences and its own grader: agreement in gender and number, a
 * verb's with its subject, a preposition's side.
 */
import type { AnswerSubmitted, LearnerEvent } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { atomEstablished, nounPart, pairKey, phraseCredits, replayAtoms, type AtomMemory } from "../src/learner/index.ts";
import { createGrader, gradeExercise, sampleExercise, type Exercise } from "../src/lesson/index.ts";
import { withRevisions } from "../src/learner/revisions.ts";
import { eventFactory, loadCourse } from "./learner-fixtures.ts";

const es = loadCourse("es", "es-Latn/standard");
const grader = createGrader(es);
const typed = (item: string): Exercise => {
  const ex = sampleExercise(es, "translate-type.l1-l2", 1, (x) => x.item === item);
  if (ex === undefined) throw new Error(`no typed card of ${item}`);
  return ex;
};
const creditsOf = (item: string, text: string) => {
  const ex = typed(item);
  return phraseCredits(ex, gradeExercise(ex, { tag: "text", text }, grader), es);
};
/** What an answer says of each rule, by its name. */
const says = (item: string, text: string) => Object.fromEntries(creditsOf(item, text).map((c) => [c.atom, c.says]));

// Me gustan los frijoles negros: an article and an adjective of one noun, which hides its gender.
const BOTH = "s.u04.10";
// Como arroz con frijoles negros: an adjective alone.
const ALONE = "s.u04.4";

describe("what a typed sentence says of its phrases' rules", () => {
  it("is right of each where it is right, a slip aside", () => {
    const all = { "phrase:det|Gender": "right", "phrase:det|Number": "right", "phrase:amod|Gender": "right", "phrase:amod|Number": "right", "phrase:nsubj|Person": "right", "phrase:nsubj|Number": "right" };
    expect(says(BOTH, "Me gustan los frijoles negros")).toEqual(all);
    expect(says(BOTH, "Me gustan los frijoles nergos")).toEqual(all);
  });

  it("misses the feature alone that has another value", () => {
    expect(says(BOTH, "Me gustan los frijoles negro")).toMatchObject({ "phrase:amod|Number": "missed", "phrase:amod|Gender": "right", "phrase:det|Number": "right" });
    expect(says(BOTH, "Me gusta los frijoles negros")).toMatchObject({ "phrase:nsubj|Number": "missed", "phrase:nsubj|Person": "right", "phrase:amod|Number": "right" });
  });

  it("reads a noun's own gender off the answer's other words first", () => {
    expect(says(BOTH, "Me gustan los frijoles negras")).toMatchObject({ "phrase:det|Gender": "right", "phrase:amod|Gender": "missed" });
    expect(says(BOTH, "Me gustan las frijoles negros")).toMatchObject({ "phrase:det|Gender": "missed", "phrase:amod|Gender": "right" });
    expect(says(BOTH, "Me gustan las frijoles negras")).toMatchObject({ "phrase:det|Gender": "noun", "phrase:amod|Gender": "noun" });
    expect(says(ALONE, "Como arroz con frijoles negras")).toMatchObject({ "phrase:amod|Gender": "either", "phrase:amod|Number": "right" });
  });

  it("reads a side off where the words were typed", () => {
    expect(says(ALONE, "arroz con frijoles negros como")).toMatchObject({ "phrase:case|at": "right" });
    expect(says(ALONE, "Como arroz frijoles con negros")).toEqual({ "phrase:case|at": "missed" });
  });

  it("says nothing of a sentence heard, nor of a word beside another noun", () => {
    expect(says(BOTH, "Me gustan los gatos negros")).not.toHaveProperty("phrase:amod|Gender");
    const heard = { ...typed(BOTH), template: "listen-type" } as Exercise;
    expect(phraseCredits(heard, gradeExercise(typed(BOTH), { tag: "text", text: "Me gustan los frijoles negros" }, grader), es)).toEqual([]);
  });
});

describe("which of a preposition's two cases (phrase:case|motion)", () => {
  const sk = loadCourse("sk", "sk-Latn/standard");
  const grade = createGrader(sk);
  /** What an answer to a sentence of these words says of the choice. */
  const motion = (sentence: string, text: string) => {
    const s = sk.units.flatMap((u) => u.sentences).find((x) => x.forms["sk-Latn/standard"]?.text.tokens.map((t) => t.surface).join("") === sentence);
    const ex = sampleExercise(sk, "translate-type.l1-l2", 1, (x) => x.item === s?.id);
    if (ex === undefined) throw new Error(`no typed card of ${sentence}`);
    return phraseCredits(ex, gradeExercise(ex, { tag: "text", text }, grade), sk).find((c) => c.atom === "phrase:case|motion");
  };

  it("differs by what the case means, not by the case", () => {
    expect(motion("Idem na námestie.", "Idem na námestie")).toEqual({ atom: "phrase:case|motion", shows: "lexeme:námestie", decides: "lexeme:na", value: "goal", says: "right" });
    expect(motion("Mačka je pod stolom.", "Mačka je pod stolom")).toMatchObject({ decides: "lexeme:pod", value: "location", says: "right" });
    expect(motion("Na stole je veľa kníh.", "Na stole je veľa kníh")).toMatchObject({ decides: "lexeme:na", value: "location", says: "right" });
  });

  it("is missed by the case of the other meaning", () => {
    expect(motion("Idem na námestie.", "Idem na námestí")?.says).toBe("missed");
    expect(motion("Mačka je pod stolom.", "Mačka je pod stôl")?.says).toBe("missed");
  });
});

type Credit = NonNullable<AnswerSubmitted["outcome"]["phrases"]>[number];
const GENDER = "phrase:amod|Gender";
const of = (shows: string, decides: string, value: string, noun: NonNullable<Credit["noun"]>, said: Credit["says"] = "right"): Credit => ({ atom: GENDER, shows: `lexeme:${shows}`, decides: `lexeme:${decides}`, value, noun, says: said });

/** Answers of made-up pairs, a day each: words the course never writes together, so each is new. */
const log = (...days: readonly (readonly [string, Credit, Partial<AnswerSubmitted>?])[]): LearnerEvent[] => {
  const make = eventFactory(es, "test");
  const ex = typed(BOTH);
  return days.map(([day, credit, over]) => {
    make.at(`${day}T09:00:00.000Z`);
    make.session();
    const e = make.answer(ex, true, 1) as AnswerSubmitted;
    return { ...e, ...over, displayed: [], outcome: { ...e.outcome, phrases: [credit] } };
  });
};
const memory = (events: readonly LearnerEvent[], id = GENDER) => replayAtoms(es, events).get(id);

describe("the memory of a phrase's rule", () => {
  const blanca = of("x", "mesa", "Fem", "shows");
  const negra = of("y", "noche", "Fem", "hides");
  const largo = of("x", "dedo", "Masc", "shows");

  it("is established by two new pairs of two values, one with a noun that does not show its own", () => {
    expect(atomEstablished(memory(log(["2026-01-01", negra])))).toBe(false);
    expect(atomEstablished(memory(log(["2026-01-01", negra], ["2026-01-02", largo])))).toBe(true);
    // One value alone: whoever always writes -a.
    expect(atomEstablished(memory(log(["2026-01-01", negra], ["2026-01-02", blanca])))).toBe(false);
    // Nouns that show their gender: whoever makes the adjective rhyme.
    expect(atomEstablished(memory(log(["2026-01-01", blanca], ["2026-01-02", largo])))).toBe(false);
    expect(atomEstablished(memory(log(["2026-01-01", blanca], ["2026-01-02", largo], ["2026-01-03", negra])))).toBe(true);
    // One date.
    expect(atomEstablished(memory(log(["2026-01-01", negra], ["2026-01-01", largo])))).toBe(false);
  });

  it("is shown by no pair met before, no retry and no hinted answer", () => {
    expect(Object.keys(memory(log(["2026-01-01", negra], ["2026-01-02", negra]))?.shown ?? {})).toEqual([pairKey(negra)]);
    expect(memory(log(["2026-01-01", negra, { attempt: 2 }]))).toBeUndefined();
    expect(memory(log(["2026-01-01", negra, { input: { method: "text", latencyMs: 4000, hinted: true } }]))).toBeUndefined();
    // The course's own sentence, answered: its pairs were met with its answer shown.
    const make = eventFactory(es, "test");
    const ex = typed(ALONE);
    const missed = make.answer(ex, false, 1);
    make.at("2026-01-02T09:00:00.000Z");
    make.session();
    const right = make.answer(ex, true, 1) as AnswerSubmitted;
    const credits = creditsOf(ALONE, "Como arroz con frijoles negros");
    expect(Object.keys(memory([missed, { ...right, outcome: { ...right.outcome, phrases: [...credits] } }])?.shown ?? {})).toEqual([]);
    expect(Object.keys(memory([{ ...right, outcome: { ...right.outcome, phrases: [...credits] } }])?.shown ?? {})).toEqual(["lexeme:negro lexeme:frijol"]);
  });

  it("is missed where the noun's gender was shown before, and the noun is where it was not", () => {
    const known: readonly (readonly [string, Credit])[] = [["2026-01-01", negra], ["2026-01-02", largo]];
    const slip = of("z", "noche", "Fem", "hides", "either");
    const other = of("z", "foto", "Fem", "misleads", "either");
    const before = memory(log(...known))?.card;
    const stability = (card: AtomMemory["card"]): number => card?.stability ?? 0;
    expect(stability(memory(log(...known, ["2026-01-05", slip]))?.card)).toBeLessThan(stability(before));
    expect(memory(log(...known, ["2026-01-05", other]))?.card).toEqual(before);
    // All of an answer's words on one other gender: the noun's, whatever was shown before.
    const all = of("z", "noche", "Fem", "hides", "noun");
    const events = log(...known, ["2026-01-05", all]);
    expect(memory(events)?.card).toEqual(before);
    expect(stability(memory(events, nounPart(negra))?.card)).toBeLessThan(stability(memory(log(...known), nounPart(negra))?.card));
  });

  it("keeps what an answer accepted after all got right, and nothing it missed", () => {
    const make = eventFactory(es, "test");
    const ex = typed(BOTH);
    const e = make.answer(ex, false, 1) as AnswerSubmitted;
    const graded = { ...e, outcome: { ...e.outcome, phrases: [...creditsOf(BOTH, "Me gustan los frijoles negras")] } };
    const claim = { ...e, id: "00000000-0000-7000-8000-000000000000", type: "answer_reported", answer: e.id, claim: "accept", clientTime: "2026-01-01T10:00:00.000Z" } as unknown as LearnerEvent;
    const read = withRevisions([graded, claim]).find((x): x is AnswerSubmitted => x.type === "answer_submitted");
    expect(read?.outcome.kind).toBe("CORRECT");
    expect(read?.outcome.phrases?.map((p) => p.atom)).toEqual(graded.outcome.phrases.filter((p) => p.says === "right").map((p) => p.atom));
  });

  it("keeps no memory of a rule the course's sentences do not use", () => {
    expect(memory(log(["2026-01-01", { ...negra, atom: "phrase:none|Gender" }]), "phrase:none|Gender")).toBeUndefined();
  });
});
