/**
 * What a typed sentence says of the rules of its phrases (ADR 0172, amendment of 2026-12-30): an adjective's agreement
 * with its noun, a verb's with its subject, a word's side of another. Read off the grade's alignment, word by word, as
 * credit is; logged beside it (`outcome.phrases`), since a log alone cannot be aligned again. The memories are
 * `replayAtoms`'.
 *
 * - Only where the learner supplies the word and nothing on the card says it: a sentence typed from its translation, a
 *   gate, and of a sentence said again of somebody else (`transform`) the words the change makes. Not one typed as
 *   heard, nor one asked by its words' glosses, which name every value and give the order.
 * - A value is right where the word has it, whatever else is wrong of the word (blancas for blanca: its gender is right).
 *   Another value of the same feature is a miss; a misspelling says nothing, nor does a word beside another noun.
 * - Of a value the noun has of its own (its gender), the answer's other words are read first: one of them right, the
 *   others are agreement's misses; all of them on one other value, it is the noun's miss. One word alone may be either.
 */
import type { BundleComposed, BundleLexeme, BundlePhrase, LexemeId, PhraseCredit } from "@nabu/schema";
import { lexemesById, type CourseView } from "../lesson/course.ts";
import { isCorrect, type Exercise, type GateAsk, type Outcome } from "../lesson/exercise.ts";
import { baseIdOf, partIdsOf } from "../lesson/lexemes.ts";
import type { AlignOp, LexemeSwap } from "../match/grade.ts";
import type { CompiledProfile } from "../profile/compile.ts";
import { gateAlsoOf, gateMissOf, unitKey, wordStatuses, type GateMiss, type WordOutcome } from "./credit.ts";

/** A use of a rule, its two words as lexemes. */
export interface PhrasePair {
  readonly atom: string;
  readonly shows: LexemeId;
  readonly decides: LexemeId;
  readonly value?: string | undefined;
  readonly noun?: BundlePhrase["noun"] | undefined;
}

interface PhraseIndex {
  /** Each sentence's uses in the course's orthography (a lesson's, a gate's, a composed one's), by its id. */
  readonly uses: ReadonlyMap<string, readonly BundlePhrase[]>;
  readonly pairs: ReadonlyMap<string, readonly PhrasePair[]>;
}

const indexes = new WeakMap<CourseView, PhraseIndex>();

const indexOf = (course: CourseView): PhraseIndex => {
  const known = indexes.get(course);
  if (known !== undefined) return known;
  const uses = new Map<string, readonly BundlePhrase[]>();
  const pairs = new Map<string, readonly PhrasePair[]>();
  // On every track: a learner may have changed track.
  for (const u of course.allUnits ?? course.units)
    for (const s of [...u.sentences, ...(u.gates ?? []), ...(u.composed ?? [])]) {
      const form = s.forms[course.orthography];
      if (form?.phrases === undefined) continue;
      uses.set(s.id, form.phrases);
      pairs.set(
        s.id,
        form.phrases.flatMap((p) => {
          const [shows, decides] = [p.shows, p.decides].map((i) => (form.text.tokens[i] === undefined ? undefined : baseIdOf(form.text.tokens[i])));
          return shows === undefined || decides === undefined ? [] : [{ atom: p.atom, shows, decides, value: valueOf(p), noun: p.noun }];
        }),
      );
    }
  const index: PhraseIndex = { uses, pairs };
  indexes.set(course, index);
  return index;
};

/**
 * What two uses of a rule may differ by: the value, or its meaning where a word chooses between two by meaning (sk *na*: goal, location).
 * A case a relation asks for is one value by its nature: nothing to tell apart (`phrase:nsubj|as`).
 */
const valueOf = (p: BundlePhrase): string | undefined => (p.atom.endsWith("|as") ? undefined : (p.meaning ?? p.value));

/** The pairs of words each sentence of the course shows a rule of a phrase on, by its id. */
export const phrasePairs = (course: CourseView): ReadonlyMap<string, readonly PhrasePair[]> => indexOf(course).pairs;

/** The pairs a sentence said again of somebody else asks: those a word its change makes shows by its form (its other words are shown). */
export const pairsAsked = (course: CourseView, composed: BundleComposed): readonly PhrasePair[] => {
  const form = composed.forms[course.orthography];
  if (form?.phrases === undefined) return [];
  const changed = new Set(form.changed);
  const pairs = indexOf(course).pairs.get(composed.id) ?? [];
  // A use whose words name no lexeme has no pair, and the two lists run apart: rare enough to ask nothing of it.
  return pairs.length === form.phrases.length ? pairs.filter((_, i) => form.phrases?.[i]?.feature !== undefined && changed.has(form.phrases[i].shows)) : [];
};

type Said = "right" | "wrong" | undefined;

/** What the values a word read back as lexemes was given say of one feature: another value than its own, or its own. */
const saidOf = (swap: LexemeSwap | undefined, feature: string, value: string, lexemes: ReadonlyMap<string, BundleLexeme>): { readonly said: Said; readonly value?: string } => {
  if (swap === undefined) return { said: undefined };
  const brought = (ids: readonly string[]): string | undefined => ids.map((id) => lexemes.get(id)?.realises?.[feature]).find((v) => v !== undefined);
  // The lexemes that differ do not bring it: the word has its own value, right.
  if (brought(swap.expected) === undefined) return { said: "right" };
  const typed = brought(swap.typed);
  if (typed === undefined) return { said: undefined };
  return typed.split(",").some((v) => value.split(",").includes(v)) ? { said: "right" } : { said: "wrong", value: typed };
};

/** Where a word stands among the units typed, by a unit of it found once; undefined where it was not typed, or cannot be told. */
const placeOf = (word: WordOutcome, alignment: readonly AlignOp[], profile: CompiledProfile): number | undefined => {
  const key = unitKey(profile);
  const typed = alignment.flatMap((op) => (op.op === "delete" ? [] : [{ actual: key(op.actual), expected: op.op === "match" ? key(op.expected) : undefined }]));
  for (const unit of profile.units(profile.normalize(word.token.surface)).map(key)) {
    const at = typed.flatMap((t, i) => (t.actual === unit || t.expected === unit ? [i] : []));
    if (at.length === 1) return at[0];
  }
  return undefined;
};

/** A form chosen right among others: the values it takes of a noun's own, which show the noun's (`replayAtoms` takes no more of it). */
const chosen = (ex: Extract<Exercise, { readonly template: "gap-fill" | "spelling-choice" }>, course: CourseView): readonly PhraseCredit[] => {
  const at = ex.before.tokens.length;
  const brings = ex.place === undefined ? undefined : lexemesById(course).get(ex.place)?.realises;
  return (indexOf(course).uses.get(ex.item) ?? []).flatMap((use): readonly PhraseCredit[] => {
    if (use.shows !== at || use.noun === undefined || use.feature === undefined) return [];
    if (ex.place !== undefined && brings?.[use.feature] === undefined) return [];
    const words = [...ex.before.tokens, ...(ex.options[ex.answer]?.tokens ?? []), ...ex.after.tokens];
    const [shows, decides] = [words[at], words[use.decides]].map((t) => (t === undefined ? undefined : baseIdOf(t)));
    return shows === undefined || decides === undefined ? [] : [{ atom: use.atom, shows, decides, ...(use.value !== undefined && { value: use.value }), noun: use.noun, says: "right" }];
  });
};

/** What an answer says of each rule of a phrase its sentence uses, in the sentence's order; none where it says nothing. */
export const phraseCredits = (ex: Exercise, outcome: Outcome, course: CourseView): readonly PhraseCredit[] => {
  if (ex.template === "gap-fill") return ex.asks === "form" && isCorrect(outcome.verdict) ? chosen(ex, course) : [];
  if (ex.template !== "translate-type.l1-l2" && ex.template !== "gate-produce" && ex.template !== "transform") return [];
  const changed = ex.template === "transform" ? new Set(ex.changed) : undefined;
  const uses = indexOf(course).uses.get(ex.template === "transform" ? ex.composed : ex.item) ?? [];
  const profile = course.profiles.get(ex.orthography);
  const alignment = outcome.alignment;
  if (uses.length === 0 || profile === undefined || alignment === undefined || ex.orthography !== course.orthography) return [];
  const lexemes = lexemesById(course);
  const words = new Map(wordStatuses(ex.canonical, alignment, profile, outcome.omitted).map((w) => [w.index, w] as const));
  const right = isCorrect(outcome.verdict);
  const written = (w: WordOutcome | undefined): w is WordOutcome => w !== undefined && w.status !== "absent" && w.status !== "wrong";
  const found: { readonly use: BundlePhrase; readonly said: "right" | "wrong"; readonly value?: string | undefined }[] = [];
  for (const use of uses) {
    const [shows, decides] = [words.get(use.shows), words.get(use.decides)];
    if (shows === undefined || decides === undefined) continue;
    if (use.feature === undefined || use.value === undefined) {
      // A side: the card shows the order of a sentence said again.
      if (changed !== undefined) continue;
      const [a, b] = [placeOf(shows, alignment, profile), placeOf(decides, alignment, profile)];
      if (a === undefined || b === undefined || a === b) continue;
      const kept = a < b === use.shows < use.decides;
      // Accepted the other way round: the course's word for it, and no evidence.
      if (kept || !right) found.push({ use, said: kept ? "right" : "wrong" });
      continue;
    }
    if (changed !== undefined && !changed.has(use.shows)) continue;
    if (!written(decides) || !written(shows)) continue;
    if (shows.status === "right" || shows.status === "spelling") found.push({ use, said: "right" });
    else {
      const { said, value } = saidOf(shows.swap, use.feature, use.value, lexemes);
      if (said !== undefined) found.push({ use, said, value });
    }
  }
  return found.flatMap(({ use, said, value }): readonly PhraseCredit[] => {
    const [shows, decides] = [use.shows, use.decides].map((i) => (ex.canonical.tokens[i] === undefined ? undefined : baseIdOf(ex.canonical.tokens[i])));
    if (shows === undefined || decides === undefined) return [];
    const says = (): PhraseCredit["says"] => {
      if (said === "right") return "right";
      if (use.noun === undefined) return "missed";
      const feature = use.atom.split("|")[1];
      const its = found.filter((f) => f.use.decides === use.decides && f.use.noun !== undefined && f.use.atom.split("|")[1] === feature);
      if (its.some((f) => f.said === "right")) return "missed";
      return its.length > 1 && its.every((f) => f.value === value) ? "noun" : "either";
    };
    const shown = valueOf(use);
    return [{ atom: use.atom, shows, decides, ...(shown !== undefined && { value: shown }), ...(use.noun !== undefined && { noun: use.noun }), says: says() }];
  });
};

/** What an answer to a gate says of a rule of a phrase it tests; undefined where it does not say, or the target is no such rule. */
const saysOf = (credits: readonly PhraseCredit[], asked: Pick<GateAsk, "target" | "host" | "with">): PhraseCredit["says"] | undefined =>
  credits.find((c) => c.atom === asked.target && c.shows === asked.host && c.decides === asked.with)?.says;

/**
 * What a gate missed (`gateMissOf`), a rule of a phrase by what the answer says of it: missed only where the word has
 * another value than the one that decides it asks, or stands on its other side. A wrong word there that says nothing of the
 * rule (misspelled, another word), or that may be the noun's gender not known, misses the word instead.
 */
export const gateMiss = (ex: Exercise, outcome: Outcome, course: CourseView): GateMiss | undefined => {
  const miss = gateMissOf(ex, outcome, course.profiles);
  if (miss?.tested !== true || ex.template !== "gate-produce" || !ex.gate.target.startsWith("phrase:")) return miss;
  // Nothing of the answer lined up: a miss that cannot be placed counts as both, as any gate's.
  if (outcome.alignment?.some((op) => op.op === "match") !== true) return miss;
  if (saysOf(phraseCredits(ex, outcome, course), ex.gate) === "missed") return miss;
  const words = ex.tested.flatMap((i) => (ex.canonical.tokens[i] === undefined ? [] : partIdsOf(ex.canonical.tokens[i])));
  return { tested: false, others: [...new Set([...miss.others, ...words.filter((p) => ex.parts.includes(p))])] };
};

/** What a gate's answer says of the other targets a pass counts for (`gateAlsoOf`), a rule of a phrase as `gateMiss` reads it. */
export const gateAlso = (ex: Exercise, outcome: Outcome, course: CourseView): ReturnType<typeof gateAlsoOf> => {
  const also = gateAlsoOf(ex, outcome, course.profiles);
  if (ex.template !== "gate-produce" || outcome.alignment?.some((op) => op.op === "match") !== true || !also.missed.some((t) => t.startsWith("phrase:"))) return also;
  const credits = phraseCredits(ex, outcome, course);
  return { ...also, missed: also.missed.filter((t) => !t.startsWith("phrase:") || (ex.gate.also ?? []).some((a) => a.target === t && saysOf(credits, a) === "missed")) };
};
