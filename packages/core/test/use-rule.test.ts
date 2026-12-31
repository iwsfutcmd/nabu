/**
 * A rule used in a sentence the course never writes (ADR 0172 §4, 4): a composed sentence that puts its atom on a word
 * the lessons never do. What it says of the rule, and when a session plans one. On the two courses that ask it.
 */
import type { AnswerSubmitted, LearnerEvent } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { atomEstablished, pairKey, phraseWorth, plan, remembersRules, replay, replayAtoms, sentencesToUse, type AtomMemory } from "../src/learner/index.ts";
import { pairsAsked, type PhrasePair } from "../src/learner/phrases.ts";
import { onTrack, transformInto, type CourseView, type Transform } from "../src/lesson/index.ts";
import { eventFactory, loadCourse } from "./learner-fixtures.ts";
import { simulate } from "./simulator.ts";

const COURSES: readonly (readonly [string, string])[] = [
  ["uz", "uz-Latn/standard"],
  ["uz", "uz-Cyrl/standard"],
  ["chg", "chg-Arab/standard"],
];

const usesOf = (course: CourseView) =>
  course.units.flatMap((u) =>
    (u.composed ?? []).flatMap((c) => {
      const atoms = c.forms[course.orthography]?.atoms ?? [];
      const s = u.sentences.find((x) => x.id === c.from);
      const ex = s === undefined || atoms.length === 0 ? undefined : transformInto(course, s, c);
      return ex === undefined ? [] : [{ c, ex, atoms }];
    }),
  );

describe.each(COURSES)("a rule used in a sentence in %s (%s)", (id, orthography) => {
  const course = loadCourse(id, orthography);
  const uses = usesOf(course);

  it("two of them on two words, on two dates, establish it; one missed and shown says nothing new", () => {
    const by = new Map<string, { readonly ex: Transform; readonly host: string }[]>();
    for (const { ex, atoms } of uses)
      for (const { atom, host } of atoms) if (by.get(atom)?.some((x) => x.host === host) !== true) by.set(atom, [...(by.get(atom) ?? []), { ex, host }]);
    const memory = (atom: string, steps: readonly (readonly [string, Transform, boolean])[]) => {
      const make = eventFactory(course, "test");
      const log = steps.flatMap(([day, card, right]): LearnerEvent[] => {
        make.at(`${day}T09:00:00.000Z`);
        make.session();
        const presented = make.presented(card);
        make.at(`${day}T09:01:00.000Z`);
        return [presented, make.answer(card, right, 1)];
      });
      return replayAtoms(course, log).get(atom);
    };
    const pairs = [...by].filter(([, xs]) => xs.length >= 2);
    expect(pairs.length).toBeGreaterThan(10);
    for (const [atom, [a, b]] of pairs) {
      if (a === undefined || b === undefined) continue;
      expect(memory(atom, [["2026-01-01", a.ex, true]])?.shown, atom).toEqual({ [a.host]: "2026-01-01" });
      expect(atomEstablished(memory(atom, [["2026-01-01", a.ex, true], ["2026-01-02", b.ex, true]])), atom).toBe(true);
      expect(memory(atom, [["2026-01-01", a.ex, false], ["2026-01-02", a.ex, true]])?.shown, atom).toEqual({});
    }
  });
});

describe("a session with rules to use", () => {
  const uz = loadCourse("uz", "uz-Latn/standard");
  const events: LearnerEvent[] = [];
  simulate("uz", "uz-Latn/standard", 41, 1.3, (e) => events.push(e), { days: 14, gates: true });
  const byId = new Map(usesOf(uz).map((x) => [x.c.id, x]));

  it("asks some", () => {
    const answers = events.filter((e): e is AnswerSubmitted => e.type === "answer_submitted" && e.attempt === 1);
    expect(answers.filter((e) => e.exercise.template === "transform" && byId.has(e.exercise.composed ?? "")).length).toBeGreaterThan(0);
  });

  it("offers only those of a lesson done, that would be new evidence, each for another rule", () => {
    const state = replay(events);
    const atoms = replayAtoms(uz, events);
    const today = "2026-01-20";
    const offered = sentencesToUse(uz, state, atoms, today).map((x) => x.ex);
    expect(offered.length).toBeGreaterThan(0);
    for (const ex of offered) {
      const c = uz.units.flatMap((u) => u.composed ?? []).find((x) => x.id === ex.composed);
      if (c === undefined) throw new Error(ex.composed);
      expect(state.completedNodes).toContain(c.node);
      const evidence = [...(byId.get(c.id)?.atoms ?? []), ...pairsAsked(uz, c).map((p) => ({ atom: p.atom, host: pairKey(p) }))];
      expect(evidence.some(({ atom, host }) => !atomEstablished(atoms.get(atom)) && atoms.get(atom)?.seen[host] === undefined), ex.id).toBe(true);
    }
    expect(new Set(offered.map((ex) => ex.id)).size).toBe(offered.length);
    const planned = plan(onTrack(uz, "main"), state, { mode: "review" }, { now: `${today}T09:00:00.000Z`, today, seed: 3, atoms });
    expect(new Set(planned.exercises.map((ex) => ex.id)).size).toBe(planned.exercises.length);
  });
});

describe("a session with a phrase's rule to use (#756)", () => {
  const es = loadCourse("es", "es-Latn/standard");
  const events: LearnerEvent[] = [];
  simulate("es", "es-Latn/standard", 41, 1.3, (e) => events.push(e), { days: 14, gates: true });
  const composed = new Map(es.units.flatMap((u) => u.composed ?? []).map((c) => [c.id, c]));

  it("offers sentences whose change shows a rule not established on two words never seen together", () => {
    expect(es.builds).not.toBe(true);
    expect(remembersRules(es)).toBe(true);
    const state = replay(events);
    const atoms = replayAtoms(es, events);
    const aimed = sentencesToUse(es, state, atoms, "2026-01-20");
    expect(aimed.every((x) => x.phrase)).toBe(true);
    const offered = aimed.map((x) => x.ex);
    expect(offered.length).toBeGreaterThan(0);
    for (const ex of offered) {
      const c = composed.get(ex.composed);
      if (c === undefined) throw new Error(ex.composed);
      expect(state.completedNodes).toContain(c.node);
      const fresh = pairsAsked(es, c).filter((p) => !atomEstablished(atoms.get(p.atom)) && atoms.get(p.atom)?.seen[pairKey(p)] === undefined);
      expect(fresh.length, ex.id).toBeGreaterThan(0);
      for (const p of fresh) expect(p.value, ex.id).toBeDefined();
    }
  });

  it("asks only of a word the change makes", () => {
    for (const c of composed.values()) {
      const changed = c.forms[es.orthography]?.phrases?.filter((p) => c.forms[es.orthography]?.changed.includes(p.shows)) ?? [];
      expect(pairsAsked(es, c).length).toBeLessThanOrEqual(changed.length);
    }
  });
});

describe("what a pair of words is worth to a phrase's rule", () => {
  const pair = (shows: string, value: string, noun: PhrasePair["noun"]): PhrasePair => ({ atom: "phrase:amod|Gender", shows, decides: `n-${shows}`, value, noun });
  const memory = (took: readonly PhrasePair[]): AtomMemory => ({
    shown: Object.fromEntries(took.map((p, i) => [pairKey(p), `2026-01-0${i + 1}`])),
    seen: {},
    told: {},
    phrase: { needs: { values: true, noun: true }, took: Object.fromEntries(took.map((p) => [pairKey(p), { value: p.value, noun: p.noun }])) },
  }) as unknown as AtomMemory;

  it("is a noun that does not show its own, first", () => {
    expect(phraseWorth(undefined, pair("a", "Fem", "hides"))).toBe(1);
    expect(phraseWorth(undefined, pair("a", "Fem", "shows"))).toBe(0);
  });

  it("is then what would establish it: another value, and such a noun once", () => {
    const one = memory([pair("a", "Fem", "hides")]);
    expect(phraseWorth(one, pair("b", "Masc", "shows"))).toBe(1);
    expect(phraseWorth(one, pair("b", "Fem", "shows"))).toBe(0);
    expect(phraseWorth(memory([pair("a", "Fem", "shows")]), pair("b", "Masc", "shows"))).toBe(0);
  });
});
