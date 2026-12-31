/**
 * The session planner (gameplan §9.4). Pure and seeded: the same request,
 * state, bundle and seed give the same plan.
 *
 * 1. Targets: what the node introduces (lexemes, feature values, rules,
 *    letters), plus due cards (R below desired retention).
 * 2. Candidates: every (template, item) the templates can make, where every
 *    part that is not a target has been seen before (the i+1 rule at runtime).
 * 3. Score: expected memory gain (more for a skill a word has yet to show, ADR
 *    0101), plus closeness of the session's mean p̂ to the target success rate,
 *    minus repetition of the same template or item.
 * 4. Greedy selection with hard constraints: excluded templates, at most three
 *    of a template (two speaking turns), a new part is recognized before it is
 *    produced or read, every new part of a lesson is presented in it, and a few
 *    cards, spread through the session, have words show the skills they lack
 *    (typing them, hearing them; ADR 0101).
 * 5. Order: selection order (new words first), ending on a likely success.
 */
import type { BundleSentence, Question, SchemeId } from "@nabu/schema";
import { candidatesFor, lessonCandidates } from "../lesson/candidates.ts";
import { allSentences, lexemesById, lexemesInOrder, type CourseView } from "../lesson/course.ts";
import type { Exercise, Facet, Skill, SkillRef, TemplateId } from "../lesson/exercise.ts";
import { courseExclusions, speechExclusions, type SpeechSupport } from "../lesson/exclusions.ts";
import { lessonNodes, sentencesOf } from "../lesson/nodes.ts";
import { seededRng } from "../lesson/rng.ts";
import { scriptCandidates, scriptNodes, scriptPractice } from "../lesson/script.ts";
import { readingTradition, traditionKey } from "../lesson/traditions.ts";
import { LEXEME_LISTENING, LEXEME_TEMPLATES, makeTellApart, makeWordBuild, SENTENCE_TEMPLATES, skillOf, TEMPLATES, type MakeContext } from "../lesson/templates.ts";
import { askedParts, creditedParts, facetOf, readingOf } from "./credit.ts";
import { PERFORMANCE_MODEL, predict } from "./performance.ts";
import { runTest } from "../lesson/adaptive.ts";
import { placementTest, type PlacementTest } from "./placement.ts";
import type { AtomMemories } from "./atoms.ts";
import { sentencesToUse, wordsToBuild, wordsToTell } from "./builds.ts";
import { cardKey, meanRetrievability, parseCardKey, readingSkill, retrievability, sameQuestion, shownBy, type LearnerState } from "./state.ts";
import { gateCards, gateNeeds } from "./gate.ts";
import { GATE } from "./gate-settings.ts";
import { PACE, type PaceBand } from "./pacing.ts";
import { NONE_OFF, skillsAsked } from "./words.ts";
import { cardCrediting, creditedKeys, dueFacets, sentencesCarrying } from "./due.ts";

export { dueFacets };

export const PLANNER = `planner@1+${PERFORMANCE_MODEL}`;

export type SessionRequest =
  | { readonly mode: "lesson"; readonly node: string }
  | { readonly mode: "review" }
  | { readonly mode: "mistakes" }
  | { readonly mode: "script" }
  | { readonly mode: "placement" };

export interface PlanOptions {
  /** The device clock, ISO 8601: retrievability is computed at this time. */
  readonly now: string;
  readonly seed: number;
  /** Target success rate (§9.4): 0.85 by default, a tunable heuristic. */
  readonly targetSuccess?: number;
  readonly size?: number;
  readonly exclude?: ReadonlySet<TemplateId>;
  /**
   * Facets the learner turned off for good (D41: listening, in Preferences): asked of no word (ADR
   * 0100, 0101) and never due, so they neither size a review session nor choose what it or a
   * lesson brings back. Their templates are in `exclude` as well, as during a break; a break
   * turns nothing off.
   */
  readonly facetsOff?: ReadonlySet<Facet> | undefined;
  /** Recall below which a card is due: the pace's target where unset (ADR 0105). */
  readonly desiredRetention?: number;
  /**
   * The learner's pace (ADR 0105): it sets a lesson's share of review and the retention target.
   * Steady where unset.
   */
  readonly pace?: PaceBand | undefined;
  /** What the app can do with speech (scored speaking, tone exercises); without it, tier 0 only. */
  readonly speech?: SpeechSupport | undefined;
  /**
   * The learner's local date (YYYY-MM-DD), as events stamp it: a word met today shows no skill
   * before tomorrow (ADR 0100), so sessions aim at the skills of words met before it. The date
   * of `now` where the caller has none.
   */
  readonly today?: string | undefined;
  /**
   * The reading tradition the learner reads in (ADR 0138: the ruby layer they last chose; false or
   * unset, the first): reading cards ask it, and read-script cards, their due dates and predictions
   * are that tradition's where the orthography has several.
   */
  readonly reading?: SchemeId | false | undefined;
  /**
   * Whether a lesson or review may end with the gates open now (ADR 0173). The web app and its e2e solver
   * turn it on (the ADR's step 4), and so does the simulation; tests of plans without gates leave it off.
   */
  readonly gates?: boolean | undefined;
  /**
   * What the learner has shown of each rule's atoms (`replayAtoms`, ADR 0172 §2): with it, a lesson or review of a
   * course that has words to build (§4, `builds`), or sentences composed that show a phrase's rule, may ask one. The
   * learner state holds no atoms, so a caller that gives none plans none (`remembersRules` says where they are read).
   */
  readonly atoms?: AtomMemories | undefined;
}

export interface SessionPlan {
  readonly request: SessionRequest;
  readonly exercises: readonly Exercise[];
  /** p̂ for each exercise, logged in shadow mode (§9.3). */
  readonly predictions: readonly number[];
  readonly planner: string;
  /**
   * Placement only (ADR 0077): the adaptive test. `exercises` are what it asks first; the player
   * asks the rest as the answers decide, and `predictions` covers every exercise it may ask.
   */
  readonly placement?: PlacementTest & { readonly predictions: Readonly<Record<string, number>> };
}

interface Candidate {
  readonly ex: Exercise;
  readonly p: number;
  readonly order: number;
}

/**
 * How strongly the session's mean p̂ is pulled toward the target (tuned on test/simulation*.test.ts).
 * 90 since uz speaks with Navoiy (ADR 0059): far more uz clips pass the round trip, so its lessons
 * carry more listening exercises, which are hard for a weak learner. The weakest uz-Latn learner
 * still sets the weight (79.6% at 70, 81.5% at 80, 82.0% at 90; every other run 83.7–86.6%).
 */
const CALIBRATION_WEIGHT = 90;

/** Variety (§9.4): no template more than three times a session, and at most two speaking turns. */
const MAX_PER_TEMPLATE_DEFAULT = 3;
/**
 * Cards that type part of a sentence and are given the rest: a word built from its parts (ADR 0152) and a
 * transformation (ADR 0171), a word the course never writes (ADR 0172 §4). They show that a word can be produced, never that a sentence can be typed, so they wait
 * while a sentence could still take a typing slot, and share one slot of their own a session, but for a word the course
 * never writes, which has its own: it is the only card that shows a rule.
 */
const PART_TYPED: ReadonlySet<TemplateId> = new Set<TemplateId>(["parts-whole", "word-build", "transform"]);

/** At most this many of a template a session (§9.4): its own cap (`TEMPLATES[t].perSession`), else three. */
const capOf = (template: TemplateId): number => TEMPLATES[template].perSession ?? MAX_PER_TEMPLATE_DEFAULT;

/**
 * Review inside a lesson (ADR 0097): earlier sentences to bring back. The share of a lesson's cards
 * they may take (at least one) is the pace's (ADR 0105): a quarter when steady.
 */
const REVIEW_SENTENCES = 6;
/**
 * A lesson running well under the target success (its mean p̂ more than REVIEW_SHORTFALL below) may
 * give review up to REVIEW_SHARE_STRUGGLING of its cards: a learner who struggles gets more
 * repetition of what they have met, not a harder lesson (the review's L6; adaptive pacing builds on it).
 */
const REVIEW_SHARE_STRUGGLING = 0.5;
const REVIEW_SHORTFALL = 0.1;

/**
 * A review session (L3): a card for each word that needs one (a due card, or a skill to show), at
 * least REVIEW_SESSION_MIN and at most REVIEW_SESSION_MAX, so a larger backlog gets a longer
 * session. It plans from what needs review most, never from every studied sentence (R3): the
 * sentences that practise the most forgotten words and lacking skills (twice the session's cards),
 * the words' own cards (three times), and a few the learner knows well to balance it.
 */
const REVIEW_SESSION_MIN = 5;
const REVIEW_SESSION_MAX = 15;

/**
 * Skills to show (ADR 0101): a card is worth NEED_GAIN more for each word it exercises in a skill
 * the course asks of it (ADR 0100) that the word, met on an earlier day, has yet to show.
 */
const NEED_GAIN = 0.5;
/**
 * Skills that stand between the learner and the gates nearest to opening (`gateNeeds`, issue #160) are worth this
 * more again, where the plan ends with gates: so the words a gate waits on show their skills first. REVIEW: tuned
 * only against the simulation (test/gate.test.ts).
 */
const GATE_GAIN = 1;
/**
 * The skills a session has words show (ADR 0101): typing a word met on an earlier day that has not
 * shown it can be produced, and hearing one that has not shown it is heard (where the course's voice
 * may be relied on). These are the hardest cards, which the calibration alone rarely picks, so each
 * session spreads a few through it and balances them with the rest: this share of the session for a
 * skill whose cards predict at least SKILL_EASY for this learner, one for a skill they find harder.
 * Each comes in only where the session can still reach the target success with it (the cards
 * chosen, the gentlest such card, the easiest of the rest): a session the rest cannot balance gets
 * fewer, and a learner who struggles is not pushed into them yet.
 */
const SKILL_SHARES: readonly { readonly facet: Facet; readonly share: number }[] = [
  { facet: "produce", share: 0.2 },
  { facet: "listen", share: 0.15 },
];
const SKILL_EASY = 0.65;
/**
 * Words that must show a skill before its cards come in only where a session can afford them (ADR 0101
 * amendment, issue #119): until then each session takes one, the gentlest the calibration finds. One
 * word shown can be luck (a weak hbo learner typed one sentence in a month); three are the model's
 * evidence. Tuned against the simulation (REVIEW on real logs).
 */
const SKILL_START = 3;

/**
 * How far below its target a session may come out to take a card that shows a rule or tells one apart (ADR 0172 §6): held
 * to the target alone, a session in five had room for one, and what the learner knew of the rules went unasked. REVIEW:
 * tuned on the simulated learner who learns rules (test/rules-simulation.test.ts).
 */
const RULE_SLACK = 0.05;
/**
 * The same for a sentence that shows a phrase's rule alone (#756): a whole one, asked in every course, so less. At `RULE_SLACK` a
 * weak learner of es fell from 79.3% right to 77.9 over three seeds; held to the target alone, a strong one of sk was asked none. REVIEW.
 */
const PHRASE_SLACK = 0.02;
const NO_PULL: ReadonlySet<string> = new Set();
/** The skills that are shown by typing: a lexeme produced, a feature value chosen (ADR 0146). */
const PRODUCED: ReadonlySet<Skill> = new Set<Skill>(["produce", "choose"]);

/**
 * Sentences a lesson may lean on (ADR 0101): the BALANCE_SENTENCES earlier sentences whose words the
 * learner recognizes best, offered as review beside those picked by need. Their cards gain little,
 * so the calibration picks them only to bring a lesson that runs hard back toward its target: the
 * extra repetition a learner who struggles needs, and room for the cards that have words show
 * their skills.
 */
const BALANCE_SENTENCES = 3;

/**
 * A sentence's parts a card can be kept for: all but what is a lexeme's own (lexeme:mano|Gender),
 * which no card asks yet and nothing is ever seen of.
 */
const kept = (parts: readonly string[]): readonly string[] => parts.filter((part) => !part.includes("|"));

/** Whether every part a card can be kept for is seen, or a target of the lesson. */
const allSeen = (parts: readonly string[], seen: ReadonlySet<string>, targets?: ReadonlySet<string>): boolean => kept(parts).every((part) => seen.has(part) || targets?.has(part) === true);

/** The earlier sentences whose words this learner recognizes best now, leaving out `taken`. */
const wellKnownSentences = (
  past: readonly BundleSentence[],
  taken: readonly BundleSentence[],
  seen: ReadonlySet<string>,
  recall: (part: string) => number,
): readonly BundleSentence[] =>
  past
    .filter((s) => kept(s.parts).length > 0 && !taken.includes(s) && allSeen(s.parts, seen))
    .map((s) => ({ s, r: kept(s.parts).reduce((a, part) => a + recall(part), 0) / kept(s.parts).length }))
    .sort((a, b) => b.r - a.r)
    .slice(0, BALANCE_SENTENCES)
    .map((x) => x.s);

/**
 * The skills (card keys) that words met before `today` have yet to show and may show today (ADR
 * 0100), leaving out those turned off for good (D41).
 */
const skillNeeds = (course: CourseView, state: LearnerState, today: string, facetsOff: ReadonlySet<Facet>): ReadonlySet<string> => {
  const asked = skillsAsked(course, facetsOff);
  const out = new Set<string>();
  for (const [part, met] of Object.entries(state.met)) {
    if (met >= today) continue;
    for (const skill of asked(part)) {
      const k = cardKey(part, skill, course.orthography);
      if (state.shown[k] === undefined && (state.missed[k] ?? "") < today) out.add(k);
    }
  }
  return out;
};

/**
 * The earlier sentences a lesson brings back (ADR 0097), from the lessons before it on the path (a
 * later lesson's sentence is new, whatever its words): chosen greedily by the due cards they would
 * practise, the most forgotten first (desired retention minus recall, per due card of a part the
 * sentence carries, whatever its skill: a word's spelling, its reading and its speaking are due as
 * its recognizing is), and the skills their words have yet to show (NEED_GAIN each, ADR 0101), each
 * card counted once. So review goes where it is needed, across every unit, never to the course's
 * first sentences because their common words are always due somewhere; and a sentence just reviewed
 * is no longer due, so it does not come back lesson after lesson.
 */
const reviewSentences = (
  past: readonly BundleSentence[],
  seen: ReadonlySet<string>,
  due: ReadonlyMap<string, number>,
  needs: ReadonlySet<string>,
  desired: number,
  count = REVIEW_SENTENCES,
  pull: ReadonlySet<string> = NO_PULL,
): readonly BundleSentence[] => {
  const worth = (k: string): number => (due.has(k) ? desired - (due.get(k) ?? desired) : 0) + (needs.has(k) ? NEED_GAIN + (pull.has(k) ? GATE_GAIN : 0) : 0);
  // The cards that need review, by their part.
  const byPart = new Map<string, string[]>();
  for (const k of new Set([...due.keys(), ...needs])) {
    const { part } = parseCardKey(k);
    byPart.set(part, [...(byPart.get(part) ?? []), k]);
  }
  // Each sentence's cards that need review, worked out once: those of its parts (every lexeme its
  // tokens write, bound ones too).
  const pool = past
    .filter((s) => kept(s.parts).length > 0 && allSeen(s.parts, seen))
    .map((s) => ({ s, cards: [...new Set(kept(s.parts))].flatMap((part) => byPart.get(part) ?? []) }))
    .filter((x) => x.cards.length > 0);
  const covered = new Set<string>();
  const need = (cards: readonly string[]): number => cards.reduce((sum, k) => (covered.has(k) ? sum : sum + worth(k)), 0);
  const picked: BundleSentence[] = [];
  const taken = new Set<BundleSentence>();
  while (picked.length < count) {
    let best: (typeof pool)[number] | undefined;
    let most = 0;
    for (const x of pool) {
      if (taken.has(x.s)) continue;
      const n = need(x.cards);
      if (n > most + 1e-12) [best, most] = [x, n];
    }
    if (best === undefined) break;
    picked.push(best.s);
    taken.add(best.s);
    for (const k of best.cards) covered.add(k);
  }
  return picked;
};

/**
 * The earlier sentences a lesson also brings back for the gates nearest to opening (issue #160): for each
 * skill they wait on (`pull`) whose word no sentence already brought back carries, the earlier sentence
 * carrying the most such words, the shortest on a tie, so the session has a card that can show it.
 */
const gateSentencesFor = (
  past: readonly BundleSentence[],
  seen: ReadonlySet<string>,
  taken: readonly BundleSentence[],
  pull: ReadonlySet<string>,
): readonly BundleSentence[] => {
  const carried = new Set(taken.flatMap((s) => kept(s.parts)));
  const left = new Set([...pull].map((k) => parseCardKey(k).part).filter((part) => !carried.has(part)));
  const out: BundleSentence[] = [];
  const pool = past.filter((s) => !taken.includes(s) && kept(s.parts).length > 0 && allSeen(s.parts, seen));
  while (left.size > 0) {
    let best: BundleSentence | undefined;
    let most = 0;
    for (const s of pool) {
      if (out.includes(s)) continue;
      const n = new Set(kept(s.parts).filter((part) => left.has(part))).size;
      if (n > most || (n === most && n > 0 && best !== undefined && s.parts.length < best.parts.length)) [best, most] = [s, n];
    }
    if (best === undefined) break;
    out.push(best);
    for (const part of kept(best.parts)) left.delete(part);
  }
  return out;
};

/** Pronunciation cards (ADR 0054): a word's vowel marks or its reading. */
const PRONOUNCE: ReadonlySet<TemplateId> = new Set<TemplateId>(["vocalize", "vocalize-build", "transcribe"]);

// On a script track (ADR 0088), a new letter is read before it is written.
/** Templates that can present a new word (`TemplateInfo.presents`). */
const RECOGNITION: ReadonlySet<TemplateId> = new Set((Object.keys(TEMPLATES) as TemplateId[]).filter((t) => TEMPLATES[t].presents === true));

/** What an answer to a card is credited to, each part with the skill the card exercises it by. */
const creditedRefs = (ex: Exercise): readonly SkillRef[] => {
  const credited = creditedParts(ex).map((part): SkillRef => ({ part, skill: skillOf(ex.template, part) }));
  // A card credited to none of its parts (a word told apart) is predicted by those it shows, as the fold learns from it.
  return credited.length > 0 ? credited : shownBy(ex.template, ex.parts);
};

/** p̂ for an exercise in this state, in the course's orthography, at `now`. */
export const predictExercise = (state: LearnerState, ex: Exercise, orthography: string, now: string): number => {
  const facet = facetOf(ex.template);
  // Recall of what the answer is credited to: a blank's word, not the sentence shown around it; a
  // reading card's in its tradition (ADR 0138).
  return predict(state.performance, { template: ex.template, facet, item: ex.item, parts: ex.parts, r: meanRetrievability(state, creditedRefs(ex), orthography, now, readingOf(ex)) });
};

/** A part is seen once any of its skills has a card. */
const seenParts = (state: LearnerState): ReadonlySet<string> => new Set(Object.keys(state.cards).map((k) => parseCardKey(k).part));

/** What plans leave out: the caller's exclusions, the speech support's, and the course's (facets, voice). */
const exclusionsOf = (course: CourseView, options: { readonly exclude?: ReadonlySet<TemplateId> | undefined; readonly speech?: SpeechSupport | undefined }): ReadonlySet<TemplateId> =>
  new Set([...(options.exclude ?? []), ...speechExclusions(options.speech), ...courseExclusions(course)]);

/**
 * The open mistakes rebuilt as their exercises, most recent first: those whose template is not
 * excluded, whose item the course still makes that exercise from, and whose parts are all seen. A
 * card that asked about one word of its sentence asks that word again (`Mistake.ask`); where the
 * sentence no longer has it, the course no longer makes that mistake's card. Two mistakes on one
 * card of a sentence (two of its words) come one at a time: the card's id is the sentence's.
 */
const mistakeExercises = (ctx: MakeContext, state: LearnerState, exclude: ReadonlySet<TemplateId>, seen: ReadonlySet<string>): Exercise[] => {
  const byId = new Map(allSentences(ctx.course).map((s) => [s.id, s]));
  const lexemes = lexemesById(ctx.course);
  const builds = new Map((ctx.course.builds === true ? ctx.course.units : []).flatMap((u) => u.builds ?? []).map((b) => [b.id, b]));
  const contrasts = new Map((ctx.course.builds === true ? ctx.course.units : []).flatMap((u) => u.contrasts ?? []).map((c) => [c.id, c]));
  const make = (m: LearnerState["mistakes"][number], at: MakeContext): Exercise | undefined => {
    const build = m.template === "word-build" ? builds.get(m.item) : undefined;
    if (build !== undefined) return makeWordBuild(ctx.course, build);
    const contrast = m.template === "tell-apart" ? contrasts.get(m.item) : undefined;
    if (contrast !== undefined) return makeTellApart(ctx.course, contrast, ctx.rng);
    const s = byId.get(m.item);
    if (s !== undefined) return SENTENCE_TEMPLATES[m.template]?.(at, s);
    const lexeme = lexemes.get(m.item);
    return lexeme === undefined ? undefined : LEXEME_TEMPLATES[m.template]?.(at, lexeme);
  };
  const out: Exercise[] = [];
  for (const m of [...state.mistakes].reverse()) {
    if (exclude.has(m.template)) continue;
    const ex = make(m, { ...ctx, ask: m.ask, asks: m.asks });
    if (ex === undefined || (m.ask !== undefined && !sameQuestion(m, askedWord(ex), questionOf(ex)))) continue;
    if (allSeen(ex.parts, seen) && !out.some((e) => e.id === ex.id)) out.push(ex);
  }
  return out;
};

/** What a fill-in asks of its word (ADR 0132), as a mistake records it. */
const questionOf = (ex: Exercise): Question | undefined => (ex.template === "gap-fill" || ex.template === "story-complete" ? ex.asks : undefined);

/** The word a card asks about, as a mistake records it (its parts, sorted); undefined for a whole sentence. */
const askedWord = (ex: Exercise): readonly string[] | undefined => {
  const parts = askedParts(ex);
  return parts === undefined ? undefined : [...new Set(parts.map(String))].sort();
};

/**
 * The open mistakes a mistakes session can practise now, most recent first. A mistake is left
 * out while its template is (a listening or speaking break, speech the app cannot score, a facet
 * the course does not practise), once the course no longer makes it (its item was removed or
 * changed), or while it needs a word this learner has not seen. Count these, not
 * `state.mistakes`: a session plans from exactly these (at most ten at a time).
 */
export const practicableMistakes = (
  course: CourseView,
  state: LearnerState,
  options: { readonly exclude?: ReadonlySet<TemplateId> | undefined; readonly speech?: SpeechSupport | undefined; readonly reading?: SchemeId | false | undefined } = {},
): readonly Exercise[] =>
  mistakeExercises({ course, rng: seededRng(1), introduced: [], reading: readingTradition(course, options.reading) }, state, exclusionsOf(course, options), seenParts(state));

/**
 * Whether the course can plan this request. A lesson request names one of the course's lesson or
 * script nodes; an old link may name one a newer course no longer has, which `plan` refuses. The script is practised only
 * where the orthography has a track for it.
 */
export const plannable = (course: CourseView, request: SessionRequest): boolean =>
  request.mode === "script" ? scriptNodes(course).length > 0 : request.mode !== "lesson" || scriptNodes(course).some((n) => n.node.id === request.node) || lessonNodes(course).some((n) => n.node.id === request.node);

export const plan = (course: CourseView, state: LearnerState, request: SessionRequest, options: PlanOptions): SessionPlan => {
  const rng = seededRng(options.seed);
  const target = options.targetSuccess ?? 0.85;
  const pace = PACE[options.pace ?? "steady"];
  const desired = options.desiredRetention ?? pace.retention;
  const exclude = exclusionsOf(course, options);
  const { now } = options;
  const orthography = course.orthography;
  if (request.mode === "placement") {
    const placement = placementTest(course, options.seed, exclude, state);
    const all = placement.test.blocks.flatMap((b) => [...b.exercises, ...b.steps.map((s) => s.exercise)]);
    const predictions: Record<string, number> = Object.fromEntries(all.map((ex) => [ex.id, predictExercise(state, ex, orthography, now)]));
    const exercises = runTest(placement.test, new Map()).next;
    return { request, exercises, predictions: exercises.map((ex) => predictions[ex.id] as number), planner: PLANNER, placement: { ...placement, predictions } };
  }
  // A reading tradition, where the orthography has several (ADR 0138): reading cards ask it, and
  // read-script cards are its own.
  const reading = readingTradition(course, options.reading);
  const traditionCards = traditionKey(course, reading);
  const key = (part: string, skill: Skill): string => cardKey(part, skill, orthography, skill === "read-script" ? traditionCards : undefined);
  // A zero (ADR 0159) counts as met: it comes in beside what writes in its place, which is what a
  // sentence brings in (the compiler's i+1 counts no zero), and nothing schedules it alone.
  const seen = new Set([...seenParts(state), ...course.lexicon.lexemes.filter((l) => l.zero === true).map((l) => l.id)]);
  // What is due and what words are asked, without the facets the learner turned off for good (D41).
  const facetsOff = options.facetsOff ?? NONE_OFF;
  const due = new Map(dueFacets(course, state, now, desired, facetsOff, reading).map((f) => [f.key, f.r]));
  // A part a missed gate bumped (ADR 0173 §3) is due at once, its production first: a card that has the
  // learner produce it re-confirms it.
  for (const part of Object.keys(state.suspended)) due.set(key(part, "produce"), 0);
  // Skills words have yet to show (ADR 0100, 0101), and the words to type: a mistakes session
  // practises its mistakes only.
  const needs = request.mode === "mistakes" ? new Set<string>() : skillNeeds(course, state, options.today ?? now.slice(0, 10), facetsOff);
  // What the session wants typed: a lexeme to produce, a feature value to choose.
  const focus = new Set([...needs].flatMap((k) => (PRODUCED.has(parseCardKey(k).skill) ? [parseCardKey(k).part] : [])));
  // Of those, the skills the gates nearest to opening wait on (issue #160), where the plan ends with gates.
  const pull: ReadonlySet<string> =
    options.gates === true && (request.mode === "lesson" || request.mode === "review")
      ? new Set([...gateNeeds(course, state, { today: options.today ?? now.slice(0, 10), band: options.pace, facetsOff })].filter((k) => needs.has(k)))
      : NO_PULL;
  /** How well a part is known on the reading side: a lexeme recognized, a feature value read off. */
  const recall = (part: string): number => retrievability(state, part, readingSkill(part), orthography, now);

  // The script practised by itself (ADR 0199): started by the learner only, and nothing in it is ever due.
  if (request.mode === "script") {
    const weak = (letter: string, skill: "read-script" | "write-script"): number => retrievability(state, letter, skill, orthography, now, skill === "read-script" ? traditionCards : undefined);
    const exercises = scriptPractice({ course, rng, introduced: [], reading }, new Set(state.completedNodes), weak, exclude);
    return { request, exercises, predictions: exercises.map((ex) => predictExercise(state, ex, orthography, now)), planner: PLANNER };
  }

  // What a card asks the learner to have met: a pronunciation card's word (ADR 0095), else its parts.
  const wordOf = (ex: Exercise): readonly string[] =>
    kept(PRONOUNCE.has(ex.template) || ex.template === "char-read" || ex.template === "reading-feature" || ex.template === "spelling-choice" ? (askedParts(ex) ?? ex.parts) : ex.parts);
  /** Whether the learner has shown what a card needs shown before it is asked (the fold's `shown`). */
  const readyFor = (ex: Exercise): boolean => {
    // A mistakes session brings its mistakes back whatever has slipped since: the card was asked once,
    // and missing it is what took away the skill it waited for (a typed reading missed is a reading
    // missed). Held back, it would be counted and never practised (practicableMistakes).
    if (request.mode === "mistakes") return true;
    // A word is built from its parts once each form asked was recognized right: read first, then
    // written, as a reading is typed after it was chosen (ADR 0131).
    if (ex.template === "parts-whole" && !(askedParts(ex) ?? []).every((part) => state.shown[key(part, readingSkill(part))] !== undefined)) return false;
    // A reading is typed (ADR 0131; Jyutping too, #641) only once the word was read right by choice: its
    // reading shown, as the fold witnesses it.
    if (ex.template === "transcribe" && !wordOf(ex).every((part) => state.shown[cardKey(part, "read-script", orthography, readingOf(ex))] !== undefined)) return false;
    // So are marks put on a word's letters (ADR 0137): once a choice card has shown them.
    if (ex.template === "vocalize-build" && !wordOf(ex).every((part) => state.shown[key(part, "read-script")] !== undefined)) return false;
    return true;
  };

  // ---- 1–2. targets and candidates
  let introduced: readonly string[] = [];
  // Items a lesson brings back for review (ADR 0097): their cards are capped and marked.
  const reviewItems = new Set<string>();
  let pool: Exercise[];
  let size: number;
  const script = request.mode === "lesson" ? scriptNodes(course).find((n) => n.node.id === request.node) : undefined;
  if (script !== undefined) {
    // A script track's node (ADR 0088): its letters and words, nothing else.
    introduced = script.node.introduces;
    pool = [...scriptCandidates({ course, rng, introduced }, script, exclude)];
    size = options.size ?? 10;
  } else if (request.mode === "lesson") {
    const found = lessonNodes(course).find((n) => n.node.id === request.node);
    if (found === undefined) throw new Error(`no lesson node ${request.node} in ${course.id}`);
    const { unit, node } = found;
    introduced = node.introduces;
    const ctx: MakeContext = { course, rng, introduced, focus, reading };
    const own = sentencesOf(course, unit, node);
    // Interleave: the earlier sentences that need review most (ADR 0097), marked as review.
    const lessons = lessonNodes(course);
    const past = lessons.slice(0, lessons.indexOf(found)).flatMap((n) => sentencesOf(course, n.unit, n.node));
    const picked = reviewSentences(past, seen, due, needs, desired, REVIEW_SENTENCES, pull);
    const pulledBack = gateSentencesFor(past, seen, picked, pull);
    const earlier = [...picked, ...pulledBack, ...wellKnownSentences(past, [...picked, ...pulledBack], seen, recall)];
    for (const s of earlier) reviewItems.add(s.id);
    // Earlier words to be heard (ADR 0101): a word's own clip is the gentlest way to show it.
    const unheard = lexemesInOrder(course).filter((k) => needs.has(key(k.id, "listen")) && !node.introduces.includes(k.id));
    const hearing = unheard.flatMap((lexeme) => LEXEME_LISTENING.flatMap((make) => make(ctx, lexeme) ?? [])).filter((ex) => !exclude.has(ex.template));
    for (const ex of hearing) reviewItems.add(ex.item);
    pool = [...lessonCandidates(ctx, found, seen, exclude), ...candidatesFor(ctx, earlier, [], exclude), ...hearing];
    size = options.size ?? Math.min(14, Math.max(10, own.length * 2));
  } else if (request.mode === "review") {
    const ctx: MakeContext = { course, rng, introduced: [], focus, reading };
    const studied = allSentences(course).filter((s) => s.forms[course.orthography] !== undefined && kept(s.parts).length > 0 && allSeen(s.parts, seen));
    // How much each part needs review: how far its due cards have fallen, and the skills it lacks.
    const worth = new Map<string, number>();
    for (const [k, r] of due) worth.set(parseCardKey(k).part, (worth.get(parseCardKey(k).part) ?? 0) + (desired - r));
    for (const k of needs) worth.set(parseCardKey(k).part, (worth.get(parseCardKey(k).part) ?? 0) + NEED_GAIN + (pull.has(k) ? GATE_GAIN : 0));
    size = options.size ?? Math.max(REVIEW_SESSION_MIN, Math.min(REVIEW_SESSION_MAX, worth.size));
    const neediest = new Set([...worth].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 3 * size).map(([part]) => part));
    const picked = reviewSentences(studied, seen, due, needs, desired, 2 * size, pull);
    const sentences = [...picked, ...wellKnownSentences(studied, picked, seen, recall)];
    // Due cards have the highest gain; the well-known sentences are what the calibration can pick
    // to keep the session near the target success rate.
    const made = candidatesFor(ctx, sentences, lexemesInOrder(course).filter((k) => seen.has(k.id) && neediest.has(k.id)), exclude);
    // A due facet none of these credits (a word's reading, its spelling, its speaking; a letter) gets
    // a card of its own, from the sentences that carry its part, those picked above first (R3: never
    // from every studied sentence), else from its word or its letter's script node.
    const credited = new Set(made.flatMap((ex) => (readyFor(ex) ? creditedKeys(course, ex) : [])));
    const usable = new Set(studied);
    const first = new Set(picked);
    const aimed: Exercise[] = [];
    for (const k of [...due.keys()].slice(0, 3 * size)) {
      if (credited.has(k)) continue;
      const carrying = (sentencesCarrying(course).get(parseCardKey(k).part) ?? []).filter((s) => usable.has(s));
      const from = [...carrying.filter((s) => first.has(s)), ...carrying.filter((s) => !first.has(s))];
      // One card an id: a sentence's card asked about another of its words is another card.
      const ex = cardCrediting(ctx, k, from, exclude, (x) => readyFor(x) && !aimed.some((a) => a.id === x.id));
      if (ex === undefined) continue;
      aimed.push(ex);
      for (const c of creditedKeys(course, ex)) credited.add(c);
    }
    const ids = new Set(aimed.map((ex) => ex.id));
    pool = [...aimed, ...made.filter((ex) => !ids.has(ex.id))];
  } else {
    pool = mistakeExercises({ course, rng, introduced: [], reading }, state, exclude, seen);
    size = Math.min(options.size ?? 10, pool.length);
  }

  // Words the course never writes and composed sentences that use a rule on a new word, for the rules the learner has yet
  // to show, and words to tell apart for those not met so either (ADR 0172 §4).
  const using = new Set<string>();
  const phrased = new Set<string>();
  if (script === undefined && options.atoms !== undefined && (request.mode === "lesson" || request.mode === "review")) {
    const date = options.today ?? now.slice(0, 10);
    if (!exclude.has("word-build")) pool = [...pool, ...wordsToBuild(course, state, options.atoms, date)];
    if (!exclude.has("transform")) {
      const aimed = sentencesToUse(course, state, options.atoms, date);
      for (const { ex, phrase } of aimed) {
        using.add(ex.id);
        if (phrase) phrased.add(ex.id);
      }
      pool = [...pool.filter((ex) => !using.has(ex.id)), ...aimed.map(({ ex }) => ex)];
    }
    if (!exclude.has("tell-apart")) pool = [...pool, ...wordsToTell(course, state, options.atoms, rng)];
  }

  // i+1 at runtime: every part that is not new in this lesson has been seen.
  const targets = new Set<string>(introduced);
  const admissible = pool.filter((ex) => allSeen(ex.parts, seen, targets));
  const candidates: Candidate[] = admissible.map((ex, order) => ({ ex, p: predictExercise(state, ex, orthography, now), order }));

  // ---- 3–4. greedy selection
  const chosen: Candidate[] = [];
  const covered = new Set<string>(); // cards (a part by a skill) exercised so far in this plan
  const recognized = new Set<string>(); // new parts recognized so far in this plan
  /** The cards an answer right to a candidate is credited to (`creditedKeys`: what the player logs). */
  const keysOf = (c: Candidate): readonly string[] => creditedKeys(course, c.ex);
  const gain = (c: Candidate): number => {
    const facet = facetOf(c.ex.template);
    // What the answer is credited to: a blank's word, a pronunciation card's word, else every part,
    // and a typed sentence's words' spellings where they have a leftover.
    const parts = keysOf(c).map((k) => {
      const { part } = parseCardKey(k);
      // A word met in this lesson is first recognized; producing it counts once it is shown in a later
      // session (D2), so here it is worth no more than any other new card.
      const fresh = targets.has(part) ? (facet === "produce" ? 0.5 : 1) : 0.5;
      const base = state.cards[k] === undefined ? fresh : due.has(k) ? 0.6 + (desired - (due.get(k) ?? 0)) : 0.15;
      // A skill the word has yet to show (ADR 0101) is worth more, once a session.
      return covered.has(k) ? base * 0.3 : base + (needs.has(k) ? NEED_GAIN + (pull.has(k) ? GATE_GAIN : 0) : 0);
    });
    return parts.length === 0 ? 0 : parts.reduce((a, b) => a + b, 0) / parts.length;
  };
  // Whether the session runs well under the target success so far (self-rated speaking aside).
  const struggling = (): boolean => {
    const counted = chosen.filter((x) => TEMPLATES[x.ex.template].selfRated !== true);
    const meanP = counted.length === 0 ? target : counted.reduce((a, x) => a + x.p, 0) / counted.length;
    return meanP < target - REVIEW_SHORTFALL;
  };
  // A lesson's review is a small share of its cards (ADR 0097, D1), more while the lesson runs short
  // of the target success.
  const reviewCap = (): number => Math.max(1, Math.floor(size * (struggling() ? Math.max(REVIEW_SHARE_STRUGGLING, pace.reviewShare) : pace.reviewShare)));
  // A card that has a word show a skill it lacks (ADR 0101): of that facet, credited to such a word
  // not yet exercised so in this plan. A word built from its parts (ADR 0152) is typed, and shows that
  // its forms can be produced, never its words: only a sentence typed shows that. So it takes none of
  // the sentences' typing slots, counts toward none, and says nothing of how well this learner types
  // sentences; it has a slot of its own (`builds`, below). So does a transformation (ADR 0171), which
  // types only what its change makes and is given the rest (`PART_TYPED`).
  const lacks = (c: Candidate, facet: Facet): boolean =>
    facetOf(c.ex.template) === facet && keysOf(c).some((k) => needs.has(k) && !covered.has(k));
  const shows = (c: Candidate, facet: Facet): boolean => !PART_TYPED.has(c.ex.template) && lacks(c, facet);
  const newWord = (c: Candidate): boolean => c.ex.template === "word-build" || using.has(c.ex.id);
  // A sentence that would only show a phrase's rule.
  const ofPhrases = (c: Candidate): boolean => phrased.has(c.ex.id);
  const builds = (c: Candidate): boolean => PART_TYPED.has(c.ex.template) && !newWord(c) && lacks(c, "produce");
  // Whether SKILL_START words have shown this skill (the fold's `shown`): until they have, the skill's
  // first card a session need not be affordable (below).
  const started = (facet: Facet): boolean =>
    Object.keys(state.shown).filter((k) => {
      const { skill } = parseCardKey(k);
      return facet === "produce" ? PRODUCED.has(skill) : skill === facet;
    }).length >= SKILL_START;
  // How many a session: a share for a skill this learner does well, one for a skill they find hard.
  const quotas = SKILL_SHARES.flatMap(({ facet, share }) => {
    const ps = candidates.filter((c) => shows(c, facet)).map((c) => c.p);
    const words = [...needs].filter((k) => (facet === "produce" ? PRODUCED.has(parseCardKey(k).skill) : parseCardKey(k).skill === facet)).length;
    if (ps.length === 0 || words === 0) return [];
    const easy = ps.reduce((a, b) => a + b, 0) / ps.length >= SKILL_EASY;
    return [{ facet, quota: easy ? Math.min(words, Math.max(1, Math.round(size * share))) : 1, picked: 0, first: !started(facet) }];
  });
  const quota = quotas.reduce((a, q) => a + q.quota, 0);
  const sameOf = (template: TemplateId): number => chosen.filter((x) => x.ex.template === template).length;
  // Built words wait while the session owes a typing slot that a sentence left in the pool could still
  // take (ADR 0152): picked early, as a new card is, a built word left weak learners' sessions unable
  // to afford the sentence (a simulated month of Uzbek: 21 typed sentences fell to 3). Set before each
  // pick, below. Then one built word a session has a slot of its own, where a form met before today
  // has yet to be produced and the session can afford the card, as it affords a typed sentence.
  let builtWordsWait = false;
  // The skills the gates nearest to opening wait on (issue #160) have slots of their own, after the skills' quotas
  // and the built word's: `GATE.pullSlots` cards a session, each showing one not yet covered, taken while one can be.
  // They stand outside a lesson's review cap (#563): the words a gate waits on are mostly earlier ones, and a cap the
  // lesson's review had filled left every one of them without a card, a word's own clip above all.
  const pulls = (c: Candidate): boolean => !selfRated(c) && keysOf(c).some((k) => pull.has(k) && !covered.has(k));
  const pullSlots = pull.size > 0 ? GATE.pullSlots : 0;
  let pulled = 0;
  // The built word's slot, that of a word the course never writes, built or used in a composed sentence (ADR 0172 §4: the
  // one card that shows a rule), and that of a word told apart, which credits no word and so gains nothing by the scores.
  const toldApart = (c: Candidate): boolean => c.ex.template === "tell-apart";
  const buildSlots = [
    { wanted: builds, ways: [{ of: builds, slack: 0 }] },
    { wanted: newWord, ways: [{ of: (c: Candidate): boolean => newWord(c) && !ofPhrases(c), slack: RULE_SLACK }, { of: ofPhrases, slack: PHRASE_SLACK }] },
    { wanted: toldApart, ways: [{ of: toldApart, slack: RULE_SLACK }] },
  ]
    .filter(({ wanted }) => candidates.some(wanted))
    .map((slot) => ({ ...slot, built: false }));
  /** The first of these slots still open that the session can afford a card for, and which cards those are. */
  const buildingFrom = (remaining: readonly Candidate[]): ((c: Candidate) => boolean) | undefined =>
    buildSlots.flatMap((x) => (x.built ? [] : x.ways)).find((way) => affordableOf(way.of, remaining, way.slack))?.of;
  const pullable = (c: Candidate): boolean => pulls(c) && sameOf(c.ex.template) < capOf(c.ex.template) && gated(c);
  const allowed = (c: Candidate): boolean => {
    const same = sameOf(c.ex.template);
    if (same >= capOf(c.ex.template)) return false;
    if (reviewItems.has(c.ex.item) && chosen.filter((x) => reviewItems.has(x.ex.item)).length >= reviewCap()) return false;
    return gated(c);
  };
  // What a card needs besides room in the session: what it asks must have been met as it requires.
  const gated = (c: Candidate): boolean => {
    if (RECOGNITION.has(c.ex.template)) return true;
    if (PART_TYPED.has(c.ex.template) && builtWordsWait) return false;
    if (!readyFor(c.ex)) return false;
    // A new part is recognized before it is produced or read. A pronunciation card asks about one word
    // of its sentence (ADR 0095): that word must have been recognized; the rest is context.
    return wordOf(c.ex).every((part) => !targets.has(part) || recognized.has(part) || state.cards[key(part, readingSkill(part))] !== undefined);
  };
  // Aim the session's mean p̂ at the target (§9.4): easy and hard items can balance each other.
  // A self-rated speaking card is no verdict (L6): it neither pulls the session's mean p̂ toward the
  // target nor away, so the calibration never reaches for it as an easy card.
  const selfRated = (c: Candidate): boolean => TEMPLATES[c.ex.template].selfRated === true;
  const score = (c: Candidate): number => {
    const counted = chosen.filter((x) => !selfRated(x));
    const sumP = counted.reduce((a, x) => a + x.p, 0);
    const meanP = selfRated(c) ? (counted.length === 0 ? target : sumP / counted.length) : (sumP + c.p) / (counted.length + 1);
    const calibration = -CALIBRATION_WEIGHT * Math.abs(meanP - target) - (selfRated(c) ? 0 : 2 * Math.abs(c.p - target));
    const sameTemplate = chosen.filter((x) => x.ex.template === c.ex.template).length;
    const sameItem = chosen.filter((x) => x.ex.item === c.ex.item).length;
    const newCoverage = c.ex.parts.some((part) => targets.has(part) && !recognized.has(part)) && RECOGNITION.has(c.ex.template) ? 0.4 : 0;
    return gain(c) + newCoverage + calibration - 0.15 * sameTemplate - 0.5 * sameItem;
  };
  // Whether the session can take a card of this skill and still come near its target: the cards
  // chosen, the gentlest such card, and the easiest of the rest for the places left (self-rated
  // speaking aside).
  const affordable = (facet: Facet, remaining: readonly Candidate[]): boolean => affordableOf((c) => shows(c, facet), remaining);
  // A skill the learner has yet to start (SKILL_START) takes its slot whether or not the session can
  // afford it (ADR 0101 amendment, issue #119): its cards' predictions start from the templates' priors
  // and only the learner's answers move them, so a weak learner whose sessions never afford the
  // gentlest card would never be asked it at all (hbo, with no listening slot: no typed sentence in a
  // month). One card a session, while one can be taken.
  const takeable = (facet: Facet, remaining: readonly Candidate[]): boolean => remaining.some((c) => allowed(c) && !selfRated(c) && shows(c, facet));
  const affordableOf = (wanted: (c: Candidate) => boolean, remaining: readonly Candidate[], slack = 0): boolean => {
    const open = remaining.filter((c) => allowed(c) && !selfRated(c));
    const gentlest = open.filter(wanted).sort((a, b) => b.p - a.p)[0];
    if (gentlest === undefined) return false;
    const counted = chosen.filter((x) => !selfRated(x));
    const rest = open
      .filter((c) => c !== gentlest)
      .map((c) => c.p)
      .sort((a, b) => b - a)
      .slice(0, Math.max(0, size - chosen.length - 1));
    const sum = counted.reduce((a, x) => a + x.p, 0) + gentlest.p + rest.reduce((a, p) => a + p, 0);
    return sum / (counted.length + 1 + rest.length) >= target - slack;
  };
  // Every new part is presented in its lesson (a hard constraint): while a new part an allowed exercise
  // can present is not yet in the plan, only such exercises qualify (new words first, as ordered
  // below); the scores choose among them, and then fill the session. A card presents the words it
  // is credited to: a word that is only the context of a pronunciation card's word gets no card of
  // its own from it, so it is not presented there.
  const presentsOf = new Map<Candidate, readonly string[]>();
  const presents = (c: Candidate): readonly string[] => presentsOf.get(c) ?? presentsOf.set(c, creditedParts(c.ex)).get(c) ?? [];
  const presentable = new Set(candidates.flatMap((c) => presents(c).filter((part) => targets.has(part))));
  const presented = new Set<string>();
  const remaining = [...candidates];
  // Whether, once `pick` is taken, the new parts still missing can all be presented in the places left:
  // the remaining cards that can present them now, taken greedily (most missing parts first), each
  // template within its cap. The caps are shared by every new part's cards: picked by score alone, a
  // lesson bringing in many words could spend the places of the templates that present them on some
  // and leave others with no card it can still take (mr's colours lesson left out two once a word's
  // clip, and with it the cards drawn, went). So a card presenting a missing part must keep the rest
  // presentable, where one can.
  const keepsPresentable = (pick: Candidate, missing: readonly string[]): boolean => {
    const left = new Set(missing.filter((part) => !presents(pick).includes(part)));
    const used = new Map<TemplateId, number>([[pick.ex.template, 1]]);
    const room = (c: Candidate): boolean => sameOf(c.ex.template) + (used.get(c.ex.template) ?? 0) < capOf(c.ex.template);
    const open = remaining.filter((c) => c !== pick && !reviewItems.has(c.ex.item) && presents(c).some((part) => left.has(part)) && gated(c));
    for (let places = size - chosen.length - 1; left.size > 0; places--) {
      if (places <= 0) return false;
      let best: Candidate | undefined;
      let most = 0;
      for (const c of open) {
        if (!room(c)) continue;
        const n = presents(c).filter((part) => left.has(part)).length;
        if (n > most) {
          best = c;
          most = n;
        }
      }
      if (best === undefined) return false;
      used.set(best.ex.template, (used.get(best.ex.template) ?? 0) + 1);
      for (const part of presents(best)) left.delete(part);
    }
    return true;
  };
  const showing = new Set<Candidate>();
  // A review aims at what is due (the owner's ruling of 2026-11-22): while a due facet is not yet
  // exercised and the session can take a card for it and still come near its target success, its
  // next card is one that credits such a facet, the calibration choosing among them (easy ones
  // first); where it cannot, the calibration balances with easier cards. And the most forgotten due
  // facet with a card gets one whatever the calibration says (below the loop): every review makes
  // progress.
  const aiming = request.mode === "review";
  const dueKeys = aiming ? [...due.keys()] : [];
  while (chosen.length < size && remaining.length > 0) {
    builtWordsWait = quotas.some((q) => q.facet === "produce" && q.picked < q.quota) && remaining.some((c) => shows(c, "produce") && sameOf(c.ex.template) < capOf(c.ex.template));
    const missing = [...presentable].filter((part) => !presented.has(part));
    const mustPresent = missing.length > 0 && remaining.some((c) => allowed(c) && presents(c).some((part) => missing.includes(part)));
    // Once new words are presented, at each spread-out place a card that has a word show a skill it
    // lacks (ADR 0101): of the skill furthest from its quota.
    const shown = quotas.reduce((a, q) => a + q.picked, 0);
    const slot = !mustPresent && shown < quota && chosen.length >= Math.floor(((shown + 1) * size) / (quota + 1));
    const owed = slot
      ? quotas.filter((q) => q.picked < q.quota && (affordable(q.facet, remaining) || (q.first && q.picked === 0 && takeable(q.facet, remaining)))).sort((a, b) => a.picked / a.quota - b.picked / b.quota)[0]
      : undefined;
    // The built words' own slots: once the sentences' slots are settled (filled, or none left to fill).
    const building = !mustPresent && owed === undefined && !builtWordsWait ? buildingFrom(remaining) : undefined;
    // The nearest gate's skills come first (`pull` lists them so): a gate waiting on one skill is not passed over for
    // the words of one waiting on many.
    const pullKey =
      !mustPresent && owed === undefined && building === undefined && pulled < pullSlots
        ? [...pull].find((k) => !covered.has(k) && remaining.some((c) => pullable(c) && keysOf(c).includes(k)))
        : undefined;
    const pulling = pullKey !== undefined;
    // A review's next card is for a due facet not yet exercised, while one has a card the session
    // can take and still come near its target (as a typing slot is taken, `affordableOf`).
    const unaimed = aiming && owed === undefined && building === undefined && !pulling ? new Set(dueKeys.filter((k) => !covered.has(k))) : undefined;
    const aims = (c: Candidate): boolean => unaimed !== undefined && keysOf(c).some((k) => unaimed.has(k));
    const aimNow = unaimed !== undefined && unaimed.size > 0 && affordableOf(aims, remaining);
    // Self-rated speaking moves no verdict (L6): it can always be afforded.
    const aimSpoken = !aimNow && unaimed !== undefined && unaimed.size > 0 && remaining.some((c) => allowed(c) && selfRated(c) && aims(c));
    let best = -1;
    let bestScore = Number.NEGATIVE_INFINITY;
    for (const [i, c] of remaining.entries()) {
      if (pullKey === undefined ? !allowed(c) : !(pullable(c) && keysOf(c).includes(pullKey))) continue;
      if (mustPresent && !presents(c).some((part) => missing.includes(part))) continue;
      if (owed !== undefined && !shows(c, owed.facet)) continue;
      if (building !== undefined && !building(c)) continue;
      if (aimNow && !aims(c)) continue;
      if (aimSpoken && !(selfRated(c) && aims(c))) continue;
      const s = score(c);
      if (s > bestScore + 1e-12) {
        best = i;
        bestScore = s;
      }
    }
    // Of the cards presenting a missing part, the best that leaves the rest presentable, where one does.
    if (mustPresent && best >= 0 && !keepsPresentable(remaining[best] as Candidate, missing)) {
      const ranked = remaining
        .flatMap((c, i) => (i !== best && allowed(c) && presents(c).some((part) => missing.includes(part)) ? [{ i, s: score(c) }] : []))
        .sort((a, b) => b.s - a.s || a.i - b.i);
      const kept = ranked.find(({ i }) => keepsPresentable(remaining[i] as Candidate, missing));
      if (kept !== undefined) best = kept.i;
    }
    if (best < 0) break;
    const [pick] = remaining.splice(best, 1);
    if (pick === undefined) break;
    for (const q of quotas)
      if (shows(pick, q.facet)) {
        q.picked += 1;
        showing.add(pick);
      }
    if (pulling) pulled += 1;
    for (const x of buildSlots)
      if (x.wanted(pick)) {
        x.built = true;
        showing.add(pick);
      }
    chosen.push(pick);
    for (const part of presents(pick)) presented.add(part);
    if (RECOGNITION.has(pick.ex.template)) for (const part of pick.ex.parts) if (targets.has(part)) recognized.add(part);
    for (const k of keysOf(pick)) covered.add(k);
  }

  // Every review clears something: the most forgotten due facet a card can be planned for gets one,
  // whatever the calibration chose. It takes the place of a card of its own template where that
  // template's cap is reached, else of the last card no slot asked for.
  if (aiming) {
    const most = dueKeys.find((k) => candidates.some((c) => keysOf(c).includes(k) && (chosen.includes(c) || gated(c))));
    if (most !== undefined && !chosen.some((c) => keysOf(c).includes(most))) {
      const pick = remaining.filter((c) => keysOf(c).includes(most) && gated(c)).sort((a, b) => score(b) - score(a) || a.order - b.order)[0];
      if (pick !== undefined) {
        const full = sameOf(pick.ex.template) >= capOf(pick.ex.template);
        const spare = full ? [...chosen].reverse().find((c) => c.ex.template === pick.ex.template) : [...chosen].reverse().find((c) => !showing.has(c));
        if (!full && chosen.length < size) chosen.push(pick);
        else if (spare !== undefined) chosen.splice(chosen.indexOf(spare), 1, pick);
      }
    }
  }

  // A word's pronunciation as its script leaves it out, in its sentence (ADR 0054, 0095): one card a
  // lesson where the course can make one (a hard card, which the calibration alone rarely picks). When
  // the plan is full, it takes the place of the last card no new word depends on.
  if (request.mode === "lesson" && !chosen.some((c) => PRONOUNCE.has(c.ex.template))) {
    const pick = remaining.filter((c) => PRONOUNCE.has(c.ex.template) && allowed(c)).sort((a, b) => score(b) - score(a) || a.order - b.order)[0];
    if (pick !== undefined) {
      const presentedBy = (part: string, except: Candidate): boolean => chosen.some((c) => c !== except && presents(c).includes(part));
      const spare = [...chosen].reverse().find((c) => !showing.has(c) && presents(c).every((part) => !targets.has(part) || presentedBy(part, c)));
      if (chosen.length < size) chosen.push(pick);
      else if (spare !== undefined) chosen.splice(chosen.indexOf(spare), 1, pick);
    }
  }

  // A tone heard and named (ADR 0046, 0125): one card a lesson where the course can make one, from a
  // clip a person confirmed. It is hard (p̂ about 0.5), so the calibration alone never picks it, and
  // it takes a place as a pronunciation card does, never that card's. Where the app offers no tones,
  // the course is not heard or the learner is not listening (a break, listening turned off for good),
  // the template is left out of the candidates; listening turned off is checked here as well.
  if (request.mode === "lesson" && !facetsOff.has(TEMPLATES["tone-identify"].facet) && !chosen.some((c) => c.ex.template === "tone-identify")) {
    const pick = remaining.filter((c) => c.ex.template === "tone-identify" && allowed(c)).sort((a, b) => score(b) - score(a) || a.order - b.order)[0];
    if (pick !== undefined) {
      const presentedBy = (part: string, except: Candidate): boolean => chosen.some((c) => c !== except && presents(c).includes(part));
      const spare = [...chosen].reverse().find((c) => !showing.has(c) && !PRONOUNCE.has(c.ex.template) && presents(c).every((part) => !targets.has(part) || presentedBy(part, c)));
      if (chosen.length < size) chosen.push(pick);
      else if (spare !== undefined) chosen.splice(chosen.indexOf(spare), 1, pick);
    }
  }

  // ---- 5. end on a likely success
  if (chosen.length > 2) {
    const tail = chosen.slice(-3);
    const easiest = tail.reduce((a, b) => (b.p > a.p ? b : a));
    chosen.splice(chosen.indexOf(easiest), 1);
    chosen.push(easiest);
  }
  const marked = (ex: Exercise): Exercise => (reviewItems.has(ex.item) ? { ...ex, review: true } : ex);
  const exercises = chosen.map((c) => marked(c.ex));
  const predictions = chosen.map((c) => c.p);
  // ---- 6. the gate (ADR 0173): a lesson or a review ends with the gates open now, before its last card.
  if (options.gates === true && (request.mode === "lesson" || request.mode === "review")) {
    const gates = gateCards(course, state, { today: options.today ?? now.slice(0, 10), band: options.pace, facetsOff }).filter((ex) => !exclude.has(ex.template));
    const at = Math.max(0, exercises.length - 1);
    exercises.splice(at, 0, ...gates);
    predictions.splice(at, 0, ...gates.map((ex) => predictExercise(state, ex, orthography, now)));
  }
  return { request, exercises, predictions, planner: PLANNER };
};
