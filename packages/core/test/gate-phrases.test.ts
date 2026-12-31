/**
 * Gates that test the rules of phrases (ADR 0172, amendment of 2026-12-30, step 3; #756), on es's own gate sentences and
 * grader: asked in production alone, on two words never seen together, missed only by another value than the one asked.
 */
import type { LearnerEvent } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { directionsOf, gateSentences, makeGate, createGrader, gradeExercise, type GateProduce } from "../src/lesson/index.ts";
import { surfaceOf } from "../src/text/tagged-text.ts";
import { gateIndex, gateMiss, gateWrites, learnedOf, openGates, pairKey, phrasePairs, readyOf, replay } from "../src/learner/index.ts";
import { gateReserve } from "../src/learner/gate.ts";
import { gateAlso } from "../src/learner/phrases.ts";
import { loadCourse } from "./learner-fixtures.ts";
import { simulate } from "./simulator.ts";

const es = loadCourse("es", "es-Latn/standard");
const grader = createGrader(es);
const pool = gateSentences(es);
const tests = pool.flatMap(({ sentence }) => (sentence.tests ?? []).flatMap((test) => (test.kind === "phrase" ? [{ sentence, test }] : [])));
const cards = tests.flatMap(({ sentence, test }) => {
  const card = makeGate(es, sentence, test, "production");
  return card?.template === "gate-produce" ? [card] : [];
});
const answer = (card: GateProduce, text: string) => gradeExercise(card, { tag: "text", text }, grader);

describe("a gate sentence's tests of a phrase's rules", () => {
  it("are of rules the lessons write, on two words no other text of the track puts together so", () => {
    expect(tests.length).toBeGreaterThan(100);
    const pairs = phrasePairs(es);
    const others = es.units.flatMap((u) => [...u.sentences, ...(u.composed ?? [])]).flatMap((s) => (pairs.get(s.id) ?? []).map((p) => `${p.atom} ${pairKey(p)}`));
    const seen = new Set(others);
    const taught = new Set(others.map((x) => x.split(" ")[0]));
    for (const { sentence, test } of tests) {
      expect(sentence.production, sentence.id).toBe(true);
      expect(taught.has(test.target), test.target).toBe(true);
      expect(seen.has(`${test.target} ${test.host ?? ""} ${test.with ?? ""}`), `${sentence.id} ${test.target}`).toBe(false);
    }
  });

  it("are asked in production alone, on the word that shows the rule", () => {
    expect(directionsOf("phrase:amod|Gender")).toEqual(["production"]);
    expect(directionsOf("lexeme:fem")).toEqual(["production", "understanding"]);
    expect(cards.length).toBe(tests.length);
    for (const { sentence, test } of tests) expect(makeGate(es, sentence, test, "understanding")).toBeUndefined();
    for (const card of cards) {
      expect(card.tested.length, `${card.item} ${card.gate.target}`).toBeGreaterThan(0);
      expect(gateWrites(card, answer(card, surfaceOf(card.canonical)), es.profiles), card.item).not.toBe(false);
    }
  });

  it("come after every other target, and hold back no placement", () => {
    const kinds = [...gateIndex(es).targets.values()];
    const first = kinds.indexOf("phrase");
    expect(first).toBeGreaterThan(0);
    expect(kinds.slice(first).every((k) => k === "phrase")).toBe(true);
    const reserve = gateReserve(es, replay([]));
    expect(reserve.graph.slots.some((s) => s.startsWith("phrase:"))).toBe(false);
    expect([...reserve.tests.values()].flat().some((t) => t.kind === "phrase")).toBe(false);
  });
});

describe("what an answer to such a gate says", () => {
  // An article before a noun, whose other gender's article is as good a word.
  const swapped: Readonly<Record<string, string>> = { el: "la", la: "el", un: "una", una: "un", los: "las", las: "los", El: "La", La: "El", Un: "Una", Una: "Un", Los: "Las", Las: "Los" };
  const found = cards.flatMap((card) => {
    if (card.gate.target !== "phrase:det|Gender") return [];
    const at = card.tested[0] as number;
    const other = swapped[card.canonical.tokens[at]?.surface ?? ""];
    if (other === undefined) return [];
    const text = card.canonical.tokens.map((t, i) => (i === at ? other : t.surface)).join("");
    return [{ card, at, text, miss: gateMiss(card, answer(card, text), es) }];
  });

  it("misses the noun's word, not the rule, where the gender may not be known", () => {
    expect(found.length).toBeGreaterThan(2);
    // One word alone of the noun's gender: the noun's or agreement's, so no miss of the rule.
    const alone = found.filter((f) => f.miss !== undefined && !f.miss.tested);
    expect(alone.length).toBeGreaterThan(0);
    for (const { card, miss } of alone) expect(miss?.others.length, card.item).toBeGreaterThan(0);
  });

  it("misses the rule by a verb in another number, and no other target of a pass by a word misspelled", () => {
    const verb = cards.flatMap((card) => {
      if (card.gate.target !== "phrase:nsubj|Number") return [];
      const at = card.tested[0] as number;
      const other = { cuesta: "cuestan", Cuesta: "Cuestan", viven: "vive", Viven: "Vive", tiene: "tienen", Tiene: "Tienen" }[card.canonical.tokens[at]?.surface ?? ""];
      return other === undefined ? [] : [{ card, outcome: answer(card, card.canonical.tokens.map((t, i) => (i === at ? other : t.surface)).join("")) }];
    })[0];
    if (verb === undefined) throw new Error("no gate on a verb in the third person");
    expect(gateMiss(verb.card, verb.outcome, es)?.tested).toBe(true);
    const wrong = answer(verb.card, verb.card.canonical.tokens.map((t, i) => (i === verb.card.tested[0] ? "zzzz" : t.surface)).join(""));
    expect(gateMiss(verb.card, wrong, es)).toMatchObject({ tested: false });
    const sentence = pool.find((g) => g.sentence.id === verb.card.item)?.sentence;
    if (sentence === undefined) throw new Error(verb.card.item);
    const all = sentence.tests ?? [];
    const lexical = all.find((t) => t.kind !== "phrase");
    if (lexical === undefined) throw new Error(sentence.id);
    const many = makeGate(es, sentence, lexical, "production", undefined, all);
    if (many?.template !== "gate-produce") throw new Error(sentence.id);
    expect(gateAlso(many, verb.outcome, es).missed).toContain("phrase:nsubj|Number");
    expect(gateAlso(many, wrong, es).missed.filter((t) => t.startsWith("phrase:"))).toEqual([]);
  });
});

describe("a learner who follows the app", () => {
  it("passes such gates, and has learned the rule by production", () => {
    const log: LearnerEvent[] = [];
    simulate("es", "es-Latn/standard", 41, 1.3, (e) => log.push(e), { days: 45, gates: true });
    const state = replay(log);
    const rules = [...gateIndex(es).targets].filter(([, kind]) => kind === "phrase").map(([t]) => t);
    const learned = rules.filter((t) => learnedOf(state, t));
    expect(learned.length).toBeGreaterThan(0);
    for (const t of learned) {
      expect(state.gates[t]?.understanding).toEqual([]);
      expect(readyOf(es, state, t)).toBe(true);
    }
    for (const g of openGates(es, state, { today: "2026-03-01" })) {
      if (g.direction === "understanding") expect(g.also.some((t) => t.kind === "phrase")).toBe(false);
      if (g.test.kind === "phrase") expect(g.direction).toBe("production");
    }
  });
});
