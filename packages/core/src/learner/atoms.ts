/**
 * A memory for each atom of a rule (ADR 0172 §2, §6; step 5): how an ending or a sound change comes out, and
 * whether the learner makes it on words they have never seen it on. A projection of its own over the log and the
 * bundle, as the game's is (`replayGame`): the learner state's fold reads no bundle, and copies its state at every
 * event, so what grows with the atoms stays out of it. Nothing here is stored or logged: an old log gives it too.
 *
 * - **Seen** (§2, 3): the words the learner met with the atom: shown by any card or story line (`displayed`), or written right.
 * - **Shown**: a first try, unhinted, that had the learner supply the word (`supplies`), credited right, on a word
 *   never seen with the atom. Each word that shows it counts from a later local date than the last.
 * - **Established**: shown on two words. From then on a right answer on a word already seen is a review of it too; before
 *   that it counts for the word alone.
 * - **Known**: established, and its recall above the target now.
 * - **Told apart** (§4, 2): the word's right spelling chosen, on a first try and unhinted, among what it would be with the
 *   atom come out otherwise: known by sight, which shows and maintains nothing here.
 * - **Missed**: a first try whose credit misses the atom's own lexeme (*parkga* for *parkka*), where the sentence
 *   has one atom of that lexeme: with two the log does not say which. A rule's own branch (a sound change) names no
 *   lexeme, so no miss is pinned on it, as ADR 0159 has it.
 *
 * **A phrase's rule** (the amendment of 2026-12-30: an adjective agrees with its noun, a subject stands before its
 * verb) is kept so too, by what the log says of it (`outcome.phrases`, learner/phrases.ts), with three differences:
 * a new instance is a pair of words never seen together in that relation (`pairKey`); two establish it only where
 * they take different values, one of them, of a value a noun has of its own, with a noun that does not show it; and
 * a miss that may be the noun's is the rule's only once the learner has shown they know the noun's. That is the
 * memory of the noun's part (`lexeme:mano|Gender`), kept beside the rules'. A rule the course writes with one value
 * alone chooses nothing, and has no memory.
 *
 * What counts as an atom is what a gate tests as a rule's: an allomorph, a rule's branch, an affix, and a spelling
 * rule's in the orthography answered in. Not a closed-class word or one word's own form (a lexeme's memories), nor a
 * reading's (a typed answer writes no reading). REVIEW: the grades are FSRS's Good and Again, as a first guess.
 */
import type { AnswerSubmitted, BundleAtom, BundleGateTest, BundleSentence, DisplayedLexeme, LearnerEvent, LexemeId, PhraseCredit, TaggedText, Token } from "@nabu/schema";
import type { CourseView } from "../lesson/course.ts";
import { targetLexeme } from "../lesson/gate.ts";
import { baseIdOf, lexemesOf } from "../lesson/lexemes.ts";
import { phrasePairs, type PhrasePair } from "./phrases.ts";
import { withRevisions } from "./revisions.ts";
import { compareEvents, DESIRED_RETENTION, recallOf, reviewed, supplies, type StoredCard } from "./state.ts";

/** Words never seen with an atom that must show it before it is established (ADR 0172, ruling 3). */
export const ESTABLISHING_HOSTS = 2;

export interface AtomMemory {
  /** The words the learner has met the atom on, each with the local date they first did. */
  readonly seen: Readonly<Record<LexemeId, string>>;
  /** The words that showed it, each with the local date: in order, each later than the last. */
  readonly shown: Readonly<Record<LexemeId, string>>;
  /** The words it was told apart on, each with the local date. */
  readonly told: Readonly<Record<LexemeId, string>>;
  /** Its FSRS card, from the first word that showed it. */
  readonly card?: StoredCard | undefined;
  /** Of a phrase's rule, whose `seen` and `shown` are pairs of words (`pairKey`): what each pair that showed it took, and what the two that establish it must differ in. */
  readonly phrase?: PhraseShown | undefined;
}

export interface PhraseShown {
  readonly needs: PhraseNeeds;
  readonly took: Readonly<Record<string, Pick<PhraseCredit, "value" | "noun">>>;
}

/** What establishes a phrase's rule beside two pairs: two values, where it has values; a noun that hides its own or misleads. */
export interface PhraseNeeds {
  readonly values: boolean;
  readonly noun: boolean;
}

/** A pair of words in a relation, as a memory's `seen` and `shown` name it: the word that shows the rule, then the one that decides. */
export const pairKey = (pair: Pick<PhrasePair, "shows" | "decides">): string => `${pair.shows} ${pair.decides}`;

/** The part of a noun a phrase's rule reads of it: its gender (`lexeme:mano|Gender`). */
export const nounPart = (credit: Pick<PhraseCredit, "atom" | "decides">): string => `${credit.decides}|${credit.atom.split("|")[1] ?? ""}`;

export type AtomMemories = ReadonlyMap<string, AtomMemory>;

/** Whether an atom was shown on enough new words (§2); a phrase's rule, on two pairs that differ as it needs. */
export const atomEstablished = (memory: AtomMemory | undefined): boolean => {
  if (memory === undefined || Object.keys(memory.shown).length < ESTABLISHING_HOSTS) return false;
  if (memory.phrase === undefined) return true;
  const { needs, took } = memory.phrase;
  const all = Object.values(took);
  const telling = (x: Pick<PhraseCredit, "noun">): boolean => x.noun === "hides" || x.noun === "misleads";
  return all.some((a, i) => all.slice(i + 1).some((b) => (!needs.values || a.value !== b.value) && (!needs.noun || telling(a) || telling(b))));
};

/** Whether an atom is known at `now`: established, and still recalled. */
export const atomKnown = (memory: AtomMemory | undefined, now: string): boolean =>
  atomEstablished(memory) && memory?.card !== undefined && recallOf(memory.card, now) >= DESIRED_RETENTION;

/** Whether a pair more would establish a phrase's rule, or would tell most of one not shown yet: with a noun that does not show its own. */
export const phraseWorth = (memory: AtomMemory | undefined, pair: PhrasePair): number => {
  const took = memory?.phrase?.took;
  if (memory?.phrase === undefined || took === undefined || Object.keys(took).length === 0) return pair.noun === "hides" || pair.noun === "misleads" ? 1 : 0;
  const key = pairKey(pair);
  const more = { ...memory, shown: { ...memory.shown, [key]: "" }, phrase: { ...memory.phrase, took: { ...took, [key]: { ...(pair.value !== undefined && { value: pair.value }), ...(pair.noun !== undefined && { noun: pair.noun }) } } } };
  return atomEstablished(more) ? 1 : 0;
};

/** The rules of phrases a course teaches, each with what establishes it. */
export const phraseRules = (course: CourseView): ReadonlyMap<string, PhraseNeeds> => atomIndex(course).phrases;

/**
 * Whether a session's plan reads the rules' memories (`plan`'s `atoms`): the course has words to build, or sentences composed by
 * its rules that show a phrase's. The caller replays the log for them only then.
 */
export const remembersRules = (course: CourseView): boolean => course.builds === true || (phraseRules(course).size > 0 && course.units.some((u) => (u.composed ?? []).length > 0));

interface AtomIndex {
  /** The atoms each sentence writes, by its id (a lesson's, a gate's, a composed one's; a word's to build), on which word. */
  readonly bySentence: ReadonlyMap<string, readonly BundleAtom[]>;
  /** Every lexeme each sentence writes. */
  readonly lexemes: ReadonlyMap<string, ReadonlySet<LexemeId>>;
  /** Every atom the course writes on a word, whichever sentence does. */
  readonly byHost: ReadonlyMap<LexemeId, ReadonlySet<string>>;
  /** What each word to tell apart asks, by its id. */
  readonly contrasts: ReadonlyMap<string, BundleAtom>;
  /** The rules of phrases the course teaches, each with what establishes it. */
  readonly phrases: ReadonlyMap<string, PhraseNeeds>;
  /** Where each sentence uses them, by its id. */
  readonly phrasesIn: ReadonlyMap<string, readonly PhrasePair[]>;
  /** Every pair the course writes, by the word that shows its rule. */
  readonly pairsOf: ReadonlyMap<LexemeId, readonly PhrasePair[]>;
}

const RULES: ReadonlySet<BundleGateTest["kind"]> = new Set<BundleGateTest["kind"]>(["allomorph", "rule", "affix", "spell"]);

const indexes = new WeakMap<CourseView, AtomIndex>();

/** What a word is made of: two words alike in it take the same atoms. */
const madeOf = (token: Token): string => JSON.stringify(lexemesOf(token).map((l) => [l.lexeme, l.merged ?? [], l.feats ?? {}]));

const lexicalOf = (text: TaggedText | undefined): readonly Token[] => (text?.tokens ?? []).filter((t) => t.kind === "lexical");

/** The rules of phrases the course's lessons teach, and the pairs its sentences write them on. */
const phraseIndex = (course: CourseView): Pick<AtomIndex, "phrases" | "phrasesIn" | "pairsOf"> => {
  const pairs = phrasePairs(course);
  const taught = new Map<string, { readonly values: Set<string>; noun: boolean }>();
  for (const s of (course.allUnits ?? course.units).flatMap((u) => u.sentences))
    for (const { atom, value, noun } of pairs.get(s.id) ?? []) {
      const had = taught.get(atom) ?? { values: new Set<string>(), noun: false };
      if (value !== undefined) had.values.add(value);
      if (noun !== undefined) had.noun = true;
      taught.set(atom, had);
    }
  const phrases = new Map([...taught].filter(([, t]) => t.values.size !== 1).map(([atom, t]) => [atom, { values: t.values.size > 1, noun: t.noun }] as const));
  const phrasesIn = new Map<string, readonly PhrasePair[]>();
  const pairsOf = new Map<LexemeId, Map<string, PhrasePair>>();
  for (const [id, all] of pairs) {
    const own = all.filter((p) => phrases.has(p.atom));
    phrasesIn.set(id, own);
    for (const p of own) pairsOf.set(p.shows, (pairsOf.get(p.shows) ?? new Map<string, PhrasePair>()).set(`${p.atom} ${p.decides}`, p));
  }
  return { phrases, phrasesIn, pairsOf: new Map([...pairsOf].map(([id, byPair]) => [id, [...byPair.values()]] as const)) };
};

/** The course's atoms, on every track (a learner may have changed track), worked out once. */
const atomIndex = (course: CourseView): AtomIndex => {
  const known = indexes.get(course);
  if (known !== undefined) return known;
  const units = course.allUnits ?? course.units;
  const orthography = course.orthography;
  const spelling = `spell:${orthography}|`;
  const atoms = new Set(
    units
      .flatMap((u) => u.gates ?? [])
      .flatMap((s) => s.tests ?? [])
      .filter((t) => RULES.has(t.kind) && (t.kind !== "spell" || t.target.startsWith(spelling)))
      .map((t) => t.target),
  );
  const bySentence = new Map<string, readonly BundleAtom[]>();
  const lexemes = new Map<string, ReadonlySet<LexemeId>>();
  const lexemesIn = (tokens: readonly Token[]): ReadonlySet<LexemeId> => new Set(tokens.flatMap(lexemesOf).flatMap((l) => [l.lexeme, ...(l.merged ?? [])]));
  const byHost = new Map<LexemeId, Set<string>>();
  const byWord = new Map<string, readonly BundleAtom[]>();
  for (const s of units.flatMap((u): readonly BundleSentence[] => [...u.sentences, ...(u.gates ?? [])])) {
    const pairs = (s.atoms ?? []).filter((p) => atoms.has(p.atom));
    bySentence.set(s.id, pairs);
    for (const { atom, host } of pairs) byHost.set(host, (byHost.get(host) ?? new Set()).add(atom));
    // A sentence says which lexeme an atom stands on, not which token: a lexeme written once has them all.
    const tokens = lexicalOf(s.forms[orthography]?.text);
    lexemes.set(s.id, lexemesIn(tokens));
    for (const token of tokens) {
      const host = baseIdOf(token);
      if (host !== undefined && tokens.filter((t) => baseIdOf(t) === host).length === 1) byWord.set(madeOf(token), pairs.filter((p) => p.host === host));
    }
  }
  // A composed sentence's words give its atoms where the course writes the same word; of a rule on a new word it says itself (§4, 4).
  for (const c of units.flatMap((u) => u.composed ?? [])) {
    const form = c.forms[orthography];
    const tokens = lexicalOf(form?.text);
    lexemes.set(c.id, lexemesIn(tokens));
    const pairs = tokens.flatMap((t) => byWord.get(madeOf(t)) ?? []);
    // Another track's lessons may write the word that is new on this one.
    const own = (form?.atoms ?? []).filter((p) => atoms.has(p.atom) && !pairs.some((x) => x.atom === p.atom && x.host === p.host));
    bySentence.set(c.id, [...pairs, ...own]);
  }
  // A word to build that the course never writes (§4) says what it shows in each orthography.
  for (const b of units.flatMap((u) => u.builds ?? [])) {
    const form = b.forms[orthography];
    if (form === undefined) continue;
    lexemes.set(b.id, lexemesIn(form.text.tokens));
    bySentence.set(b.id, form.atoms.flatMap((atom) => (atoms.has(atom) ? [{ atom, host: b.host }] : [])));
  }
  // A word to tell apart is one the lessons write, with the atoms it has there.
  const contrasts = new Map<string, BundleAtom>();
  for (const c of units.flatMap((u) => u.contrasts ?? [])) {
    const form = c.forms[orthography];
    if (form === undefined || !atoms.has(c.atom)) continue;
    const pair = { atom: c.atom, host: c.host };
    const pairs = form.text.tokens.flatMap((t) => byWord.get(madeOf(t)) ?? []);
    contrasts.set(c.id, pair);
    lexemes.set(c.id, lexemesIn(form.text.tokens));
    bySentence.set(c.id, pairs.some((p) => p.atom === c.atom) ? pairs : [...pairs, pair]);
  }
  const index: AtomIndex = { bySentence, lexemes, byHost, contrasts, ...phraseIndex(course) };
  indexes.set(course, index);
  return index;
};

/** The atoms an exercise's sentence writes (or its word, of one to build or tell apart), each on its word. */
export const atomsOf = (course: CourseView, ex: { readonly item: string; readonly composed?: string | undefined }): readonly BundleAtom[] =>
  atomIndex(course).bySentence.get(ex.composed ?? ex.item) ?? [];

interface Draft {
  readonly seen: Record<LexemeId, string>;
  readonly shown: Record<LexemeId, string>;
  readonly told: Record<LexemeId, string>;
  card?: StoredCard;
  phrase?: { readonly needs: PhraseNeeds; readonly took: Record<string, Pick<PhraseCredit, "value" | "noun">> };
}

/** What an answer says of an atom: supplied right, missed, or nothing. */
const saysOf = (e: AnswerSubmitted, pair: BundleAtom, pairs: readonly BundleAtom[]): "right" | "missed" | undefined => {
  const statusOf = (part: string | undefined) => (part === undefined ? undefined : e.outcome.parts.find((c) => c.part === part)?.status);
  const lexeme = targetLexeme(pair.atom);
  const own = statusOf(lexeme);
  const host = statusOf(pair.host);
  // A word built from its parts (§4) credits its endings alone, its own word being given: built right, it shows every
  // rule it asks, a sound change among them, which no lexeme of the answer's stands for.
  if (e.exercise.template === "word-build" && lexeme === undefined) return e.outcome.parts.some((c) => c.status === "right") && e.outcome.parts.every((c) => c.status !== "wrong") ? "right" : undefined;
  if (own === "wrong") return pairs.filter((p) => targetLexeme(p.atom) === lexeme).length === 1 ? "missed" : undefined;
  return host !== "wrong" && (own === "right" || host === "right") ? "right" : undefined;
};

/** The memory of every atom the learner has met, from one course's whole log, in any order and with any duplicates. */
export const replayAtoms = (course: CourseView, events: readonly LearnerEvent[]): AtomMemories => {
  const { bySentence, lexemes: lexemesOfSentence, byHost, contrasts, phrases, phrasesIn, pairsOf } = atomIndex(course);
  const memories = new Map<string, Draft>();
  const of = (atom: string): Draft => {
    let memory = memories.get(atom);
    if (memory === undefined) {
      const needs = phrases.get(atom);
      memory = { seen: {}, shown: {}, told: {}, ...(needs !== undefined && { phrase: { needs, took: {} } }) };
      memories.set(atom, memory);
    }
    return memory;
  };
  /**
   * What an event displayed, as pairs met. The log names the lexemes displayed, not which stood together. The
   * event's sentence says which of its own do; a word and an ending not both of it (an option's) count as met together
   * where the course writes them so. A sound change or a spelling names no lexeme: the sentence says whether it stands
   * there, and a story line, which is no such sentence, counts as writing it. An atom is so taken as met a little early
   * at times, never as new when it is not.
   */
  const see = (displayed: readonly DisplayedLexeme[], id: string | undefined, date: string): void => {
    const shown = new Set(displayed.map((d) => d.lexeme));
    const pairs = id === undefined ? undefined : bySentence.get(id);
    const own = id === undefined ? undefined : lexemesOfSentence.get(id);
    for (const host of shown)
      for (const atom of byHost.get(host) ?? []) {
        const lexeme = targetLexeme(atom);
        const written = id === undefined ? lexeme === undefined : pairs?.some((p) => p.atom === atom && p.host === host) === true;
        const beside = lexeme !== undefined && shown.has(lexeme) && !(own?.has(host) === true && own.has(lexeme));
        if (written || beside) meet(atom, host, date);
      }
    // A phrase's two words likewise: the sentence's own pairs, and those the course writes of words it does not have.
    const together = id === undefined ? undefined : phrasesIn.get(id);
    for (const word of shown)
      for (const pair of pairsOf.get(word) ?? []) {
        if (!shown.has(pair.decides)) continue;
        const written = together?.some((p) => p.atom === pair.atom && pairKey(p) === pairKey(pair)) ?? id === undefined;
        if (written || !(own?.has(pair.shows) === true && own.has(pair.decides))) meet(pair.atom, pairKey(pair), date);
      }
  };
  /** Every pair a sentence writes, met. */
  const meetAll = (id: string, date: string): void => {
    for (const { atom, host } of bySentence.get(id) ?? []) meet(atom, host, date);
    for (const p of phrasesIn.get(id) ?? []) meet(p.atom, pairKey(p), date);
  };
  const meet = (atom: string, host: string, date: string): void => void (of(atom).seen[host] ??= date);
  let session = "";
  let rated = new Set<string>();
  const applied = new Set<string>();
  for (const e of withRevisions(events).sort(compareEvents)) {
    if (applied.has(e.id)) continue;
    applied.add(e.id);
    switch (e.type) {
      case "progress_reset":
        memories.clear();
        session = "";
        break;
      case "story_line_read":
        see(e.displayed, undefined, e.localDate);
        break;
      case "exercise_presented":
      case "exercise_skipped":
      case "answer_submitted": {
        const sentence = e.exercise.composed ?? e.exercise.item;
        const pairs = bySentence.get(sentence) ?? [];
        if (e.type === "answer_submitted") {
          if (e.session !== session) [session, rated] = [e.session, new Set()];
          answer(e, pairs, of, rated);
          phraseAnswer(e, phrases, of, (part) => memories.get(part), rated);
          const told = e.exercise.template === "tell-apart" ? contrasts.get(sentence) : undefined;
          if (told !== undefined && e.attempt === 1 && e.input.hinted !== true && e.outcome.kind === "CORRECT") of(told.atom).told[told.host] ??= e.localDate;
        }
        // A skipped card reveals its answer, but a gate's and one put off for want of sound (ADR 0173 §2) do not.
        if (e.type === "exercise_skipped" && (e.reason !== "skip" || e.exercise.gate !== undefined)) break;
        // A word to build (§4) is new until it is answered: the card names its endings and writes none. Answered, or its
        // answer revealed, it is met whole (the answer's `displayed` leaves out its own word, which the card had shown).
        // So with a composed sentence, which its card asks for: until then the card shows the sentence it is made from.
        if (e.exercise.template === "word-build" || e.exercise.composed !== undefined) {
          if (e.type !== "exercise_presented") meetAll(sentence, e.localDate);
          if (e.exercise.template === "word-build") break;
        }
        // A log that does not say what was displayed counts as having shown the sentence, so an old pair never looks new.
        const displayed = e.type === "exercise_skipped" ? undefined : e.displayed;
        if (displayed === undefined) meetAll(sentence, e.localDate);
        else see(displayed, e.exercise.composed === undefined ? sentence : e.exercise.item, e.localDate);
        break;
      }
      default:
        break;
    }
  }
  return memories;
};

/** A first try's part in the atoms' memories: each atom once a session, as the lexemes' cards are rated. */
const answer = (e: AnswerSubmitted, pairs: readonly BundleAtom[], of: (atom: string) => Draft, rated: Set<string>): void => {
  if (e.attempt !== 1 || e.input.selfRating !== undefined || e.input.hinted === true || !supplies(e.exercise.template, e.exercise.asks)) return;
  for (const pair of pairs) {
    const says = saysOf(e, pair, pairs);
    if (says === undefined) continue;
    const memory = of(pair.atom);
    const unseen = memory.seen[pair.host] === undefined;
    // What the learner wrote themselves they have met: a passed gate displays nothing more than their own text.
    if (says === "right") memory.seen[pair.host] ??= e.localDate;
    if (rated.has(pair.atom)) continue;
    if (says === "missed") {
      if (memory.card === undefined) continue; // Nothing to forget yet.
      memory.card = reviewed(memory.card, false, e.clientTime);
      rated.add(pair.atom);
      continue;
    }
    const last = Object.values(memory.shown).at(-1);
    const shows = unseen && (last === undefined || e.localDate > last);
    if (!shows && !atomEstablished(memory)) continue;
    if (shows) memory.shown[pair.host] = e.localDate;
    memory.card = reviewed(memory.card, true, e.clientTime);
    rated.add(pair.atom);
  }
};

/** The least of several dates; none of none. */
const earliest = (dates: Readonly<Record<string, string>>): string | undefined => Object.values(dates).reduce<string | undefined>((a, b) => (a === undefined || b < a ? b : a), undefined);

/**
 * A first try's part in the memories of its phrases' rules, and of the nouns they read. What a miss of one word alone
 * misses (`either`) is told by the noun's memory: the rule, once the noun's own value was shown on an earlier date.
 */
const phraseAnswer = (e: AnswerSubmitted, phrases: ReadonlyMap<string, PhraseNeeds>, of: (atom: string) => Draft, had: (part: string) => Draft | undefined, rated: Set<string>): void => {
  if (e.attempt !== 1 || e.input.selfRating !== undefined || e.input.hinted === true || e.outcome.phrases === undefined) return;
  const read = e.outcome.phrases.map((credit) => {
    const known = credit.says === "either" ? earliest(had(nounPart(credit))?.shown ?? {}) : undefined;
    return { credit, says: credit.says !== "either" ? credit.says : known !== undefined && known < e.localDate ? "missed" : "noun" } as const;
  });
  const rate = (id: string, memory: Draft, right: boolean): void => {
    memory.card = reviewed(memory.card, right, e.clientTime);
    rated.add(id);
  };
  for (const { credit, says } of read) {
    if (credit.noun === undefined || says === "missed") continue;
    const part = nounPart(credit);
    if (says === "right") of(part).shown[credit.shows] ??= e.localDate;
    // Nothing to forget of a noun never shown.
    else if (had(part)?.card === undefined) continue;
    if (!rated.has(part)) rate(part, of(part), says === "right");
  }
  // A form chosen among others shows the noun's value, and asks no sentence of the learner.
  if (e.exercise.template === "gap-fill") return;
  // A rule missed on one pair and right on another in one answer is missed.
  for (const { credit, says } of [...read].sort((a, b) => Number(b.says === "missed") - Number(a.says === "missed"))) {
    if (says === "noun" || !phrases.has(credit.atom)) continue;
    const memory = of(credit.atom);
    const key = pairKey(credit);
    const unseen = memory.seen[key] === undefined;
    if (says === "right") memory.seen[key] ??= e.localDate;
    if (rated.has(credit.atom)) continue;
    if (says === "missed") {
      if (memory.card !== undefined) rate(credit.atom, memory, false);
      continue;
    }
    const last = Object.values(memory.shown).at(-1);
    const shows = unseen && (last === undefined || e.localDate > last);
    if (!shows && !atomEstablished(memory)) continue;
    if (shows) {
      memory.shown[key] = e.localDate;
      if (memory.phrase !== undefined) memory.phrase.took[key] = { ...(credit.value !== undefined && { value: credit.value }), ...(credit.noun !== undefined && { noun: credit.noun }) };
    }
    rate(credit.atom, memory, true);
  }
};
