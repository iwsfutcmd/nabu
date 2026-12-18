/**
 * The open mistakes a mistakes session can practise: what the course page counts is exactly what
 * the session holds. A mistake the session cannot bring back now (its template is on a listening
 * or speaking break, its item left the course, it needs a word not yet seen) is not counted.
 *
 * A card about one word of its sentence (a blank, a word's marks or reading) comes back about that
 * word, and only an answer about that word closes it.
 */
import type { LearnerEvent, PartCredit } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { askedParts } from "../src/learner/credit.ts";
import { cardKey, emptyLearnerState, exerciseRefOf, learnerEventOf, parseCardKey, plan, practicableMistakes, readingSkill, replay, type LearnerState } from "../src/learner/index.ts";
import { allSentences, cardGallery, createGrader, gradeExercise, isCorrect, LISTENING, lessonNodes, seededRng, skillOf, type Exercise } from "../src/lesson/index.ts";
import { SENTENCE_TEMPLATES } from "../src/lesson/templates.ts";
import { eventFactory, loadCourse, manifestOf } from "./learner-fixtures.ts";

const NOW = "2026-03-01T08:00:00.000Z";
const LATER = "2026-03-01T09:00:00.000Z";

describe("the mistakes a session can practise", () => {
  const fa = loadCourse("fa");
  const first = lessonNodes(fa)[0]?.node.id;
  if (first === undefined) throw new Error("fa has lessons");

  /** The first lesson with every exercise `wrong` picks answered wrong first, then right. */
  const lessonMissing = (wrong: (ex: Exercise) => boolean): LearnerState => {
    const events = eventFactory(fa, manifestOf("fa").id);
    events.at(NOW);
    const p = plan(fa, emptyLearnerState(), { mode: "lesson", node: first }, { now: NOW, seed: 3 });
    const answers = p.exercises.flatMap((ex) => (wrong(ex) ? [events.answer(ex, false, 1), events.answer(ex, true, 2)] : [events.answer(ex, true, 1)]));
    return replay([events.started("lesson", first, p.exercises.length), ...answers, events.completed("lesson", first, { exercises: p.exercises.length, correctFirstTry: 0, retries: 0 })]);
  };
  const sessionOf = (state: LearnerState, exclude?: ReadonlySet<Exercise["template"]>) =>
    plan(fa, state, { mode: "mistakes" }, { now: LATER, seed: 5, ...(exclude === undefined ? {} : { exclude }) }).exercises;

  it("counts every open mistake the session brings back", () => {
    const state = lessonMissing((ex) => ex.template === "choose-translation" || LISTENING.has(ex.template));
    const open = practicableMistakes(fa, state);
    expect(open.length).toBeGreaterThan(1);
    expect(open.length).toBe(state.mistakes.length);
    expect(new Set(sessionOf(state).map((ex) => ex.id))).toEqual(new Set(open.map((ex) => ex.id)));
  });

  it("leaves out mistakes on listening cards while listening is off: the session would have none", () => {
    const state = lessonMissing((ex) => LISTENING.has(ex.template));
    expect(state.mistakes.length).toBeGreaterThan(0);
    expect(practicableMistakes(fa, state).length).toBe(state.mistakes.length);
    expect(practicableMistakes(fa, state, { exclude: LISTENING })).toEqual([]);
    expect(sessionOf(state, LISTENING)).toEqual([]);
  });

  it("leaves out a mistake whose item has left the course, or that needs a word not yet seen", () => {
    const state = lessonMissing((ex) => !LISTENING.has(ex.template));
    const open = practicableMistakes(fa, state).length;
    expect(open).toBeGreaterThan(0);
    // A part of a lexeme (lexeme:mano|Gender) is never a card, so never unseen.
    const seen = new Set(Object.keys(state.cards).map((k) => parseCardKey(k).part));
    const carded = (parts: readonly string[]): string[] => parts.filter((part) => !part.includes("|"));
    const unseen = fa.units.flatMap((u) => u.sentences).find((s) => carded(s.parts).some((part) => !seen.has(part)));
    if (unseen === undefined) throw new Error("fa has sentences beyond its first lesson");
    const stale: LearnerState = {
      ...state,
      mistakes: [...state.mistakes, { item: "fa.no-such-sentence", template: "translate-type.l1-l2", at: NOW }, { item: unseen.id, template: "translate-type.l1-l2", at: NOW }],
    };
    expect(practicableMistakes(fa, stale).length).toBe(open);
    expect(sessionOf(stale).length).toBe(Math.min(10, open));
    // Once its words are seen, the sentence's mistake is practised too.
    const card = Object.values(state.cards)[0];
    if (card === undefined) throw new Error("the lesson made cards");
    const seenAll: LearnerState = { ...stale, cards: { ...stale.cards, ...Object.fromEntries(carded(unseen.parts).map((part) => [cardKey(part, readingSkill(part), fa.orthography), card])) } };
    expect(practicableMistakes(fa, seenAll).map((ex) => ex.item)).toContain(unseen.id);
  });
});

describe("a mistake on a card that waits for a skill shown first", () => {
  // A typed reading comes after the reading was chosen right, marks put on letters after they were
  // chosen (ADR 0131, 0137). Missing the card takes that away (a reading missed); the mistakes session
  // brings the card back all the same, so what the course page counts is what it holds.
  const NEXT_DAY = "2026-03-02T08:00:00.000Z";
  const cases = [
    ["chg", "transcribe"],
    ["lzh", "transcribe"],
    ["apc", "vocalize-build"],
    ["hbo", "vocalize-build"],
  ] as const;
  it.each(cases)("%s %s: counted and brought back", (id, template) => {
    const course = loadCourse(id);
    const ex = cardGallery(course, 7).find((c) => c.template === template)?.exercise;
    if (ex === undefined) throw new Error(`${id}'s gallery has a ${template} card`);
    // Its words met and carded the day before; the card's own skill not shown (it was just missed).
    const first = lessonNodes(course)[0]?.node.id ?? "";
    const events = eventFactory(course, manifestOf(id).id);
    events.at(NOW);
    const lesson = plan(course, emptyLearnerState(), { mode: "lesson", node: first }, { now: NOW, seed: 3 }).exercises;
    const card = Object.values(replay([events.started("lesson", first, lesson.length), ...lesson.map((e) => events.answer(e, true, 1))]).cards)[0];
    if (card === undefined) throw new Error("a lesson makes cards");
    const asked = askedParts(ex);
    const state: LearnerState = {
      ...emptyLearnerState(),
      cards: Object.fromEntries(ex.parts.map((part) => [cardKey(part, readingSkill(part), course.orthography), card])),
      mistakes: [{ item: ex.item, template, at: NOW, ...(asked === undefined ? {} : { ask: [...new Set(asked.map(String))].sort() }) }],
    };
    expect(practicableMistakes(course, state).map((e) => e.id)).toEqual([ex.id]);
    expect(plan(course, state, { mode: "mistakes" }, { now: NEXT_DAY, seed: 5 }).exercises.map((e) => e.id)).toEqual([ex.id]);
  });
});

describe("a mistake on one word of a sentence", () => {
  const word = (ex: Exercise): string => [...new Set((askedParts(ex) ?? []).map(String))].sort().join("+");

  /** One lesson's answers: every card right but `missed`, which is wrong on its first try. */
  const missing = (course: ReturnType<typeof loadCourse>, node: string, missed: Exercise, all: readonly Exercise[]): LearnerEvent[] => {
    const events = eventFactory(course, manifestOf(course.id).id);
    events.at(NOW);
    return [events.started("lesson", node, all.length), ...all.map((ex) => events.answer(ex, ex.id !== missed.id, 1))];
  };

  it("comes back about the word that was missed: a blank, a word's marks or its reading", () => {
    let checked = 0;
    for (const id of ["fa", "yue", "uz", "apc", "es", "chg", "hbo"]) {
      const course = loadCourse(id);
      for (const n of lessonNodes(course).slice(0, 4)) {
        const p = plan(course, emptyLearnerState(), { mode: "lesson", node: n.node.id }, { now: NOW, seed: 3 });
        for (const ex of p.exercises.filter((e) => askedParts(e) !== undefined)) {
          const back = practicableMistakes(course, replay(missing(course, n.node.id, ex, p.exercises))).find((e) => e.item === ex.item && e.template === ex.template);
          expect(back, `${id} ${ex.id}`).toBeDefined();
          expect(word(back as Exercise), `${id} ${ex.id}`).toBe(word(ex));
          // A fill-in comes back as the same question: which word, or which form (ADR 0132).
          expect("asks" in (back as Exercise) ? (back as { asks?: unknown }).asks : undefined, `${id} ${ex.id}`).toBe("asks" in ex ? ex.asks : undefined);
          checked += 1;
        }
      }
    }
    // Gap-fill, complete-the-translation, vowel marks and readings in context, in several courses.
    expect(checked).toBeGreaterThan(30);
  });

  // A gap-fill on a sentence of several words, each its own lexeme: a blank on another word is another card.
  const es = loadCourse("es");
  const node = lessonNodes(es).find((n) =>
    plan(es, emptyLearnerState(), { mode: "lesson", node: n.node.id }, { now: NOW, seed: 3 }).exercises.some((e) => e.template === "gap-fill"),
  )?.node.id;
  if (node === undefined) throw new Error("es plans a gap-fill");
  const lesson = plan(es, emptyLearnerState(), { mode: "lesson", node }, { now: NOW, seed: 3 }).exercises;
  const gap = lesson.find((e) => e.template === "gap-fill") as Exercise;
  const other = gap.parts.find((part) => !part.includes("|") && !(askedParts(gap) ?? []).includes(part));
  if (other === undefined) throw new Error("the gap-fill's sentence has another word");
  /** The same card answered right, credited as though its blank were another word of the sentence. */
  const aboutAnother = (): LearnerEvent => {
    const events = eventFactory(es, manifestOf("es").id);
    events.at(LATER);
    const e = events.answer(gap, true, 1) as LearnerEvent & { outcome: { parts: PartCredit[] } };
    return { ...e, outcome: { ...e.outcome, parts: gap.parts.map((part): PartCredit => ({ part, skill: skillOf(gap.template, part), status: part === other ? "right" : "given" })) } } as LearnerEvent;
  };

  it("stays open after a right answer about another word of the sentence, and closes on its own word", () => {
    const log = missing(es, node, gap, lesson);
    const open = (events: readonly LearnerEvent[]) => replay(events).mistakes.filter((m) => m.item === gap.item && m.template === "gap-fill");
    expect(open(log).map((m) => m.ask?.join("+"))).toEqual([word(gap)]);
    expect(open([...log, aboutAnother()])).toHaveLength(1);
    const events = eventFactory(es, manifestOf("es").id);
    events.at(LATER);
    expect(open([...log, events.answer(gap, true, 1)])).toEqual([]);
  });

  it("is no longer practised once its sentence no longer has the word", () => {
    const state = replay(missing(es, node, gap, lesson));
    expect(practicableMistakes(es, state).some((e) => e.item === gap.item && e.template === "gap-fill")).toBe(true);
    const moved: LearnerState = { ...state, mistakes: state.mistakes.map((m) => (m.item === gap.item ? { ...m, ask: ["lexeme:no-such-word"] } : m)) };
    expect(practicableMistakes(es, moved).some((e) => e.item === gap.item && e.template === "gap-fill")).toBe(false);
  });
});

describe("a typed sentence's mistake, answered with a word left out", () => {
  // chg drops its subject pronoun ([سن] in the accept set). An answer leaving it out credits the pronoun as
  // given; read as a word asked, the sentence's mistake would never close, nor would a miss that left it
  // out ever be practised (the course page's count stuck, 2026-12-18).
  const chg = loadCourse("chg");
  const grader = createGrader(chg);
  const sentence = allSentences(chg).find((s) => s.id === "s.06.20");
  if (sentence === undefined) throw new Error("chg has s.06.20");
  const card = SENTENCE_TEMPLATES["translate-type.l1-l2"]?.({ course: chg, rng: seededRng(1), introduced: [] }, sentence);
  if (card?.template !== "translate-type.l1-l2") throw new Error("s.06.20 makes a typed card");
  const surface = (tokens: readonly { readonly surface: string }[]): string => tokens.map((t) => t.surface).join("");
  const full = surface(card.canonical.tokens);
  // The canonical answer without its first word (the pronoun) and the space after it.
  const dropped = surface(card.canonical.tokens.slice(2));
  let n = 0;
  const answer = (text: string, clientTime: string): LearnerEvent => {
    const graded = gradeExercise(card, { tag: "text", text }, grader);
    const meta = { id: `typed-${n++}`, clientTime, localDate: clientTime.slice(0, 10), tz: "UTC", device: "d", session: "s", bundle: manifestOf("chg").id };
    const response = { tag: "text", text } as const;
    const lessonEvent = { type: "answer_submitted", exercise: exerciseRefOf(card), outcome: { kind: graded.verdict, notes: graded.notes }, ex: card, graded, response } as const;
    const event = learnerEventOf(lessonEvent, chg, meta, { mode: "lesson", seed: 1, planner: "p" }, { latencyMs: 3000 });
    if (event === undefined) throw new Error("an answer is an event");
    return event;
  };
  /** Every part of the card seen, as a lesson before it would leave it. */
  const seenAll = (state: LearnerState): LearnerState => {
    const stored = Object.values(state.cards)[0];
    if (stored === undefined) throw new Error("the answer made cards");
    return { ...state, cards: { ...state.cards, ...Object.fromEntries(card.parts.map((part) => [cardKey(part, readingSkill(part), chg.orthography), stored])) } };
  };

  it("accepts the sentence with its pronoun left out", () => {
    expect(isCorrect(gradeExercise(card, { tag: "text", text: dropped }, grader).verdict)).toBe(true);
  });

  it("closes the mistake on a right answer that leaves the pronoun out", () => {
    const wrong = answer(full.replace(/\S+$/u, ""), NOW);
    expect(replay([wrong]).mistakes).toHaveLength(1);
    expect(replay([wrong, answer(dropped, LATER)]).mistakes).toEqual([]);
    expect(replay([wrong, answer(full, LATER)]).mistakes).toEqual([]);
  });

  it("practises a miss that left the pronoun out, and closes it", () => {
    const wrong = answer(dropped.replace(/\S+$/u, ""), NOW);
    const state = seenAll(replay([wrong]));
    expect(state.mistakes).toHaveLength(1);
    expect(practicableMistakes(chg, state).map((ex) => ex.id)).toEqual([card.id]);
    expect(replay([wrong, answer(full, LATER)]).mistakes).toEqual([]);
  });
});

describe("a card skipped, then answered right in a mistakes session", () => {
  // A skip reveals the answer and logs no credit, so its mistake names no word. The mistakes session
  // brings the card back asking its default word; a right answer about that word closes it. Matched only
  // by word, it never closed (chg's complete-translation cards, 2026-12-18).
  const chg = loadCourse("chg");
  const sentence = allSentences(chg).find((s) => s.id === "s.06.20");
  if (sentence === undefined) throw new Error("chg has s.06.20");
  const card = SENTENCE_TEMPLATES["complete-translation"]?.({ course: chg, rng: seededRng(1), introduced: [] }, sentence);
  if (card === undefined) throw new Error("s.06.20 makes a complete-translation card");

  it("closes the skip's mistake", () => {
    const events = eventFactory(chg, manifestOf("chg").id);
    events.at(NOW);
    const answer = events.answer(card, true, 1);
    const skip = { ...answer, id: "skip", type: "exercise_skipped", exercise: exerciseRefOf(card), attempt: 1, reason: "skip" } as unknown as LearnerEvent;
    for (const key of ["input", "outcome", "displayed", "prediction"]) delete (skip as unknown as Record<string, unknown>)[key];
    const state = replay([skip]);
    expect(state.mistakes).toHaveLength(1);
    expect(state.mistakes[0]?.ask).toBeUndefined();
    events.at(LATER);
    const again = plan(chg, state, { mode: "mistakes" }, { now: LATER, seed: 5 }).exercises;
    expect(again.map((ex) => ex.id)).toEqual([card.id]);
    expect(replay([skip, ...again.map((ex) => events.answer(ex, true, 1))]).mistakes).toEqual([]);
  });
});
