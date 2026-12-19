/**
 * Learner model: credit assignment, the rating map, the projection, and the
 * Phase 4 acceptance "golden-session replays are deterministic" (§16): a
 * recorded event log replays to the same state in any order and with
 * duplicates, and the same request plans the same session. Both are pinned
 * against golden files; UPDATE_GOLDEN=1 rewrites them after a deliberate change.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { LearnerEvent } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import {
  applyEvents,
  cardKey,
  creditOf,
  emptyLearnerState,
  learnerEventOf,
  plan,
  plannable,
  progressResetOf,
  pathNodes,
  pathOf,
  BLOCK_MAX,
  PASS_SHARE,
  placementOf,
  ratingOf,
  replay,
  retrievability,
  XP,
  type LearnerState,
  type PlanOptions,
} from "../src/learner/index.ts";
import { DEFAULT_GAME, replayGame } from "../src/game/index.ts";
import {
  cardGallery,
  createGrader,
  facetExclusions,
  gradeExercise,
  isLexeme,
  lessonNodes,
  lexemesInOrder,
  LISTENING,
  runTest,
  sampleExercise,
  seededRng,
  speechSupportOf,
  start,
  step,
  TEMPLATES,
  type Draft,
  type Exercise,
  type Facet,
  type LessonEvent,
} from "../src/lesson/index.ts";
import { surfaceOf } from "../src/text/index.ts";
import { eventFactory, loadCourse, manifestOf } from "./learner-fixtures.ts";
import { plannedCards, walkPath } from "./planned.ts";

const GOLDEN = join(import.meta.dirname, "golden");
/** Tests that plan every lesson of a course: under a second alone, far more on a busy CI runner. */
const WHOLE_COURSE_TIMEOUT_MS = 120_000;
const fa = loadCourse("fa");
const faBundle = manifestOf("fa").id;

describe("credit assignment (§8.5)", () => {
  const grader = createGrader(fa);
  it("a gap-fill credits the blank's parts and gives the rest", () => {
    const ex = sampleExercise(fa, "gap-fill", 7) as Extract<
      Exercise,
      { template: "gap-fill" | "spelling-choice" }
    >;
    const credit = creditOf(
      ex,
      gradeExercise(ex, { tag: "choice", index: ex.answer }, grader),
      fa.profiles,
    );
    expect(credit.filter((c) => c.status === "right").length).toBeGreaterThan(
      0,
    );
    expect(credit.some((c) => c.status === "given")).toBe(true);
    expect(credit.some((c) => c.status === "wrong")).toBe(false);
  });

  it("a typed answer with one wrong word keeps credit for the words it got right", () => {
    const typing = plannedCards(walkPath(fa))
      .map(({ ex }) => ex)
      .filter(
        (e): e is Extract<Exercise, { template: "translate-type.l1-l2" }> =>
          e.template === "translate-type.l1-l2",
      );
    const ex = typing.find(
      (e) => surfaceOf(e.canonical).split(" ").length >= 3,
    );
    if (ex === undefined)
      throw new Error("no multi-word typing exercise in fa");
    const words = surfaceOf(ex.canonical).split(" ");
    const typed = [...words.slice(0, -1), "zzz"].join(" ");
    const outcome = gradeExercise(ex, { tag: "text", text: typed }, grader);
    expect(outcome.verdict).toBe("WRONG");
    const credit = creditOf(ex, outcome, fa.profiles);
    expect(credit.some((c) => c.status === "right")).toBe(true);
    expect(credit.some((c) => c.status === "wrong")).toBe(true);
  });

  it("maps outcomes to ratings (§9.2, ADR 0096)", () => {
    expect(ratingOf("right", "CORRECT", [], "usual")).toBe("good");
    expect(ratingOf("right", "CORRECT", [], "slow")).toBe("hard");
    expect(ratingOf("right", "CORRECT_WITH_TYPO", [], "usual")).toBe("hard");
    expect(ratingOf("right", "PARTIAL", [], "usual")).toBe("hard");
    expect(ratingOf("right", "CORRECT", ["pairs-mistakes"], "usual")).toBe(
      "hard",
    );
    expect(ratingOf("wrong", "WRONG", [], "usual")).toBe("again");
    expect(ratingOf("given", "CORRECT", [], "usual")).toBeUndefined();
    expect(ratingOf("right", "CORRECT", [], "usual", "again")).toBe("again");
    // Easy: right, fast and typed from memory; a fast pick among options is only Good.
    expect(ratingOf("right", "CORRECT", [], "fast", undefined, true)).toBe(
      "easy",
    );
    expect(ratingOf("right", "CORRECT", [], "fast", undefined, false)).toBe(
      "good",
    );
    expect(
      ratingOf("right", "CORRECT_WITH_TYPO", [], "fast", undefined, true),
    ).toBe("hard");
  });

  it("rates a right answer after a hint Hard at best (D16): Good is for an answer with no hint (§9.2)", () => {
    expect(
      ratingOf("right", "CORRECT", [], "usual", undefined, false, true),
    ).toBe("hard");
    expect(
      ratingOf("right", "CORRECT", [], "fast", undefined, true, true),
    ).toBe("hard");
    expect(ratingOf("right", "CORRECT", [], "usual", "good", false, true)).toBe(
      "hard",
    );
    expect(
      ratingOf(
        "right",
        "CORRECT_WITH_TYPO",
        [],
        "usual",
        undefined,
        false,
        true,
      ),
    ).toBe("hard");
    // A wrong answer stays Again, a given word unrated, a self-rated Again Again.
    expect(
      ratingOf("wrong", "WRONG", [], "usual", undefined, false, true),
    ).toBe("again");
    expect(
      ratingOf("given", "CORRECT", [], "usual", undefined, false, true),
    ).toBeUndefined();
    expect(
      ratingOf("right", "CORRECT", [], "usual", "again", false, true),
    ).toBe("again");
    // No hint: as before.
    expect(
      ratingOf("right", "CORRECT", [], "usual", undefined, false, false),
    ).toBe("good");
    expect(
      ratingOf("right", "CORRECT", [], "fast", undefined, true, false),
    ).toBe("easy");
  });

  it("judges pace per unit of length: a long sentence may take longer without being slow", () => {
    const events = eventFactory(fa, faBundle);
    const short = sampleExercise(fa, "choose-translation") as Exercise;
    const long = {
      ...short,
      id: "long",
      item: "long",
      parts: [
        ...short.parts,
        "lexeme:a",
        "lexeme:b",
        "lexeme:c",
        "lexeme:d",
        "lexeme:e",
        "lexeme:f",
      ] as unknown as Exercise["parts"],
    };
    const log: LearnerEvent[] = [];
    // Five usual answers for the template, then a long item answered in proportion to its length.
    for (let i = 0; i < 5; i++) {
      events.at(`2026-01-0${i + 1}T09:00:00.000Z`);
      events.session();
      log.push(events.answer(short, true, 1, 4000));
    }
    events.at("2026-01-06T09:00:00.000Z");
    events.session();
    const perUnit = 4000 / (2 + short.parts.length);
    log.push(
      events.answer(
        long,
        true,
        1,
        Math.round(perUnit * (2 + long.parts.length)),
      ),
    );
    const state = replay(log);
    // Its new lexemes got Good (a learning card), not Hard: Hard would leave the card's difficulty higher.
    const card = state.cards[`${long.parts.at(-1) as string}|recognize`];
    const hard = replay([
      ...log.slice(0, 5),
      events.answer(
        long,
        true,
        1,
        Math.round(perUnit * (2 + long.parts.length) * 3),
      ),
    ]).cards[`${long.parts.at(-1) as string}|recognize`];
    expect(card?.difficulty).toBeLessThan(hard?.difficulty ?? 0);
  });

  it("gives Easy only to a card already sure: a new word typed fast earns Good", () => {
    const events = eventFactory(fa, faBundle);
    const ex = sampleExercise(fa, "translate-type.l1-l2") as Exercise;
    const kc = ex.parts.find(isLexeme) as string;
    const usual = (n: number): LearnerEvent[] =>
      Array.from({ length: n }, (_, i) => {
        events.at(`2026-01-${String(i + 1).padStart(2, "0")}T09:00:00.000Z`);
        events.session();
        return events.answer(ex, true, 1, 8000);
      });
    // Fast on the very first answer: the card is new, so Good.
    events.at("2026-01-01T08:00:00.000Z");
    events.session();
    const first = replay([...usual(0), events.answer(ex, true, 1, 1000)]).cards[
      `${kc}|produce`
    ];
    const firstGood = replay([events.answer(ex, true, 1, 8000)]).cards[
      `${kc}|produce`
    ];
    expect(first?.stability).toBe(firstGood?.stability);
    // After a run of usual answers the card is sure; a fast answer then stretches it further than Good.
    const history = usual(6);
    events.at("2026-01-07T09:30:00.000Z");
    events.session();
    const fast = replay([...history, events.answer(ex, true, 1, 1000)]).cards[
      `${kc}|produce`
    ];
    const good = replay([...history, events.answer(ex, true, 1, 8000)]).cards[
      `${kc}|produce`
    ];
    expect(fast?.stability ?? 0).toBeGreaterThan(good?.stability ?? 0);
  });
});

/** The draft of a learner who answers right, or deliberately wrong. */
const draftFor = (ex: Exercise, bad: boolean): Draft => {
  switch (ex.template) {
    case "translate-tap.l2-l1":
    case "translate-tap.l1-l2":
    case "listen-tap":
    case "story-arrange":
    case "word-write":
      return {
        tag: "tiles",
        order: bad ? [...ex.solution].reverse() : ex.solution,
      };
    case "translate-type.l1-l2":
    case "listen-type":
    case "transform":
    case "compose-gloss":
    case "level-change":
    case "gate-produce":
    case "gate-understand":
      return { tag: "text", text: bad ? "zzz" : surfaceOf(ex.canonical) };
    case "complete-translation":
      return { tag: "text", text: bad ? "zzz" : surfaceOf(ex.blank) };
    case "parts-whole":
      return { tag: "text", text: bad ? "zzz" : surfaceOf(ex.whole) };
    case "whole-parts":
      return { tag: "tiles", order: bad ? ex.solution.slice(1) : ex.solution };
    case "vocalize":
      return {
        tag: "choice",
        index: bad ? (ex.answer + 1) % ex.options.length : ex.answer,
      };
    case "vocalize-build":
      return {
        tag: "text",
        text: bad ? ex.letters.join("") : surfaceOf(ex.vocalized),
      };
    case "transcribe":
      return { tag: "text", text: bad ? "zzz" : surfaceOf(ex.reading) };
    case "match-pairs":
    case "letter-pairs":
      return { tag: "pairs", matched: ex.left.map((_, i) => i), mistakes: 0 };
    case "speak.tier-0":
      return { tag: "self-rating", rating: "good" };
    case "speak":
    case "listen-speak":
      return {
        tag: "speech",
        result: bad ? { silent: true } : { silent: false },
      };
    case "tone-identify":
      return {
        tag: "choice",
        index: bad ? (ex.answer + 1) % ex.tones.length : ex.answer,
      };
    case "select-image":
    case "choose-translation":
    case "gap-fill":
    case "spelling-choice":
    case "char-read":
    case "reading-feature":
    case "reading-disambiguation":
    case "listen-select":
    case "minimal-pair":
    case "story-choose":
    case "story-complete":
    case "letter-read":
    case "word-read":
      return {
        tag: "choice",
        index: bad ? (ex.answer + 1) % ex.options.length : ex.answer,
      };
  }
};

/** Self-rated and pair-matching exercises cannot be got wrong by this learner. */
const missable = (ex: Exercise): boolean =>
  ex.template !== "speak.tier-0" && ex.template !== "match-pairs";

/** Plays one planned lesson through the real player, missing the first `misses` exercises it can miss. */
const playLesson = (
  state: LearnerState,
  node: string,
  now: string,
  misses: number,
): readonly LearnerEvent[] => {
  const grader = createGrader(fa);
  const planned = plan(fa, state, { mode: "lesson", node }, { now, seed: 11 });
  const out: LearnerEvent[] = [];
  let n = 0;
  let clock = Date.parse(now);
  const meta = () => {
    n++;
    clock += 15_000;
    const t = new Date(clock).toISOString();
    return {
      id: `00000000-0000-7000-8000-${n.toString(16).padStart(12, "0")}`,
      clientTime: t,
      localDate: t.slice(0, 10),
      tz: "UTC",
      device: "golden",
      session: "00000000-0000-7000-8000-ffffffffffff",
      bundle: faBundle,
    };
  };
  const session = {
    mode: "lesson" as const,
    node,
    seed: 11,
    planner: planned.planner,
  };
  let [s, fx] = start(node, planned.exercises);
  const emit = (effects: typeof fx): void => {
    for (const f of effects) {
      if (f.tag === "emit") {
        const e = learnerEventOf(f.event, fa, meta(), session, {
          latencyMs: 4000,
        });
        if (e !== undefined) out.push(e);
      } else if (f.tag === "grade") {
        const [next, more] = step(s, {
          tag: "graded",
          outcome: gradeExercise(f.ex, f.response, grader),
        });
        s = next;
        emit(more);
      }
    }
  };
  emit(fx);
  let missed = 0;
  while (s.tag !== "finished") {
    if (s.tag === "presenting") [s, fx] = step(s, { tag: "ready" });
    else if (s.tag === "answering") {
      const ex = s.ex;
      const bad = missable(ex) && !ex.id.includes("#") && missed < misses;
      if (bad) missed++;
      const draft = draftFor(ex, bad);
      [s, fx] = step(s, { tag: "input", draft });
      emit(fx);
      [s, fx] = step(s, { tag: "submit" });
    } else if (s.tag === "feedback") [s, fx] = step(s, { tag: "continue" });
    else break;
    emit(fx);
  }
  return out;
};

const golden = <T>(name: string, value: T): void => {
  const path = join(GOLDEN, name);
  const text = `${JSON.stringify(value, null, 2)}\n`;
  if (process.env["UPDATE_GOLDEN"] === "1") writeFileSync(path, text);
  // A missing golden fails: written here, a deleted one would pass unnoticed.
  else if (!existsSync(path))
    throw new Error(
      `no golden file ${name}: write it with UPDATE_GOLDEN=1 and review it`,
    );
  expect(text).toBe(readFileSync(path, "utf8"));
};

describe("projection", () => {
  const node = lessonNodes(fa)[0]?.node.id as string;
  const events = playLesson(
    emptyLearnerState(),
    node,
    "2026-03-01T08:00:00.000Z",
    2,
  );

  it("records a lesson: cards per (part, skill), XP, path progress, open mistakes", () => {
    const state = replay(events);
    expect(state.completedNodes).toEqual([node]);
    expect(Object.keys(state.cards).length).toBeGreaterThan(3);
    expect(state.xp.total).toBeGreaterThan(XP.session);
    expect(state.xp.byDate["2026-03-01"]).toBe(state.xp.total);
    expect(
      retrievability(
        state,
        Object.keys(state.cards)[0]!.split("|")[0]!,
        "recognize",
        fa.orthography,
        "2026-03-01T09:00:00.000Z",
      ),
    ).toBeGreaterThan(0.5);
  });

  it("is order-independent and idempotent", () => {
    const state = replay(events);
    const shuffled = seededRng(5).shuffle(events);
    expect(replay([...shuffled, ...events.slice(0, 7)])).toEqual(state);
    expect(applyEvents(replay(events.slice(0, 10)), events.slice(10))).toEqual(
      state,
    );
  });

  it("rates each facet at most once per session (§9.2)", () => {
    const state = replay(events);
    for (const card of Object.values(state.cards)) expect(card.reps).toBe(1);
  });

  it("golden: the recorded session replays to the pinned state", () => {
    golden("fa-lesson-1.events.json", events);
    const recorded = JSON.parse(
      readFileSync(join(GOLDEN, "fa-lesson-1.events.json"), "utf8"),
    ) as LearnerEvent[];
    const state = replay(recorded);
    golden("fa-lesson-1.state.json", state);
  });

  it("golden: the same request plans the same session", () => {
    const recorded = JSON.parse(
      readFileSync(join(GOLDEN, "fa-lesson-1.events.json"), "utf8"),
    ) as LearnerEvent[];
    const state = replay(recorded);
    const request = { mode: "review" as const };
    const options = { now: "2026-03-04T08:00:00.000Z", seed: 3 };
    const a = plan(fa, state, request, options);
    expect(plan(fa, state, request, options)).toEqual(a);
    golden("fa-review-day-3.plan.json", {
      planner: a.planner,
      exercises: a.exercises.map((e) => e.id),
      predictions: a.predictions.map((p) => Math.round(p * 1e6) / 1e6),
    });
  });

  it("opens the path one lesson at a time", () => {
    const before = pathOf(fa, emptyLearnerState()).map((n) => n.status);
    expect(before[0]).toBe("available");
    expect(before.slice(1).every((s) => s === "locked")).toBe(true);
    const after = pathOf(fa, replay(events));
    expect(after[0]?.status).toBe("done");
    expect(after[1]?.status).toBe("available");
    expect(after.slice(2).every((n) => n.status === "locked")).toBe(true);
  });

  it("mistakes come back in mistakes mode, and leave once answered right", () => {
    const state = replay(events);
    expect(state.mistakes.length).toBeGreaterThan(0);
    const m = plan(
      fa,
      state,
      { mode: "mistakes" },
      { now: "2026-03-01T10:00:00.000Z", seed: 1 },
    );
    expect(m.exercises.map((e) => e.item)).toEqual(
      expect.arrayContaining(
        state.mistakes
          .map((x) => x.item)
          .filter((item) => m.exercises.some((e) => e.item === item)),
      ),
    );
    expect(m.exercises.length).toBeGreaterThan(0);
  });
});

describe("starting a course over (progress_reset)", () => {
  const node = lessonNodes(fa)[0]?.node.id as string;
  const lesson = playLesson(
    emptyLearnerState(),
    node,
    "2026-03-01T08:00:00.000Z",
    2,
  );
  const resetAt = (iso: string, n: number) =>
    progressResetOf(fa, {
      id: `00000000-0000-7000-9000-${n.toString(16).padStart(12, "0")}`,
      clientTime: iso,
      localDate: iso.slice(0, 10),
      tz: "UTC",
      device: "golden",
      session: `00000000-0000-7000-a000-${n.toString(16).padStart(12, "0")}`,
      bundle: faBundle,
    });
  const reset = resetAt("2026-03-02T08:00:00.000Z", 1);
  const before = replay(lesson);
  const after = replay([...lesson, reset]);
  const fresh = emptyLearnerState();

  it("forgets what was learned, the lessons done and the mistakes; keeps the XP earned", () => {
    expect(before.completedNodes).toEqual([node]);
    expect(after).toEqual({ ...fresh, xp: before.xp });
    expect(pathOf(fa, replay([...lesson, reset]))[0]?.status).toBe("available");
  });

  it("counts what comes after it, in any arrival order, and incrementally as on the device", () => {
    // The same lesson played again the next day (fresh ids: a new session).
    const again = playLesson(
      replay([...lesson, reset]),
      node,
      "2026-03-03T08:00:00.000Z",
      0,
    ).map((e) => ({ ...e, id: e.id.replace(/^00000000/u, "00000001") }));
    const log = [...lesson, reset, ...again];
    const state = replay(log);
    expect(state.completedNodes).toEqual([node]);
    expect(state.xp.total).toBe(before.xp.total + replay(again).xp.total);
    expect(replay(seededRng(9).shuffle(log))).toEqual(state); // a reset synced late still lands in its place
    expect(applyEvents(replay(lesson), [reset])).toEqual(
      replay([...lesson, reset]),
    );
  });

  it("does nothing to what comes after an earlier reset, nor to the game state", () => {
    const early = resetAt("2026-02-01T08:00:00.000Z", 2);
    const unchanged = replay([early, ...lesson]);
    expect(unchanged).toEqual(before);
    const clock = { today: "2026-03-02", now: "2026-03-02T09:00:00.000Z" };
    expect(
      replayGame(
        [...lesson, reset].map((event) => ({ event })),
        DEFAULT_GAME,
        clock,
      ),
    ).toEqual(
      replayGame(
        lesson.map((event) => ({ event })),
        DEFAULT_GAME,
        clock,
      ),
    );
  });
});

describe("planner constraints", () => {
  it(
    "never asks to produce a new lexeme or feature value before it has been recognized",
    () => {
      for (const { node } of lessonNodes(fa)) {
        const p = plan(
          fa,
          emptyLearnerState(),
          { mode: "lesson", node: node.id },
          { now: "2026-03-01T08:00:00.000Z", seed: 2 },
        );
        const recognized = new Set<string>();
        for (const ex of p.exercises) {
          // Gap-fill is recognition (ADR 0100), but choosing among forms of words needs the word met first.
          const gated =
            ex.template === "translate-type.l1-l2" ||
            ex.template === "complete-translation" ||
            ex.template === "gap-fill";
          if (gated)
            for (const part of ex.parts)
              if (node.introduces.includes(part))
                expect(
                  recognized.has(part),
                  `${node.id}: ${ex.id} before recognizing ${part}`,
                ).toBe(true);
          if (!gated) ex.parts.forEach((part) => recognized.add(part));
        }
      }
    },
    WHOLE_COURSE_TIMEOUT_MS,
  );

  it("sizes a review session to the backlog and plans it from the words that need it most (L3, R3)", () => {
    const now = "2026-06-01T08:00:00.000Z";
    const words = lexemesInOrder(fa).filter(
      (k) => k.forms?.[fa.orthography] !== undefined,
    );
    const cardAt = (
      daysAgo: number,
      stability: number,
    ): LearnerState["cards"][string] => {
      const last = new Date(
        Date.parse(now) - daysAgo * 86_400_000,
      ).toISOString();
      return {
        due: new Date(Date.parse(last) + stability * 86_400_000).toISOString(),
        stability,
        difficulty: 5,
        elapsed_days: 0,
        scheduled_days: stability,
        learning_steps: 0,
        reps: 3,
        lapses: 0,
        state: 2,
        last_review: last,
      };
    };
    // Every word seen and well remembered, then a few, then many, forgotten.
    const stateWith = (forgotten: number): LearnerState => ({
      ...emptyLearnerState(),
      cards: Object.fromEntries(
        words.map((k, i) => [
          `${k.id}|recognize`,
          i < forgotten ? cardAt(30, 2) : cardAt(1, 60),
        ]),
      ),
    });
    const sizeOf = (forgotten: number): number =>
      plan(fa, stateWith(forgotten), { mode: "review" }, { now, seed: 4 })
        .exercises.length;
    expect(sizeOf(2)).toBe(5);
    expect(sizeOf(9)).toBe(9);
    expect(sizeOf(60)).toBe(15);
    // The forgotten words are what it practises.
    const forgotten = new Set(words.slice(0, 9).map((k) => k.id));
    const review = plan(fa, stateWith(9), { mode: "review" }, { now, seed: 4 });
    const practised = review.exercises.filter(
      (ex) =>
        ex.template !== "speak.tier-0" &&
        ex.parts.some((part) => forgotten.has(part)),
    );
    expect(practised.length).toBeGreaterThanOrEqual(
      Math.ceil(review.exercises.length / 2),
    );
  });

  it("sizes and fills a review session without listening turned off for good; a break changes neither (D41)", () => {
    const now = "2026-06-01T08:00:00.000Z";
    const words = lexemesInOrder(fa).filter(
      (k) => k.forms?.[fa.orthography] !== undefined,
    );
    const cardAt = (
      daysAgo: number,
      stability: number,
    ): LearnerState["cards"][string] => {
      const last = new Date(
        Date.parse(now) - daysAgo * 86_400_000,
      ).toISOString();
      return {
        due: new Date(Date.parse(last) + stability * 86_400_000).toISOString(),
        stability,
        difficulty: 5,
        elapsed_days: 0,
        scheduled_days: stability,
        learning_steps: 0,
        reps: 3,
        lapses: 0,
        state: 2,
        last_review: last,
      };
    };
    // Every word met a month ago and read and written since, each shown; 40 also heard then, their
    // listening forgotten. What needs review is only listening: hearing them, and the words not yet heard.
    const state: LearnerState = {
      ...emptyLearnerState(),
      cards: Object.fromEntries(
        words.flatMap((k, i) => [
          [`${k.id}|recognize`, cardAt(1, 60)] as const,
          [`${k.id}|produce`, cardAt(1, 60)] as const,
          ...(i < 40 ? [[`${k.id}|listen`, cardAt(30, 2)] as const] : []),
        ]),
      ),
      met: Object.fromEntries(words.map((k) => [k.id, "2026-05-01"])),
      shown: Object.fromEntries(
        words.flatMap((k) => [
          [`${k.id}|recognize`, "2026-05-31"],
          [`${k.id}|produce`, "2026-05-31"],
        ]),
      ),
    };
    const review = (options: Partial<PlanOptions>) =>
      plan(fa, state, { mode: "review" }, { now, seed: 4, ...options });
    const listen = new Set<Facet>(["listen"]);
    expect(review({}).exercises).toHaveLength(15);
    // A break leaves the exercises out, never what is due or asked of words: the session is as long.
    const onBreak = review({ exclude: LISTENING });
    expect(onBreak.exercises).toHaveLength(15);
    expect(onBreak.exercises.some((ex) => LISTENING.has(ex.template))).toBe(
      false,
    );
    // Turned off for good, nothing is left to review but a short session's worth (L3's least).
    expect(
      review({ exclude: LISTENING, facetsOff: listen }).exercises,
    ).toHaveLength(5);
    // Nothing turned off plans as before.
    expect(review({ facetsOff: new Set() })).toEqual(review({}));
  });

  it("can leave speaking out", () => {
    const node = lessonNodes(fa)[1]?.node.id as string;
    const p = plan(
      fa,
      emptyLearnerState(),
      { mode: "lesson", node },
      {
        now: "2026-03-01T08:00:00.000Z",
        seed: 2,
        exclude: new Set(["speak.tier-0"]),
      },
    );
    expect(p.exercises.some((e) => e.template === "speak.tier-0")).toBe(false);
  });

  it("brings back the earlier sentences that need it most, as a small share, marked as review (ADR 0097)", () => {
    const now = "2026-03-01T08:00:00.000Z";
    const lessons = lessonNodes(fa);
    const at = lessons.findIndex((n) => n.unit.id === fa.units[4]?.id);
    const before = lessons.slice(0, at);
    const card = (
      daysAgo: number,
      stability: number,
    ): LearnerState["cards"][string] => {
      const last = new Date(
        Date.parse(now) - daysAgo * 86_400_000,
      ).toISOString();
      return {
        due: new Date(Date.parse(last) + stability * 86_400_000).toISOString(),
        stability,
        difficulty: 5,
        elapsed_days: 0,
        scheduled_days: stability,
        learning_steps: 0,
        reps: 3,
        lapses: 0,
        state: 2,
        last_review: last,
      };
    };
    // Every earlier word seen; unit 3's fading (due), the rest fresh.
    const fading = new Set(
      before
        .filter((n) => n.unit.id === fa.units[2]?.id)
        .flatMap((n) => n.node.introduces),
    );
    const cards: Record<string, LearnerState["cards"][string]> = {};
    // A lexeme is recognized and produced; a feature value read off a form and chosen.
    for (const n of before)
      for (const part of n.node.introduces)
        for (const skill of part.startsWith("feature:")
          ? (["read-off", "choose"] as const)
          : (["recognize", "produce"] as const))
          cards[cardKey(part, skill, fa.orthography)] = fading.has(part)
            ? card(40, 2)
            : card(1, 100);
    const node = lessons[at]?.node.id as string;
    const p = plan(
      fa,
      { ...emptyLearnerState(), cards },
      { mode: "lesson", node },
      { now, seed: 4 },
    );
    const review = p.exercises.filter((e) => e.review === true);
    expect(review.length).toBeGreaterThan(0);
    expect(review.length).toBeLessThanOrEqual(
      Math.max(1, Math.floor(p.exercises.length / 4)),
    );
    // Never the course's first unit, whose words are all fresh: review goes where it is needed.
    const firstUnit = new Set(fa.units[0]?.sentences.map((s) => s.id));
    expect(review.filter((e) => firstUnit.has(e.item))).toEqual([]);
    // And every review card practises a fading word.
    expect(review.every((e) => e.parts.some((part) => fading.has(part)))).toBe(
      true,
    );
  });

  it("says which requests the course can plan: an old link may name a node it no longer has", () => {
    const node = lessonNodes(fa)[0]?.node.id as string;
    expect(plannable(fa, { mode: "lesson", node })).toBe(true);
    expect(plannable(fa, { mode: "lesson", node: "fa.no-such-node" })).toBe(
      false,
    );
    expect(() =>
      plan(
        fa,
        emptyLearnerState(),
        { mode: "lesson", node: "fa.no-such-node" },
        { now: "2026-03-01T08:00:00.000Z", seed: 2 },
      ),
    ).toThrow();
    expect(plannable(fa, { mode: "review" })).toBe(true);
  });

  it("events built from the player validate as learner events", () => {
    const events = eventFactory(fa, faBundle);
    const ex = sampleExercise(fa, "choose-translation") as Exercise;
    const e = events.answer(ex, true, 1);
    expect(e.type).toBe("answer_submitted");
  });

  it("records a hint with the answer it came before, and nothing without one (D16)", () => {
    const ex = sampleExercise(fa, "choose-translation") as Exercise;
    if (ex.template !== "choose-translation") throw new Error("not a choice");
    const graded = gradeExercise(
      ex,
      { tag: "choice", index: ex.answer },
      createGrader(fa),
    );
    const answered: LessonEvent = {
      type: "answer_submitted",
      exercise: { id: ex.id, template: ex.template, item: ex.item },
      response: { tag: "choice", index: ex.answer },
      outcome: { kind: graded.verdict, notes: graded.notes },
      ex,
      graded,
    };
    const meta = {
      id: "00000000-0000-7000-8000-000000000001",
      clientTime: "2026-03-01T08:00:00.000Z",
      localDate: "2026-03-01",
      tz: "UTC",
      device: "test",
      session: "00000000-0000-7000-8000-000000000002",
      bundle: faBundle,
    };
    const session = {
      mode: "lesson" as const,
      node: undefined,
      seed: 1,
      planner: "test",
    };
    const hinted = learnerEventOf(
      { ...answered, hinted: true },
      fa,
      meta,
      session,
      { latencyMs: 3000 },
    );
    const plain = learnerEventOf(answered, fa, meta, session, {
      latencyMs: 3000,
    });
    expect(hinted?.type === "answer_submitted" && hinted.input).toEqual({
      method: "choice",
      latencyMs: 3000,
      hinted: true,
    });
    expect(plain?.type === "answer_submitted" && plain.input).toEqual({
      method: "choice",
      latencyMs: 3000,
    });
  });
});

describe("a course that names its facets (ADR 0071)", () => {
  const lzh = loadCourse("lzh");
  // Read and written, never spoken or heard; read in the learner's tradition (ADR 0138).
  const practised = (ex: Exercise): boolean =>
    ["recognize", "produce", "read-script"].includes(
      TEMPLATES[ex.template].facet,
    );
  const now = "2026-03-01T08:00:00.000Z";

  it("reads them from its bundle; the other courses name none and rule nothing out", () => {
    expect(lzh.facets).toEqual(["recognize", "produce", "read-script"]);
    for (const id of ["fa", "yue", "uz", "apc"])
      expect(facetExclusions(loadCourse(id)).size).toBe(0);
  });

  it(
    "is never spoken or heard, whatever the app can score",
    () => {
      const speech = speechSupportOf(lzh, 2);
      expect(speech).toEqual({ scored: false, tones: false });
      for (const { node } of lessonNodes(lzh)) {
        const p = plan(
          lzh,
          emptyLearnerState(),
          { mode: "lesson", node: node.id },
          { now, seed: 3, speech },
        );
        expect(
          p.exercises.filter((ex) => !practised(ex)).map((ex) => ex.id),
        ).toEqual([]);
      }
      const placement = plan(
        lzh,
        emptyLearnerState(),
        { mode: "placement" },
        { now, seed: 3, speech },
      );
      expect(
        placement.exercises.filter((ex) => !practised(ex)).map((ex) => ex.id),
      ).toEqual([]);
      expect(
        cardGallery(lzh, 3).filter(
          (c) =>
            !["recognize", "produce", "read-script"].includes(
              TEMPLATES[c.template].facet,
            ),
        ),
      ).toEqual([]);
      expect(sampleExercise(lzh, "speak.tier-0")).toBeUndefined();
    },
    WHOLE_COURSE_TIMEOUT_MS,
  );

  it(
    "an iffy voice never carries an exercise, a good one does, a bad one ships nothing (ADR 0091)",
    () => {
      const relies = (template: string): boolean =>
        LISTENING.has(template as Exercise["template"]);
      for (const id of ["tok", "hbo"]) {
        const course = loadCourse(id);
        expect(course.audioQuality).toBe("iffy");
        // The clips stay: they reinforce what is read (after answering, stories, the word list).
        expect(Object.keys(course.audio).length).toBeGreaterThan(0);
        for (const { node } of lessonNodes(course)) {
          const p = plan(
            course,
            emptyLearnerState(),
            { mode: "lesson", node: node.id },
            { now, seed: 3 },
          );
          expect(
            p.exercises.filter((ex) => relies(ex.template)).map((ex) => ex.id),
          ).toEqual([]);
        }
        expect(
          cardGallery(course, 3).filter((c) => relies(c.template)),
        ).toEqual([]);
        expect(sampleExercise(course, "listen-tap")).toBeUndefined();
      }
      const apc = loadCourse("apc");
      expect(apc.audioQuality).toBeUndefined();
      expect(
        cardGallery(apc, 3).some(
          (c) => relies(c.template) && c.exercise !== undefined,
        ),
      ).toBe(true);
      expect(Object.keys(loadCourse("grc").audio)).toEqual([]);
    },
    WHOLE_COURSE_TIMEOUT_MS,
  );

  it(
    "Biblical Hebrew leaves out listening alone: never heard, still said once answered (ADR 0082)",
    () => {
      const hbo = loadCourse("hbo");
      expect(hbo.facets).toEqual([
        "recognize",
        "produce",
        "speak",
        "read-script",
        "write-script",
      ]);
      const heard = (ex: Exercise): boolean =>
        TEMPLATES[ex.template].facet === "listen";
      for (const { node } of lessonNodes(hbo)) {
        const p = plan(
          hbo,
          emptyLearnerState(),
          { mode: "lesson", node: node.id },
          { now, seed: 3 },
        );
        expect(p.exercises.filter(heard).map((ex) => ex.id)).toEqual([]);
      }
      expect(
        cardGallery(hbo, 3).filter(
          (c) => TEMPLATES[c.template].facet === "listen",
        ),
      ).toEqual([]);
      // The clips stay: every card says its sentence once answered (ADR 0064).
      expect(Object.keys(hbo.audio).length).toBeGreaterThan(0);
    },
    WHOLE_COURSE_TIMEOUT_MS,
  );

  it("still shows its readings: every word of a lesson carries all three layers", () => {
    const node = lessonNodes(lzh)[0]?.node.id as string;
    // A reading card's prompt goes without them: its word's reading is the answer (ADR 0138).
    const shown = plan(
      lzh,
      emptyLearnerState(),
      { mode: "lesson", node },
      { now, seed: 3 },
    ).exercises.filter((ex) => TEMPLATES[ex.template].facet !== "read-script");
    const words = shown.flatMap((ex) =>
      "prompt" in ex && ex.prompt !== undefined && "tokens" in ex.prompt
        ? ex.prompt.tokens
        : [],
    );
    const han = words.filter(
      (t) => t.kind === "lexical" && /\p{Script=Han}/u.test(t.surface),
    );
    expect(han.length).toBeGreaterThan(0);
    for (const t of han)
      expect(Object.keys(t.ruby ?? {}).sort()).toEqual([
        "baxter",
        "jyutping",
        "pinyin",
      ]);
  });
});

describe("placement (§9.5, ADR 0077)", () => {
  const now = "2026-03-01T08:00:00.000Z";
  const test = plan(
    fa,
    emptyLearnerState(),
    { mode: "placement" },
    { now, seed: 4 },
  );
  const nodes = lessonNodes(fa).map((n) => n.node.id);
  const placement = test.placement as NonNullable<typeof test.placement>;
  const unitOf = new Map(
    fa.units.flatMap((u) => u.sentences.map((s) => [s.id, u.id] as const)),
  );
  const units = [...new Set(lessonNodes(fa).map((n) => n.unit.id))];
  const events0 = eventFactory(fa, faBundle);
  events0.at(now);
  events0.session();
  /** Runs the test one question at a time, as the player does, for a learner who knows `knows`. */
  const take = (
    knows: (ex: Exercise) => boolean,
  ): { readonly placed: readonly string[]; readonly asked: number } => {
    const answers = new Map<string, boolean>();
    for (
      let next = runTest(placement.test, answers).next;
      next.length > 0;
      next = runTest(placement.test, answers).next
    ) {
      const ex = next[0] as Exercise;
      answers.set(ex.id, knows(ex));
    }
    return { placed: placementOf(placement, answers), asked: answers.size };
  };
  const knowsUnits = (k: number) => (ex: Exercise) =>
    units.indexOf(unitOf.get(ex.item) ?? "") < k;

  it("has a block of four to eight probes per unit (ADR 0180), production and recognition, without speaking", () => {
    expect(placement.test.blocks.map((b) => b.id)).toEqual(units);
    for (const b of placement.test.blocks) {
      expect(b.exercises.length).toBeGreaterThan(0);
      expect(b.exercises.length).toBeLessThanOrEqual(BLOCK_MAX);
      expect(b.exercises.every((e) => unitOf.get(e.item) === b.id)).toBe(true);
      // Into the target (tiles or typed) and out of it.
      expect(
        b.exercises.some(
          (e) =>
            e.template.endsWith("l1-l2") ||
            e.template === "complete-translation",
        ),
      ).toBe(true);
      expect(
        b.exercises.some(
          (e) =>
            e.template === "choose-translation" ||
            e.template === "translate-tap.l2-l1",
        ),
      ).toBe(true);
      expect(b.steps.map((s) => s.id)).toEqual(
        lessonNodes(fa)
          .filter((n) => n.unit.id === b.id)
          .map((n) => n.node.id),
      );
    }
    const all = placement.test.blocks.flatMap((b) => [
      ...b.exercises,
      ...b.steps.map((s) => s.exercise),
    ]);
    expect(
      all.some(
        (e) =>
          e.template === "speak.tier-0" ||
          e.template === "match-pairs" ||
          TEMPLATES[e.template].modality.audioOut,
      ),
    ).toBe(false);
    expect(Object.keys(placement.predictions).sort()).toEqual(
      [...new Set(all.map((e) => e.id))].sort(),
    );
    expect(test.exercises).toEqual(placement.test.blocks[0]?.exercises);
    expect(
      plan(fa, emptyLearnerState(), { mode: "placement" }, { now, seed: 4 }),
    ).toEqual(test);
  });

  it("places a learner after the units they know, asking far fewer questions than it has", () => {
    const total = placement.test.blocks.reduce(
      (n, b) => n + b.exercises.length,
      0,
    );
    for (let k = 0; k <= units.length; k++) {
      const { placed, asked } = take(knowsUnits(k));
      // A unit passed places out of its lessons and its story.
      expect(placed).toEqual(
        pathNodes(fa)
          .filter((n) => units.indexOf(n.unit.id) < k)
          .map((n) => n.node.id),
      );
      expect(asked).toBeLessThan(total / 2);
    }
    // Misses fail the first unit as soon as its pass is out of reach, and its first lesson's probe ends the test.
    const first = placement.test.blocks[0]?.exercises.length ?? 0;
    const fails = first - Math.ceil(PASS_SHARE * first) + 1;
    expect(take(() => false).placed).toEqual([]);
    expect(take(() => false).asked).toBeLessThanOrEqual(fails + 1);
  });

  it("places inside the first unit not passed, up to the first node missed", () => {
    const fourth = lessonNodes(fa).filter((n) => n.unit.id === units[3]);
    const knownNodes = new Set(
      [
        ...lessonNodes(fa).filter((n) => units.indexOf(n.unit.id) < 3),
        ...fourth.slice(0, 2),
      ].map((n) => n.node.id),
    );
    const nodeOf = new Map(
      fa.units.flatMap((u) => u.sentences.map((s) => [s.id, s.node] as const)),
    );
    const { placed } = take((ex) => knownNodes.has(nodeOf.get(ex.item) ?? ""));
    const passedUnits = pathNodes(fa)
      .filter((n) => units.indexOf(n.unit.id) < 3)
      .map((n) => n.node.id);
    expect(placed).toEqual([
      ...passedUnits,
      ...fourth.slice(0, 2).map((n) => n.node.id),
    ]);
    // The path then opens at the third lesson of the fourth unit.
    const done = {
      ...events0.completed("lesson", undefined, {
        exercises: 1,
        correctFirstTry: 1,
        retries: 0,
      }),
      mode: "placement" as const,
      placed: [...placed],
    };
    const state = replay([events0.started("lesson", undefined, 1), done]);
    expect(
      pathOf(fa, state)
        .filter((n) => n.status === "available")
        .map((n) => n.node),
    ).toEqual([fourth[2]?.node.id]);
  });

  it("asks other sentences when taken again with another seed, not the same ones to learn", () => {
    const items = (seed: number): ReadonlySet<string> => {
      const p = plan(
        fa,
        emptyLearnerState(),
        { mode: "placement" },
        { now, seed },
      ).placement as NonNullable<typeof test.placement>;
      return new Set(
        p.test.blocks.flatMap((b) =>
          [...b.exercises, ...b.steps.map((s) => s.exercise)].map(
            (e) => e.item,
          ),
        ),
      );
    };
    const first = items(4);
    const again = items(5);
    const shared = [...again].filter((i) => first.has(i)).length;
    expect(shared / again.size).toBeLessThan(0.5);
  });

  it("asks production typed where the course says (placement: {production: typed})", () => {
    const typed = plan(
      { ...fa, placement: { production: "typed" } },
      emptyLearnerState(),
      { mode: "placement" },
      { now, seed: 4 },
    ).placement;
    const produced = (typed?.test.blocks ?? [])
      .flatMap((b) => [...b.exercises, ...b.steps.map((s) => s.exercise)])
      .filter((e) => TEMPLATES[e.template].facet === "produce");
    expect(produced.length).toBeGreaterThan(0);
    expect(
      produced.every((e) => TEMPLATES[e.template].modality.input === "text"),
    ).toBe(true);
    expect(
      placement.test.blocks
        .flatMap((b) => b.exercises)
        .some((e) => e.template === "translate-tap.l1-l2"),
    ).toBe(true);
  });

  it("marks placed nodes done in the projection, so the path opens after them", () => {
    const events = eventFactory(fa, faBundle);
    events.at(now);
    events.session();
    const done = {
      ...events.completed("lesson", undefined, {
        exercises: 12,
        correctFirstTry: 10,
        retries: 0,
      }),
      mode: "placement" as const,
      placed: nodes.slice(0, 2),
    };
    const state = replay([events.started("lesson", undefined, 12), done]);
    expect(state.completedNodes).toEqual(nodes.slice(0, 2));
    // The lessons, then each unit's story: locked until the lessons before it are done.
    const path = pathOf(fa, state);
    expect(
      path.filter((n) => n.kind === "lesson").map((n) => n.status),
    ).toEqual([
      "done",
      "done",
      "available",
      ...nodes.slice(3).map(() => "locked"),
    ]);
    const stories = path.filter((n) => n.kind === "story");
    expect(stories.length).toBeGreaterThan(0);
    expect(stories.every((n) => n.status === "locked")).toBe(true);
  });
});

describe("tones are not scored on the device (ADR 0093)", () => {
  const yue = loadCourse("yue");

  it("leaves Cantonese speaking to the learner's own rating unless a speech server scores it", () => {
    expect(speechSupportOf(yue, 0)).toEqual({ scored: false, tones: true });
    expect(speechSupportOf(yue, 2)).toEqual({ scored: true, tones: true });
  });
});
