/**
 * Credit assignment (gameplan §8.5, ADR 0146) and the outcome → FSRS rating map (§9.2).
 *
 * Each exercise exercises its parts, each by one skill (`skillOf`): a lexeme, a rule and a letter
 * by the card's facet, a feature value by being chosen or read off a form. Per part the outcome is
 * `right`, `wrong`, or `given` (the learner did not have to produce it: the rest of a gap-fill
 * sentence, what the question did not ask of the blank's word, ADR 0132, and what the card cannot
 * show). For typed answers the closest-path alignment decides per word: a lexeme whose word was
 * matched is right even when the answer as a whole was wrong.
 */
import type { BundleLexeme, PartCredit, PartId, SchemeId, TaggedText, Token } from "@nabu/schema";
import { lexemesById, type CourseView } from "../lesson/course.ts";
import type { AlignOp, LexemeForm, LexemeSwap, MissLabel, Verdict } from "../match/grade.ts";
import type { CompiledProfile } from "../profile/compile.ts";
import { isCorrect, type Exercise, type Facet, type Outcome, type SelfRating } from "../lesson/exercise.ts";
import { asksOf, formsOf, skillOf, TEMPLATES } from "../lesson/templates.ts";
import { askedOfToken, baseIdOf, baseOf, featureId, lexemeIdsOf, partIdsOf, wordLexemesOf } from "../lesson/lexemes.ts";

export type Rating = "again" | "hard" | "good" | "easy";

/**
 * How an answer's time compares with the learner's usual for its template, per unit of length
 * (ADR 0096): much slower is "slow", much faster "fast".
 */
export type Pace = "slow" | "usual" | "fast";

/** The facet an exercise of this template exercises (§9.1). */
export const facetOf = (template: Exercise["template"]): Facet => TEMPLATES[template].facet;

const unique = <T>(xs: readonly T[]): readonly T[] => [...new Set(xs)];

const firstToken = (text: TaggedText | undefined): Token | undefined => text?.tokens[0];

/** The parts an answer is credited to: those the exercise asks about, else all of its parts that a card of its kind can show. */
export const creditedParts = (ex: Exercise): readonly PartId[] => askedParts(ex) ?? ex.parts.filter((part) => asksOf(ex.template, part));

/** The reading tradition a reading card names (ADR 0138): its read-script card is that tradition's. */
export const readingOf = (ex: Exercise): SchemeId | undefined =>
  ex.template === "char-read" || ex.template === "reading-feature" || ex.template === "reading-disambiguation" || ex.template === "transcribe" ? ex.tradition : undefined;

/** The parts an exercise asks the learner to produce, pick or pronounce; the rest of its parts were given. */
export const askedParts = (ex: Exercise): readonly PartId[] | undefined => {
  if (ex.template === "complete-translation") {
    const token = firstToken(ex.blank);
    return token === undefined ? undefined : wordLexemesOf(token, new Set(ex.parts));
  }
  // A fill-in asks one thing (ADR 0132): which lexeme (the token's base; every option had the form)
  // or which form (what its form credits, of what the line teaches; every option was the lexeme).
  if (ex.template === "gap-fill" || ex.template === "story-complete") {
    const token = firstToken(ex.options[ex.answer]);
    if (token === undefined) return undefined;
    // A form question about one place of the word (ADR 0159 step 4) credits that place's lexeme alone.
    if (ex.template === "gap-fill" && ex.asks === "form" && ex.place !== undefined) return [ex.place];
    return ex.asks === undefined || ex.asks === "use" ? lexemeIdsOf(token) : askedOfToken(token, ex.asks, new Set(ex.parts));
  }
  // A spelling choice (ADR 0142) asks how one word is written: the word the gap's right option is.
  // A card about a word's letters (its spelling, marks or reading) credits the lexemes it writes: a
  // lexeme merged into it has no letters of its own there (a zero none at all).
  if (ex.template === "spelling-choice") {
    const token = firstToken(ex.options[ex.answer]);
    return token === undefined ? undefined : lexemeIdsOf(token);
  }
  // A word and its parts (ADR 0152), built or taken apart: the word's forms, which the card names.
  // Its other lexemes (its base, a clitic, an article) are given: the card shows each as the course
  // cites it, with what it means, so the answer says nothing of them.
  // A word told apart (ADR 0172 §4, 2) shows its rule known by sight, which is no lexeme's: the atoms' memories take it.
  if (ex.template === "tell-apart") return [];
  if (ex.template === "parts-whole" || ex.template === "word-build") return formsOf(ex.wordParts, new Set(ex.parts));
  // A transformation (ADR 0171) shows its sentence: it asks only the words the change makes, the lexeme put in and
  // its head made again (their lexemes, those merged into a base too, of what the sentence teaches).
  // A sentence said again in another level (ADR 0175) asks likewise the words that level writes otherwise.
  if (ex.template === "transform" || ex.template === "level-change") {
    const taught = new Set(ex.parts);
    return unique(ex.changed.flatMap((i) => (ex.canonical.tokens[i] === undefined ? [] : partIdsOf(ex.canonical.tokens[i]).filter((id) => taught.has(id)))));
  }
  if (ex.template === "whole-parts") return formsOf(ex.solution.flatMap((i) => ex.options[i] ?? []), new Set(ex.parts));
  // A pronunciation card in context (ADR 0095, 0098) asks about one word; the sentence around it is given.
  if (ex.template === "vocalize" || ex.template === "vocalize-build" || ex.template === "transcribe" || ((ex.template === "char-read" || ex.template === "reading-feature") && ex.word !== undefined)) {
    const token = ex.word === undefined ? undefined : ex.prompt.tokens[ex.word];
    return token === undefined ? undefined : lexemeIdsOf(token);
  }
  return undefined;
};

/**
 * The cards that have a whole sentence typed, credited word by word: a word an accepted answer leaves out
 * (a dropped pronoun) is credited as given, though the card asked the whole sentence (`askOf`).
 */
export const TYPED_SENTENCE: ReadonlySet<Exercise["template"]> = new Set<Exercise["template"]>(["translate-type.l1-l2", "listen-type", "compose-gloss", "gate-produce"]);

type TypedSentence = Extract<Exercise, { readonly template: "translate-type.l1-l2" | "listen-type" | "compose-gloss" | "gate-produce" }>;
const isTypedSentence = (ex: Exercise): ex is TypedSentence => TYPED_SENTENCE.has(ex.template);

/**
 * What a typed answer shows of one word of the canonical answer, from its units' labels (ADR 0148):
 * `right` (matched, or a slip alone); `spelling` (orthographic alone: the right sound, the wrong
 * letter); `form` (grammatical or regularised without lexical: the right lexeme in another form, or in
 * its form built by the regular rule where it has one of its own, ADR 0145); a rule left out (ADR 0198)
 * is `spelling` where the rule is the orthography's, else `form`; `scope` (another
 * register's word or form, read back as the lexemes that differ: ADR 0175); `absent` (an optional
 * word the accepted answer the alignment lines up with leaves out, [Yo] hablo answered hablo: the
 * learner had no reason to type it); else `wrong`.
 */
type WordStatus = "right" | "spelling" | "form" | "scope" | "absent" | "wrong";

/**
 * Per word of a typed answer, its status, the units of the word each lined up with in the alignment.
 * Units are compared without case or vowel marks: the displayed words carry the marks a course's
 * vocalization adds (ADR 0053), while the accept sets they are matched against may not, and an
 * accepted answer that leaves out the sentence's first word starts with its second in lower case.
 * Every unit of the accepted answer lined up with has its op (matched, substituted or left out by the
 * learner), so a word none of whose units has one is a word that answer does not have: absent where
 * it is an optional part that answer leaves out (`omitted`, the grade's), else wrong.
 */
export const wordStatuses = (canonical: TaggedText, alignment: readonly AlignOp[], profile: CompiledProfile, omitted: readonly string[] = []): readonly WordOutcome[] => lineUp(canonical, alignment, profile, omitted).words;

export interface WordOutcome {
  readonly token: Token;
  readonly index: number;
  readonly status: WordStatus;
  readonly swap?: LexemeSwap;
  /** The accepted answer has some of its units and not all: a word of several (Han), written in part. */
  readonly partly?: true;
}

/** A unit as words are compared by it: folded, without the marks a course's vocalization adds. */
export const unitKey = (profile: CompiledProfile) => (unit: string): string => {
  const folded = profile.fold(unit);
  return profile.marks?.strip(folded) ?? folded;
};

/** `wordStatuses`, with the units of the accepted answer (as `key` folds them) that are no word's of the canonical one. */
const lineUp = (canonical: TaggedText, alignment: readonly AlignOp[], profile: CompiledProfile, omitted: readonly string[]): { readonly words: readonly WordOutcome[]; readonly others: readonly string[] } => {
  const key = unitKey(profile);
  const optional = new Set(omitted.map(key));
  const byUnit = new Map<string, AlignOp[]>();
  for (const op of alignment) {
    if (op.op === "insert") continue;
    const k = key(op.expected);
    byUnit.set(k, [...(byUnit.get(k) ?? []), op]);
  }
  const out: WordOutcome[] = [];
  for (const [index, token] of canonical.tokens.entries()) {
    if (token.kind !== "lexical" && token.kind !== "number") continue;
    const units = profile.units(profile.normalize(token.surface)).map(key);
    const labels = new Set<MissLabel>();
    let found = units.length > 0;
    let matched = true;
    let some = false;
    let swap: LexemeSwap | undefined;
    let rule: string | undefined;
    // An optional word the accepted answer leaves out: none of its units there, each one it left out.
    if (found && units.every((u) => (byUnit.get(u)?.length ?? 0) === 0 && optional.has(u))) {
      out.push({ token, index, status: "absent" });
      continue;
    }
    for (const u of units) {
      const op = byUnit.get(u)?.shift();
      if (op === undefined) {
        found = false;
        break;
      }
      some = true;
      if (op.op !== "match") matched = false;
      for (const l of op.labels ?? []) labels.add(l);
      if ((op.op === "match" || op.op === "substitute") && op.lexemes !== undefined) swap = op.lexemes;
      if (op.op === "substitute" && op.rule !== undefined) rule = op.rule;
    }
    const only = (allowed: readonly MissLabel[]): boolean => [...labels].every((l) => allowed.includes(l));
    const status: WordStatus = !found
      ? "wrong"
      : matched && only(["slip"])
        ? "right"
        : labels.size > 0 && only(["orthographic", ...(rule?.startsWith("spell:") === true ? (["rule"] as const) : [])])
          ? "spelling"
          : (labels.has("grammatical") || labels.has("regularised") || labels.has("rule")) && !labels.has("lexical")
            ? "form"
            : labels.has("scope") && !labels.has("lexical") && swap !== undefined
              ? "scope"
              : "wrong";
    out.push({ token, index, status, ...(swap !== undefined && { swap }), ...(some && !found && { partly: true as const }) });
  }
  return { words: out, others: [...byUnit].flatMap(([unit, ops]) => ops.map(() => unit)) };
};

/**
 * Of the lexemes of a word (`token`) that the accepted answer's line does not write as the canonical one does,
 * those the line does write (#592): all of them where nothing says otherwise (another spelling, apc l for el;
 * another word). None where the line has no word of its own in its place (`others`: a pronoun dropped). Where it
 * writes the word's base with some of its lexemes and none it does not have (mr आणले for आणलेस, its -स left
 * unmarked), the base and those, by the reading that has the most of them.
 */
const writtenOf = (token: Token, others: readonly string[], spelled: ReadonlyMap<string, readonly LexemeForm[]> | undefined): readonly PartId[] => {
  const ids = partIdsOf(token);
  if (others.length === 0) return [];
  const base = baseIdOf(token);
  const has = new Set<PartId>(ids);
  const readings = others
    .flatMap((unit) => spelled?.get(unit) ?? [])
    .filter((f) => f.lexeme === base && f.regularised !== true)
    .map((f) => new Set<PartId>([f.lexeme, ...(f.merged ?? [])]))
    .filter((written) => [...written].every((id) => has.has(id)));
  if (readings.length === 0) return ids;
  const best = readings.reduce((a, b) => (b.size > a.size ? b : a));
  return ids.filter((id) => best.has(id));
};

/**
 * The feature values a word read back as lexemes got wrong (ADR 0159): those the expected lexemes
 * the answer lacks bring and the typed lexemes in their place do not (shrebna for sherbo: Person=3,
 * never Aspect=Perf or Number=Plur, which both bring). Undefined where the lexicon does not say what
 * they bring.
 */
const swappedValues = (swap: LexemeSwap, lexemes: ReadonlyMap<string, BundleLexeme> | undefined): Readonly<Record<string, string>> | undefined => {
  if (lexemes === undefined) return undefined;
  const brought = (ids: readonly string[]): Record<string, string> => Object.assign({}, ...ids.map((id) => lexemes.get(id)?.realises ?? {})) as Record<string, string>;
  const expected = brought(swap.expected);
  const typed = brought(swap.typed);
  return Object.fromEntries(Object.entries(expected).filter(([name, value]) => typed[name] !== value));
};


/**
 * Per-part credit for one graded answer, each part with the skill the card exercises it by.
 * `profiles` resolves the answer's orthography for word-level credit on typed answers. A part the
 * card cannot show (`asksOf`) is given, whatever the answer. `lexemes` (the course's, by id) says
 * which words have a spelling leftover in the answer's orthography (ADR 0148): a typed word right
 * shows it (`write-script`, right), and a word of the right sound with the wrong letter misses it.
 * A word with no leftover has no spelling to miss: the letters typed are a spelling the norm never
 * uses there (ke for que), or a character that reads alike where the course writes no other (yue),
 * which counts against its correspondence alone (the grade's `correspondences`), and no card could
 * ask the word's spelling again. `spelled` (`spellingsIn`'s `lexemes`) says whose form each spelling is, for an
 * accepted answer whose line leaves an ending out (`writtenOf`); without it such a word is credited whole.
 */
export const creditOf = (ex: Exercise, outcome: Outcome, profiles: ReadonlyMap<string, CompiledProfile>, lexemes?: ReadonlyMap<string, BundleLexeme>, spelled?: ReadonlyMap<string, readonly LexemeForm[]>): readonly PartCredit[] => {
  const right = isCorrect(outcome.verdict);
  const credit = (part: PartId, status: PartCredit["status"]): PartCredit => ({ part, skill: skillOf(ex.template, part), status: asksOf(ex.template, part) ? status : "given" });
  const asked = askedParts(ex);
  if (asked !== undefined) {
    const set = new Set(asked);
    // A word taken apart (ADR 0152) is credited part by part, by the tiles picked: an asked part is right
    // where a tile of it was picked, wrong where none was; a distractor picked counts against nothing the word has.
    const picked = ex.template === "whole-parts" && outcome.picked !== undefined ? new Set(outcome.picked.flatMap((i) => ex.options[i]?.parts ?? [])) : undefined;
    const statusOf = (part: PartId): "right" | "wrong" => (picked === undefined ? (right ? "right" : "wrong") : right || picked.has(part) ? "right" : "wrong");
    return unique([...asked, ...ex.parts]).map((part) => credit(part, set.has(part) ? statusOf(part) : "given"));
  }
  // Typed answers are credited word by word.
  if (isTypedSentence(ex) && outcome.alignment !== undefined) {
    const profile = profiles.get(ex.orthography);
    if (profile !== undefined) {
      const words = new Map<PartId, "right" | "wrong">();
      // A part is wrong if any of its words was wrong.
      const mark = (part: PartId, status: "right" | "wrong"): void => {
        if (words.get(part) !== "wrong") words.set(part, status);
      };
      const script = new Map<PartId, "right" | "wrong">();
      const leftover = (part: PartId): boolean => (lexemes?.get(part)?.leftovers?.spelling as readonly string[] | undefined)?.includes(ex.orthography) === true;
      // The lexemes of the words the accepted answer leaves out: never typed, so neither right nor wrong,
      // unless a word it has carries them too. A gate's answer accepted on a line that does not write a word of
      // the sentence (chg's pronoun dropped, the copula left out: 0173's rulings of 2026-12-15) is no evidence of
      // it either. Elsewhere such a word is credited for what the line writes of it (`writtenOf`, #592): a line may
      // only spell it otherwise (apc l for el).
      const absent = new Set<PartId>();
      const typed = new Set<PartId>();
      const unwritten = right && ex.template === "gate-produce";
      const { words: lined, others } = lineUp(ex.canonical, outcome.alignment, profile, outcome.omitted ?? []);
      for (const { token, status: was, swap, partly } of lined) {
        const status = unwritten && was === "wrong" ? "absent" : was;
        // The word's lexemes, those merged into its base too (ADR 0159).
        const ids = partIdsOf(token);
        const base = baseIdOf(token);
        const written = new Set(status === "absent" ? [] : right && status === "wrong" && partly !== true ? writtenOf(token, others, spelled) : ids);
        for (const id of ids) (written.has(id) ? typed : absent).add(id);
        if (status === "absent") continue;
        if (status === "right" || status === "spelling") {
          for (const id of ids) mark(id, "right");
          if (status === "right") for (const id of ids) if (leftover(id) && script.get(id) !== "wrong") script.set(id, "right");
          // Missed only where there is a spelling to miss: the word's leftover (a homophone
          // character too: yue's is a leftover where the course has another character read alike).
          if (status === "spelling" && base !== undefined && leftover(base)) script.set(base, "wrong");
        } else if (status === "form" && base !== undefined) {
          // The right lexeme in another form (or its form built by the regular rule: hacido for hecho, the form
          // missed): the form's values, and what else the token writes, missed;
          // where the word is read back as lexemes (ADR 0159), only those the answer put another in place
          // of, and the values they bring that the typed ones do not (the stem and a prefix got right stay right).
          mark(base, "right");
          const missed = swap === undefined ? undefined : new Set(swap.expected);
          const values = swap === undefined ? undefined : swappedValues(swap, lexemes);
          for (const id of ids) if (id !== base) mark(id, missed === undefined || missed.has(id) ? "wrong" : "right");
          for (const [name, said] of Object.entries(baseOf(token)?.feats ?? {}))
            for (const value of said.split(",")) mark(featureId(name, value), values === undefined || values[name] === value ? "wrong" : "right");
        } else if (status === "scope" && swap !== undefined) {
          // Another register's word or form (ADR 0175): the lexemes the answer has another register's in place of
          // missed, the rest right (kopiné for kopinipun: the krama -ipun missed, the noun right).
          const missed = new Set(swap.expected);
          for (const id of ids) mark(id, missed.has(id) ? "wrong" : "right");
        } else for (const id of ids) mark(id, "wrong");
      }
      // What no word carries (a rule, a value no word missed) follows the answer: shown where the
      // miss was only a slip or a spelling.
      const labels = outcome.labels ?? [];
      const rest: "right" | "wrong" = right || (labels.length > 0 && labels.every((l) => l === "slip" || l === "orthographic")) ? "right" : "wrong";
      const credits = ex.parts.map((part) => credit(part, absent.has(part) && !typed.has(part) ? "given" : right ? "right" : (words.get(part) ?? rest)));
      const scripted = [...script].map(([part, status]): PartCredit => ({ part, skill: "write-script", status }));
      return [...credits, ...scripted];
    }
  }
  // Speech (Phase 9): the words said wrong are debited, the words said well credited, even when the
  // whole was only close. Parts not tied to a word follow the verdict.
  if ((ex.template === "speak" || ex.template === "listen-speak") && outcome.offTokens !== undefined && outcome.verdict !== "WRONG") {
    const off = new Set(outcome.offTokens.flatMap((i) => (ex.prompt.tokens[i] === undefined ? [] : partIdsOf(ex.prompt.tokens[i]))));
    const said = new Set(ex.prompt.tokens.flatMap((t) => partIdsOf(t)));
    return ex.parts.map((part) => credit(part, off.has(part) ? "wrong" : said.has(part) ? "right" : right ? "right" : "wrong"));
  }
  return ex.parts.map((part) => credit(part, right ? "right" : "wrong"));
};

/**
 * What a gate missed (ADR 0173 §3): what it tests (`tested`), and the other parts the answer got wrong
 * (`others`, the lexemes of the words wrong elsewhere: each is bumped and suspended until re-confirmed). A
 * production gate places the miss by the alignment, word by word (`wordStatuses`); a miss it cannot place
 * (nothing lined up, a word wrong nowhere though the answer is, a gate whose target stands on no word it
 * can find) and every miss in understanding (typed in the support language, which places nothing of the
 * target) count as both, every other part of the sentence bumped. Undefined for an answer accepted.
 */
export interface GateMiss {
  readonly tested: boolean;
  readonly others: readonly PartId[];
}

export const gateMissOf = (ex: Exercise, outcome: Outcome, profiles: ReadonlyMap<string, CompiledProfile>): GateMiss | undefined => {
  if ((ex.template !== "gate-produce" && ex.template !== "gate-understand") || isCorrect(outcome.verdict)) return undefined;
  const own = new Set<PartId>(ex.gate.target.startsWith("lexeme:") ? [ex.gate.target.split("|")[0] as PartId] : []);
  const both: GateMiss = { tested: true, others: ex.parts.filter((p) => !own.has(p)) };
  if (ex.template === "gate-understand") return both;
  const profile = profiles.get(ex.orthography);
  if (profile === undefined || outcome.alignment === undefined || ex.tested.length === 0 || !outcome.alignment.some((op) => op.op === "match")) return both;
  const statuses = wordStatuses(ex.canonical, outcome.alignment, profile, outcome.omitted);
  const tested = new Set(ex.tested);
  const missed = statuses.filter((w) => w.status !== "right" && w.status !== "absent");
  if (missed.length === 0) return both;
  const testedMissed = missed.some((w) => tested.has(w.index));
  const others = unique(missed.filter((w) => !tested.has(w.index)).flatMap((w) => partIdsOf(w.token))).filter((p) => !own.has(p) && ex.parts.includes(p));
  return { tested: testedMissed, others };
};

/**
 * Whether a production gate's answer writes what the gate tests (ADR 0173, Rulings of 2026-12-15): aligned
 * against the accepted line nearest it, every word the test stands on (`tested`) right. An accepted line may
 * leave the tested word out (chg s.cv07.20 biz šahardä·miz takes šahardä·miz, its pronoun dropped, and biz
 * šahardä, its copula left out beside its pronoun): an answer on such a line is right, and no evidence of the
 * target; nor is a miss that wrote another form or nothing where the target stands. Undefined where it cannot
 * be told: an understanding gate (typed in the support language, which writes nothing of the target), no
 * alignment, no profile, or a target on no word the card could find; that counts as written, as before.
 */
export const gateWrites = (ex: Exercise, outcome: Outcome, profiles: ReadonlyMap<string, CompiledProfile>): boolean | undefined => {
  if (ex.template !== "gate-produce" || ex.tested.length === 0 || outcome.alignment === undefined) return undefined;
  const profile = profiles.get(ex.orthography);
  if (profile === undefined) return undefined;
  const tested = new Set(ex.tested);
  return wordStatuses(ex.canonical, outcome.alignment, profile, outcome.omitted)
    .filter((w) => tested.has(w.index))
    .every((w) => w.status === "right");
};

/**
 * What a gate's answer says of the other targets a pass counts for (`gate.also`, #101), as `gateWrites` and
 * `gateMissOf` say of its own: right, those it does not write on their words (no pass counts for them); not
 * accepted, those it missed on their words (each waits as after a miss). A miss the alignment cannot place,
 * or any miss of an understanding gate, misses them all; where a target's words cannot be told, an answer
 * accepted writes it.
 */
export const gateAlsoOf = (ex: Exercise, outcome: Outcome, profiles: ReadonlyMap<string, CompiledProfile>): { readonly unwritten: readonly string[]; readonly missed: readonly string[] } => {
  if ((ex.template !== "gate-produce" && ex.template !== "gate-understand") || ex.gate.also === undefined) return { unwritten: [], missed: [] };
  const also = ex.gate.also;
  const right = isCorrect(outcome.verdict);
  const all = also.map((a) => a.target);
  if (ex.template === "gate-understand") return right ? { unwritten: [], missed: [] } : { unwritten: [], missed: all };
  const profile = profiles.get(ex.orthography);
  if (profile === undefined || outcome.alignment === undefined || (!right && !outcome.alignment.some((op) => op.op === "match"))) return right ? { unwritten: [], missed: [] } : { unwritten: [], missed: all };
  const statuses = wordStatuses(ex.canonical, outcome.alignment, profile, outcome.omitted);
  const on = (a: (typeof also)[number]): typeof statuses => statuses.filter((w) => a.tested?.includes(w.index) === true);
  if (right) return { unwritten: also.filter((a) => (a.tested?.length ?? 0) > 0 && !on(a).every((w) => w.status === "right")).map((a) => a.target), missed: [] };
  if (!statuses.some((w) => w.status !== "right" && w.status !== "absent")) return { unwritten: [], missed: all };
  return { unwritten: [], missed: also.filter((a) => (a.tested?.length ?? 0) === 0 || on(a).some((w) => w.status !== "right" && w.status !== "absent")).map((a) => a.target) };
};

/**
 * Whether the course practises a skill (ADR 0071: its `facets`): a word's spelling leftover is
 * credited by write-script (ADR 0148), which a course that does not write (lzh) never asks.
 */
export const practised = (course: CourseView, skill: string): boolean => skill !== "write-script" || course.facets === undefined || course.facets.includes("write-script");

/**
 * The outcome of an answer exactly right: what the card's answer is, and, for a typed answer, every
 * unit of its canonical text matched (as the grade lines up an answer typed as shown).
 */
export const rightOutcome = (ex: Exercise, profiles: ReadonlyMap<string, CompiledProfile>): Outcome => {
  if (ex.template !== "translate-type.l1-l2" && ex.template !== "listen-type" && ex.template !== "compose-gloss" && ex.template !== "gate-produce") return { verdict: "CORRECT", notes: [] };
  const profile = profiles.get(ex.orthography);
  // Tests hand in cards of their own making, some with no canonical answer.
  const tokens = (ex as { readonly canonical?: TaggedText }).canonical?.tokens;
  if (profile === undefined || tokens === undefined) return { verdict: "CORRECT", notes: [] };
  const alignment = tokens
    .filter((t) => t.kind === "lexical" || t.kind === "number")
    .flatMap((t) => profile.units(profile.normalize(t.surface)).map((unit): AlignOp => ({ op: "match", expected: unit, actual: unit, kind: "exact" })));
  return { verdict: "CORRECT", notes: [], alignment, labels: [] };
};

/**
 * What an answer exactly right to a card is credited, as the player logs it (`creditOf` with a
 * right outcome, the skills the course does not practise left out): the parts it shows, each by its
 * skill; the given ones only with `given`. A typed sentence also shows the spelling of each of its
 * words that has a leftover (ADR 0148). The one notion of what a card can credit: the planner aims
 * cards by it (what is due, what a word lacks), and what is due is what some card can credit.
 */
export const rightCredits = (course: CourseView, ex: Exercise, given = false): readonly PartCredit[] =>
  creditOf(ex, rightOutcome(ex, course.profiles), course.profiles, lexemesById(course)).filter((c) => (given || c.status !== "given") && practised(course, c.skill));

/**
 * The rating that goes to FSRS (§9.2, ADR 0096). Learners never rate themselves, except speaking at
 * tier 0: the answer says how recall went. Right is Good; right but slow, or with a slip (typo,
 * marks, variant, provisional, IME), is Hard; right, fast and typed from memory is Easy, which the
 * fold grants only to a card already sure. A right answer after a hint (a word's meaning looked up
 * on the card before answering, D16) is Hard at best: §9.2's Good is for an answer with no hint.
 */
export const ratingOf = (
  status: PartCredit["status"],
  verdict: Verdict,
  notes: readonly string[],
  pace: Pace,
  selfRating?: SelfRating,
  typed = false,
  hinted = false,
): Rating | undefined => {
  const rating = unhintedRating(status, verdict, notes, pace, selfRating, typed);
  return hinted && (rating === "good" || rating === "easy") ? "hard" : rating;
};

const unhintedRating = (status: PartCredit["status"], verdict: Verdict, notes: readonly string[], pace: Pace, selfRating: SelfRating | undefined, typed: boolean): Rating | undefined => {
  if (status === "given") return undefined;
  if (status === "wrong") return "again";
  if (selfRating !== undefined) return selfRating === "again" ? "again" : selfRating;
  if (verdict === "CORRECT" || verdict === "CORRECT_ALT") {
    if (pace === "slow" || notes.includes("pairs-mistakes")) return "hard";
    return pace === "fast" && typed ? "easy" : "good";
  }
  return "hard";
};
