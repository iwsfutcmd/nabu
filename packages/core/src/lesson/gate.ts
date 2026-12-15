/**
 * Gate cards (ADR 0173 §2): a sentence of the unit's reserve pool, never seen, produced from its meaning or
 * understood into it. What a gate sentence can test is the compiler's (a sentence's `tests`); which gate a
 * learner is offered, and when, is the learner's (learner/gate.ts). Nothing here shows the answer.
 */
import type { BundleGateTest, BundleLexeme, BundleSentence, BundleUnit, LexemeId, TaggedText, Token } from "@nabu/schema";
import { lexemesById, type CourseView } from "./course.ts";
import type { GateAsk, GateProduce, GateUnderstand } from "./exercise.ts";
import { lexemesOf, sentencePersons } from "./lexemes.ts";
import { promptLevel } from "./situations.ts";

/** One gate sentence with its unit, as the view's track reads it. */
export interface GateSentence {
  readonly sentence: BundleSentence;
  readonly unit: BundleUnit;
}

const pools = new WeakMap<readonly BundleUnit[], readonly GateSentence[]>();

/** Every gate sentence of the view's track, in course order. */
export const gateSentences = (course: CourseView): readonly GateSentence[] => {
  let list = pools.get(course.units);
  if (list === undefined) {
    list = course.units.flatMap((unit) => (unit.gates ?? []).map((sentence) => ({ sentence, unit })));
    pools.set(course.units, list);
  }
  return list;
};

/** Every lexeme a token gives evidence of, zeros no one hears there included: what a test's host or lexeme is looked for in. */
const idsOf = (token: Token): ReadonlySet<LexemeId> => new Set(lexemesOf(token).flatMap((l) => [l.lexeme, ...(l.merged ?? [])]));

/** The lexeme a target names, where it is a lexeme or one of a lexeme's atoms (lexeme:dat|after.endsIn=k: lexeme:dat). */
export const targetLexeme = (target: string): LexemeId | undefined => (target.startsWith("lexeme:") ? (target.split("|")[0]) : undefined);

/**
 * The words a test stands on in a text of the sentence: those of its host (the test's, else every word the
 * sentence's atoms put the target on), writing the target's lexeme where it names one. None where the text
 * does not say (a miss there cannot be placed, and counts as both, §3).
 */
export const testedTokens = (sentence: BundleSentence, test: BundleGateTest, text: TaggedText): readonly number[] => {
  const hosts = test.host !== undefined ? [test.host] : (sentence.atoms ?? []).filter((a) => a.atom === test.target).map((a) => a.host);
  const lexeme = targetLexeme(test.target);
  return text.tokens.flatMap((token, i) => {
    if (token.kind !== "lexical" && token.kind !== "number") return [];
    const ids = idsOf(token);
    const hosted = hosts.length === 0 || hosts.some((h) => ids.has(h));
    return hosted && (lexeme === undefined || ids.has(lexeme)) ? [i] : [];
  });
};

/** A word cited alone: the lexicon's first form of it in the text's orthography (with its pinned readings). */
const citation = (text: TaggedText, lexeme: BundleLexeme): TaggedText | undefined => lexeme.forms?.[text.orthography]?.[0];

/**
 * The hint a production gate may give on the retry after a miss of what it tests (§2): its host works like a
 * word the learner has learned (`like`), which lesson sentences show taking the same target. Both cited as the
 * lexicon spells their lemmas, never in the tested form. None for a test with no host.
 */
export const gateHint = (course: CourseView, sentence: BundleSentence, test: BundleGateTest, like: LexemeId): GateProduce["hint"] => {
  const text = sentence.forms[course.orthography]?.text;
  if (test.host === undefined || text === undefined) return undefined;
  const lexemes = lexemesById(course);
  const word = lexemes.get(test.host);
  const other = lexemes.get(like);
  const w = word === undefined ? undefined : citation(text, word);
  const l = other === undefined ? undefined : citation(text, other);
  return w === undefined || l === undefined ? undefined : { word: w, like: l };
};

/**
 * A gate card for a test of a gate sentence, in one direction; none where the sentence cannot be asked so
 * (production needs an accept set in the target: the sentence's `production`).
 */
export const makeGate = (
  course: CourseView,
  sentence: BundleSentence,
  test: BundleGateTest,
  direction: GateAsk["direction"],
  hint?: GateProduce["hint"],
  also: readonly BundleGateTest[] = [],
): GateProduce | GateUnderstand | undefined => {
  const form = sentence.forms[course.orthography];
  const translation = sentence.translations[course.supportKey];
  if (form === undefined || translation === undefined) return undefined;
  const others = also.filter((t) => t.target !== test.target).map((t) => ({ target: t.target, ...(t.host !== undefined && { host: t.host }), ...(direction === "production" && { tested: testedTokens(sentence, t, form.text) }) }));
  const gate: GateAsk = { target: test.target, direction, ...(test.host !== undefined && { host: test.host }), ...(others.length > 0 && { also: others }) };
  if (direction === "understanding")
    return {
      template: "gate-understand",
      id: `gate-understand:${sentence.id}`,
      item: sentence.id,
      parts: sentence.parts,
      orthography: translation.text.orthography,
      gate,
      prompt: form.text,
      accept: translation.accept,
      canonical: translation.text,
    };
  if (!sentence.production || form.reverse === undefined) return undefined;
  const persons = sentencePersons(sentence);
  const level = promptLevel(course, sentence);
  return {
    template: "gate-produce",
    id: `gate-produce:${sentence.id}`,
    item: sentence.id,
    parts: sentence.parts,
    orthography: course.orthography,
    gate,
    prompt: translation.text,
    ...(persons !== undefined && { persons }),
    ...level,
    accept: form.reverse,
    canonical: form.text,
    tested: testedTokens(sentence, test, form.text),
    ...(hint !== undefined && { hint }),
  };
};
