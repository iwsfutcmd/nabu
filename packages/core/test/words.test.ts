import type { LearnerEvent, PartCredit } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { DESIRED_RETENTION, dueFacets, emptyLearnerState, learnedWords, orderWords, parseCardKey, plan, readingsShown, replay, retrievability, skillsAsked, wordCounts, wordMatcher, type LearnerState } from "../src/learner/index.ts";
import { kindOf, lessonNodes, lexemesById, lexemesInOrder, onTrack, skillOf, type CourseView, type Exercise, type Facet, type TemplateId } from "../src/lesson/index.ts";
import { eventFactory, loadCourse, manifestOf } from "./learner-fixtures.ts";

const NOW = "2026-03-01T08:00:00.000Z";

describe("the words a learner has learned", () => {
  const fa = loadCourse("fa");
  const first = lessonNodes(fa)[0]?.node.id;
  if (first === undefined) throw new Error("fa has lessons");

  /** A learner who did the first lesson right, every answer. */
  const afterFirstLesson = () => {
    const events = eventFactory(fa, manifestOf("fa").id);
    events.at(NOW);
    const p = plan(fa, emptyLearnerState(), { mode: "lesson", node: first }, { now: NOW, seed: 3 });
    const log = [events.started("lesson", first, p.exercises.length), ...p.exercises.map((ex) => events.answer(ex, true, 1)), events.completed("lesson", first, { exercises: p.exercises.length, correctFirstTry: p.exercises.length, retries: 0 })];
    return { state: replay(log), practised: new Set(p.exercises.flatMap((ex) => ex.parts.map(String))) };
  };

  it("is empty before any practice", () => {
    expect(learnedWords(fa, emptyLearnerState(), NOW)).toEqual([]);
  });

  it("lists the words practised, in course order, each with its form and gloss", () => {
    const { state, practised } = afterFirstLesson();
    const words = learnedWords(fa, state, NOW);
    expect(words.length).toBeGreaterThan(2);
    const lexemes = lexemesById(fa);
    const order = lexemesInOrder(fa).map((l) => String(l.id));
    expect(words.map((w) => w.lexeme)).toEqual([...words.map((w) => w.lexeme)].sort((a, b) => order.indexOf(a) - order.indexOf(b)));
    for (const w of words) {
      const lexeme = lexemes.get(w.lexeme);
      expect(practised.has(w.lexeme), w.lexeme).toBe(true);
      // A lexeme with a spelling in the orthography: a feature value or an affix is no word.
      expect(kindOf(w.lexeme), w.lexeme).toBe("lexeme");
      expect(w.form).toEqual(lexeme?.forms?.[fa.orthography]?.[0]);
      expect(w.gloss).toEqual(lexeme?.gloss?.[fa.supportKey]);
      expect(w.reviews).toBeGreaterThan(0);
      // Just practised: remembered, and not due yet.
      expect(w.strength).toBeGreaterThan(0.9);
      expect(w.due).toBe(false);
    }
  });

  it("fades with time, and comes due", () => {
    const { state } = afterFirstLesson();
    const later = "2026-06-01T08:00:00.000Z";
    const now = learnedWords(fa, state, NOW);
    const then = learnedWords(fa, state, later);
    expect(then.map((w) => w.lexeme)).toEqual(now.map((w) => w.lexeme));
    then.forEach((w, i) => expect(w.strength).toBeLessThan(now[i]?.strength ?? 0));
    expect(then.every((w) => w.due)).toBe(true);
  });

  it("is due when a skill's recall drops below the target, as the planner counts due cards (W8)", () => {
    const { state } = afterFirstLesson();
    for (const at of [NOW, "2026-03-04T08:00:00.000Z", "2026-03-20T08:00:00.000Z"]) {
      const due = new Set(dueFacets(fa, state, at).map((f) => parseCardKey(f.key).part));
      for (const w of learnedWords(fa, state, at)) expect(w.due, `${w.lexeme} at ${at}`).toBe(due.has(w.lexeme));
    }
    // A higher target makes more words due, never fewer.
    const at = "2026-03-04T08:00:00.000Z";
    expect(wordCounts(learnedWords(fa, state, at, 0.97)).due).toBeGreaterThanOrEqual(wordCounts(learnedWords(fa, state, at)).due);
  });

  it("counts one orthography's script practice only in that orthography", () => {
    const uz = loadCourse("uz", "uz-Latn/standard");
    const cyrl = loadCourse("uz", "uz-Cyrl/standard");
    const kc = lexemesInOrder(uz).find((l) => l.forms?.["uz-Latn/standard"] !== undefined && l.forms["uz-Cyrl/standard"] !== undefined);
    if (kc === undefined) throw new Error("uz has a word in both scripts");
    const card = { due: "2026-03-05T08:00:00.000Z", stability: 4, difficulty: 5, elapsed_days: 0, scheduled_days: 4, learning_steps: 0, reps: 1, lapses: 0, state: 2, last_review: NOW };
    const state = { ...emptyLearnerState(), cards: { [`${kc.id}|write-script|uz-Latn/standard`]: card } };
    expect(learnedWords(uz, state, NOW).map((w) => w.lexeme)).toEqual([kc.id]);
    expect(learnedWords(cyrl, state, NOW)).toEqual([]);
    // The language's own facets are shared by every orthography.
    const shared = { ...emptyLearnerState(), cards: { [`${kc.id}|recognize`]: card } };
    expect(learnedWords(cyrl, shared, NOW).map((w) => w.form)).toEqual([kc.forms?.["uz-Cyrl/standard"]?.[0]]);
  });
  it("lists no feature value or affix, though it is practised (ADR 0146, 0159)", () => {
    const es = loadCourse("es");
    // es merges lexemes: a sentence's parts include the affixes merged into its words (3sg), and an old log's cards
    // may still name a feature value.
    const parts = es.units.flatMap((u) => u.sentences.flatMap((s) => s.parts));
    expect(parts).toContain("lexeme:3sg");
    const feature = "feature:Tense=Pres";
    const word = lexemesInOrder(es).find((l) => l.forms?.[es.orthography] !== undefined);
    if (word === undefined) throw new Error("es teaches words");
    const card = { due: "2026-03-05T08:00:00.000Z", stability: 4, difficulty: 5, elapsed_days: 0, scheduled_days: 4, learning_steps: 0, reps: 1, lapses: 0, state: 2, last_review: NOW };
    const state = { ...emptyLearnerState(), cards: { [`${feature}|read-off`]: card, [`${feature}|choose`]: card, ["lexeme:3sg|recognize"]: card, [`${word.id}|recognize`]: card } };
    expect(learnedWords(es, state, NOW).map((w) => w.lexeme)).toEqual([word.id]);
  });
});

describe("browsing the word list", () => {
  const fa = loadCourse("fa");
  const card = { due: "2026-03-05T08:00:00.000Z", stability: 4, difficulty: 5, elapsed_days: 0, scheduled_days: 4, learning_steps: 0, reps: 1, lapses: 0, state: 2, last_review: NOW };
  const lexemes = lexemesInOrder(fa).filter((l) => l.forms?.[fa.orthography] !== undefined && l.gloss?.["en"] !== undefined);
  const state = { ...emptyLearnerState(), cards: Object.fromEntries(lexemes.map((k) => [`${k.id}|recognize`, card])) };
  const words = learnedWords(fa, state, NOW);

  it("finds a word by its letters, whatever its vowel marks, and by its meaning in any case", () => {
    const marked = words.find((w) => /[\u064B-\u0652]/u.test(w.form.tokens.map((t) => t.surface).join("")));
    if (marked === undefined) throw new Error("fa has a word with vowel marks");
    const bare = marked.form.tokens.map((t) => t.surface).join("").replace(/[\u064B-\u0652]/gu, "");
    expect(words.filter(wordMatcher(fa, bare)).map((w) => w.lexeme)).toContain(marked.lexeme);
    const gloss = marked.gloss?.tokens.map((t) => t.surface).join("") ?? "";
    expect(words.filter(wordMatcher(fa, gloss.toLocaleUpperCase("en"))).map((w) => w.lexeme)).toContain(marked.lexeme);
    expect(words.filter(wordMatcher(fa, "  "))).toHaveLength(words.length);
    expect(words.filter(wordMatcher(fa, "zzzqqq"))).toEqual([]);
  });

  it("orders by the course, by the language's collation, or weakest first", () => {
    expect(orderWords(words, "course")).toBe(words);
    const collator = new Intl.Collator("fa", { sensitivity: "base" });
    const surface = (w: (typeof words)[number]): string => w.form.tokens.map((t) => t.surface).join("");
    const alphabetical = orderWords(words, "alphabetical").map(surface);
    expect(alphabetical).toEqual([...alphabetical].sort((a, b) => collator.compare(a, b)));
    // Practised three weeks ago with a four-day stability: its recall has fallen below the target.
    const faded = { ...card, last_review: "2026-02-08T08:00:00.000Z", due: "2026-02-12T08:00:00.000Z" };
    const later = learnedWords(fa, { ...state, cards: { ...state.cards, [`${lexemes[1]?.id ?? ""}|recognize`]: faded } }, NOW);
    expect(orderWords(later, "weakest")[0]?.lexeme).toBe(lexemes[1]?.id);
  });
});

describe("known words (ADR 0100)", () => {
  const fa = loadCourse("fa");
  const words = lexemesInOrder(fa).filter((l) => l.forms?.[fa.orthography] !== undefined);
  const [a, b, c] = words.map((k) => String(k.id));
  if (a === undefined || b === undefined || c === undefined) throw new Error("fa has words");
  /** A stand-in exercise: what the fold reads of one (template, item, parts). */
  const card = (template: TemplateId, parts: readonly string[]): Exercise => ({ id: `${template}:${parts.join("+")}`, template, item: parts.join("+"), parts, orthography: fa.orthography }) as unknown as Exercise;
  const day = (n: number): string => `2026-03-${String(n).padStart(2, "0")}T08:00:00.000Z`;
  const log = () => {
    const events = eventFactory(fa, manifestOf("fa").id);
    const out: LearnerEvent[] = [];
    const on = (n: number) => {
      events.at(day(n));
      events.session();
    };
    /**
     * A first try (or `attempt`), with each part's credit (true: right; false: wrong; undefined: given);
     * `hinted`: a word's meaning was looked up on the card before answering (D16).
     */
    const answer = (ex: Exercise, credits: readonly (boolean | undefined)[], attempt = 1, hinted = false): void => {
      const e = events.answer(ex, credits.every((x) => x !== false), attempt) as LearnerEvent & { input: object; outcome: { parts: PartCredit[] } };
      const parts = ex.parts.map((part, i): PartCredit => ({ part, skill: skillOf(ex.template, part), status: credits[i] === undefined ? "given" : credits[i] ? "right" : "wrong" }));
      out.push({ ...e, input: { ...e.input, ...(hinted ? { hinted: true } : {}) }, outcome: { ...e.outcome, parts } } as LearnerEvent);
    };
    const skip = (ex: Exercise): void => {
      const { input: _i, outcome: _o, prediction: _p, ...e } = events.answer(ex, false, 1) as LearnerEvent & { input: unknown; outcome: unknown; prediction?: unknown };
      out.push({ ...e, type: "exercise_skipped", reason: "skip" } as unknown as LearnerEvent);
    };
    return { on, answer, skip, state: (): LearnerState => replay(out) };
  };
  const word = (part: string) => card("choose-translation", [part]);
  const sentence = (...parts: string[]) => card("translate-type.l1-l2", parts);

  it("shows a skill only on a later day than the word was met", () => {
    const l = log();
    l.on(1);
    l.answer(word(a), [true]);
    expect(l.state().met[a]).toBe("2026-03-01");
    expect(l.state().shown).toEqual({});
    l.on(2);
    l.answer(word(a), [true]);
    expect(l.state().shown).toEqual({ [`${a}|recognize`]: "2026-03-02" });
  });

  it("takes a skill away on a miss, and shows it again only after another night", () => {
    const l = log();
    l.on(1);
    l.answer(word(a), [true]);
    l.on(2);
    l.answer(word(a), [true]);
    l.answer(word(a), [false]);
    expect(l.state().shown[`${a}|recognize`]).toBeUndefined();
    expect(l.state().missed[`${a}|recognize`]).toBe("2026-03-02");
    l.on(2);
    l.answer(word(a), [true]);
    expect(l.state().shown[`${a}|recognize`]).toBeUndefined();
    l.on(3);
    l.answer(word(a), [true]);
    expect(l.state().shown[`${a}|recognize`]).toBe("2026-03-03");
  });

  it("witnesses a word's reading too (ADR 0131): a reading card right on a later day, until a miss", () => {
    const l = log();
    const read = card("char-read", [a, b]);
    const key = `${a}|read-script|${fa.orthography}`;
    l.on(1);
    l.answer(word(a), [true]);
    // The day the word was met: no reading shown yet, as no skill is.
    l.answer(read, [true, undefined]);
    expect(l.state().shown[key]).toBeUndefined();
    l.on(2);
    l.answer(read, [true, undefined]);
    expect(l.state().shown[key]).toBe("2026-03-02");
    expect(readingsShown(fa, l.state())).toEqual(new Set([a]));
    // Only the word the card asked about: the sentence around it was given.
    expect(l.state().shown[`${b}|read-script|${fa.orthography}`]).toBeUndefined();
    l.answer(read, [false, undefined]);
    expect(readingsShown(fa, l.state())).toEqual(new Set());
    expect(l.state().missed[key]).toBe("2026-03-02");
  });

  it("pins a miss on a word only where the grading does", () => {
    const l = log();
    l.on(1);
    l.answer(sentence(a, b, c), [true, true, true]);
    l.on(2);
    l.answer(sentence(a, b, c), [true, true, true]);
    const shown = { [`${a}|produce`]: "2026-03-02", [`${b}|produce`]: "2026-03-02", [`${c}|produce`]: "2026-03-02" };
    expect(l.state().shown).toEqual(shown);
    // Missed as a whole: nothing says which word failed.
    l.answer(sentence(a, b, c), [false, false, false]);
    expect(l.state().shown).toEqual(shown);
    // One word typed wrong among words typed right: that word is missed.
    l.answer(sentence(a, b, c), [true, false, true]);
    expect(Object.keys(l.state().shown).sort()).toEqual([`${a}|produce`, `${c}|produce`].sort());
    // A word a pronunciation card does not ask about is given: neither shown nor missed.
    l.answer(card("translate-type.l1-l2", [a, c]), [undefined, false]);
    expect(Object.keys(l.state().shown)).toEqual([`${a}|produce`]);
  });

  it("shows no skill by a hinted first try, and misses none, though it counts as practice (D16)", () => {
    const l = log();
    l.on(1);
    l.answer(word(a), [true]);
    l.answer(word(b), [true]);
    l.on(2);
    // A meaning looked up before answering: right, but nothing shown; wrong, but nothing missed.
    l.answer(word(a), [true], 1, true);
    l.answer(word(b), [false], 1, true);
    expect(l.state().shown).toEqual({});
    expect(l.state().missed).toEqual({});
    // Recent practice still has both, as answered (the learning pace reads it).
    expect(l.state().recent.slice(-2)).toEqual([true, false]);
    // The same answer without a hint shows the skill.
    l.answer(word(a), [true]);
    expect(l.state().shown).toEqual({ [`${a}|recognize`]: "2026-03-02" });
  });

  it("rates a hinted right answer Hard, and the performance model learns it as right (D16)", () => {
    const run = (hinted: boolean): LearnerState => {
      const l = log();
      l.on(1);
      l.answer(word(a), [true]);
      l.on(2);
      l.answer(word(a), [true], 1, hinted);
      return l.state();
    };
    const plain = run(false);
    const hinted = run(true);
    const key = `${a}|recognize`;
    // Hard grows the card's stability less than Good.
    expect(hinted.cards[key]?.stability).toBeLessThan(plain.cards[key]?.stability ?? 0);
    expect(hinted.performance).toEqual(plain.performance);
    expect(hinted.xp).toEqual(plain.xp);
  });

  it("rates a speaking card as rated, looked up or not (D16c)", () => {
    const run = (hinted: boolean): LearnerState => {
      const l = log();
      l.on(1);
      l.answer(card("speak.tier-0", [a]), [true]);
      l.on(2);
      l.answer(card("speak.tier-0", [a]), [true], 1, hinted);
      return l.state();
    };
    expect(run(true).cards).toEqual(run(false).cards);
  });

  it("counts first tries only, and a revealed answer on a word card as a miss", () => {
    const l = log();
    l.on(1);
    l.answer(word(a), [true]);
    l.answer(word(b), [true]);
    l.on(2);
    l.answer(word(a), [true], 2);
    expect(l.state().shown).toEqual({});
    l.answer(word(b), [true]);
    l.skip(word(b));
    expect(l.state().shown).toEqual({});
    expect(l.state().missed[`${b}|recognize`]).toBe("2026-03-02");
  });

  it("asks every word to be recognized and produced, and heard where the voice may be relied on", () => {
    const asked = skillsAsked(fa);
    const heard = words.find((k) => fa.audio[k.id] !== undefined);
    if (heard === undefined) throw new Error("fa has word clips");
    expect(asked(heard.id)).toEqual(["recognize", "produce", "listen"]);
    // A word no sentence uses cannot be produced, nor heard without a clip of its own.
    const sentences = fa.units.flatMap((u) => u.sentences);
    const unwritten = words.find((k) => !sentences.some((s) => s.parts.includes(k.id)));
    if (unwritten !== undefined) expect(asked(unwritten.id)).not.toContain("produce");
    // Only lexemes and feature values are known: a rule, a letter or an id the course lacks asks nothing.
    expect(asked("lexeme:no-such-word")).toEqual([]);
    const es = loadCourse("es");
    const esAsked = skillsAsked(es);
    const esParts = es.units.flatMap((u) => u.sentences.flatMap((s) => s.parts));
    // es merges lexemes (ADR 0159): no sentence teaches a feature value, which asks nothing; a zero merged into a word
    // (pres) asks nothing of its own, and an affix that writes letters (3sg) is recognized and produced as a word is.
    expect(esParts.filter((p) => kindOf(p) === "feature" && !p.includes("|"))).toEqual([]);
    expect(esAsked("feature:Tense=Pres")).toEqual([]);
    expect(esAsked("lexeme:pres")).toEqual([]);
    expect(esAsked("lexeme:3sg")).toEqual(expect.arrayContaining(["recognize", "produce"]));
    // Something of a lexeme (la mano's gender) and a rule ask nothing.
    const ofLexeme = esParts.find((p) => p.includes("|"));
    if (ofLexeme !== undefined) expect(esAsked(ofLexeme)).toEqual([]);
    const rule = esParts.find((p) => kindOf(p) === "rule");
    if (rule !== undefined) expect(esAsked(rule)).toEqual([]);
    // An iffy voice (ADR 0091) plans no listening; Classical Chinese practises recognize and produce.
    for (const id of ["hbo", "tok", "lzh"]) {
      const course = loadCourse(id);
      const ask = skillsAsked(course);
      const lexemes = lexemesInOrder(course);
      expect(lexemes.some((k) => ask(k.id).includes("produce")), id).toBe(true);
      expect(lexemes.some((k) => ask(k.id).includes("listen")), id).toBe(false);
    }
  });

  it("asks a word to be heard only where the learner's own track can play it (#205)", () => {
    // A track's view (ADR 0162) has its own units: a clip on another track's sentence makes no
    // listening card here, so it asks no listening of the words it says. A word's own clip any track plays.
    const bar = loadCourse("bar");
    const heardOn = (view: CourseView): Set<string> => {
      const heard = new Set(Object.keys(view.audio));
      for (const s of view.units.flatMap((u) => u.sentences)) if (view.audio[s.id] !== undefined) for (const part of s.parts) heard.add(part);
      return heard;
    };
    for (const track of ["main", ...(bar.tracks ?? []).map((t) => t.id)]) {
      const view = onTrack(bar, track);
      const ask = skillsAsked(view);
      const heard = heardOn(view);
      // A zero is asked nothing of its own (ADR 0159).
      for (const lexeme of lexemesInOrder(view)) if (lexeme.zero !== true) expect(ask(lexeme.id).includes("listen"), `${track} ${lexeme.id}`).toBe(heard.has(lexeme.id));
    }
    // Clips on main's sentences alone: closed-first, which has none, asks no word to be heard; main still does.
    const mainIds = new Set(onTrack(bar, "main").units.flatMap((u) => u.sentences.map((s) => s.id)));
    const mainClipsOnly: CourseView = { ...bar, audio: Object.fromEntries(Object.entries(bar.audio).filter(([id]) => mainIds.has(id))) };
    const listened = (track: string): number => {
      const view = onTrack(mainClipsOnly, track);
      return lexemesInOrder(view).filter((l) => skillsAsked(view)(l.id).includes("listen")).length;
    };
    expect(listened("main")).toBeGreaterThan(0);
    expect(listened("closed-first")).toBe(0);
  });

  it("knows a word once it has shown every skill asked of it", () => {
    const heard = words.find((k) => fa.audio[k.id] !== undefined && skillsAsked(fa)(k.id).length === 3);
    if (heard === undefined) throw new Error("fa has a word asked all three skills");
    const reviewed = { due: "2026-03-05T08:00:00.000Z", stability: 4, difficulty: 5, elapsed_days: 0, scheduled_days: 4, learning_steps: 0, reps: 1, lapses: 0, state: 2, last_review: NOW };
    const base = { ...emptyLearnerState(), cards: { [`${heard.id}|recognize`]: reviewed } };
    const shown = (...skills: string[]) => Object.fromEntries(skills.map((s) => [`${heard.id}|${s}`, "2026-03-02"]));
    const learning = learnedWords(fa, { ...base, shown: shown("recognize", "produce") }, NOW);
    expect(learning.map((w) => [w.known, w.skills])).toEqual([
      [false, [{ skill: "recognize", shown: true }, { skill: "produce", shown: true }, { skill: "listen", shown: false }]],
    ]);
    expect(wordCounts(learning)).toEqual({ known: 0, learning: 1, due: 0 });
    const known = learnedWords(fa, { ...base, shown: shown("recognize", "produce", "listen") }, NOW);
    expect(known.map((w) => w.known)).toEqual([true]);
    expect(wordCounts(known)).toEqual({ known: 1, learning: 0, due: 0 });
  });
});

describe("listening turned off for good (D41)", () => {
  const fa = loadCourse("fa");
  const LISTEN: ReadonlySet<Facet> = new Set<Facet>(["listen"]);
  const heard = lexemesInOrder(fa).find((l) => l.forms?.[fa.orthography] !== undefined && skillsAsked(fa)(l.id).length === 3);
  if (heard === undefined) throw new Error("fa has a word asked all three skills");
  const kc = String(heard.id);
  /** A card last reviewed `daysAgo` with this stability: recall falls as the days pass. */
  const cardAt = (daysAgo: number, stability: number): LearnerState["cards"][string] => {
    const last = new Date(Date.parse(NOW) - daysAgo * 86_400_000).toISOString();
    return { due: new Date(Date.parse(last) + stability * 86_400_000).toISOString(), stability, difficulty: 5, elapsed_days: 0, scheduled_days: stability, learning_steps: 0, reps: 2, lapses: 0, state: 2, last_review: last };
  };
  // Read and written yesterday; heard a month ago, its listening forgotten.
  const state: LearnerState = {
    ...emptyLearnerState(),
    cards: { [`${kc}|recognize`]: cardAt(1, 60), [`${kc}|produce`]: cardAt(1, 60), [`${kc}|listen`]: cardAt(30, 2) },
    met: { [kc]: "2026-01-30" },
    shown: { [`${kc}|recognize`]: "2026-02-28", [`${kc}|produce`]: "2026-02-28" },
  };

  it("asks no word to be heard; the course's own answer stays as it was", () => {
    expect(skillsAsked(fa, LISTEN)(kc)).toEqual(["recognize", "produce"]);
    expect(skillsAsked(fa)(kc)).toEqual(["recognize", "produce", "listen"]);
    // Memoised per course and per skills turned off, whichever set says so.
    expect(skillsAsked(fa, new Set<Facet>(["listen"]))).toBe(skillsAsked(fa, LISTEN));
    expect(skillsAsked(fa, new Set<Facet>())).toBe(skillsAsked(fa));
    // Speaking is no skill a word is known by: turning it off asks the same.
    expect(skillsAsked(fa, new Set<Facet>(["speak"]))).toBe(skillsAsked(fa));
  });

  it("knows a word once it is recognized and produced", () => {
    const [on] = learnedWords(fa, state, NOW);
    expect([on?.known, on?.skills.map((s) => s.skill)]).toEqual([false, ["recognize", "produce", "listen"]]);
    const off = learnedWords(fa, state, NOW, DESIRED_RETENTION, LISTEN);
    expect(off.map((w) => [w.known, w.skills])).toEqual([
      [true, [{ skill: "recognize", shown: true }, { skill: "produce", shown: true }]],
    ]);
    expect(wordCounts(off)).toEqual({ known: 1, learning: 0, due: 0 });
  });

  it("never counts a listening card as due, nor in a word's strength", () => {
    const [on] = learnedWords(fa, state, NOW);
    const [off] = learnedWords(fa, state, NOW, DESIRED_RETENTION, LISTEN);
    expect([on?.due, off?.due]).toEqual([true, false]);
    expect(off?.strength).toBeCloseTo(retrievability(state, kc, "recognize", fa.orthography, NOW));
    expect(off?.strength).toBeGreaterThan(on?.strength ?? 1);
    // The reviews it had are history: they stay.
    expect(off?.reviews).toBe(on?.reviews);
    // The planner's due cards say the same (W8).
    expect(dueFacets(fa, state, NOW).map((f) => f.key)).toEqual([`${kc}|listen`]);
    expect(dueFacets(fa, state, NOW, DESIRED_RETENTION, LISTEN)).toEqual([]);
    // A word practised by listening alone stays listed, with the strength it has, and is not due.
    const onlyHeard: LearnerState = { ...emptyLearnerState(), cards: { [`${kc}|listen`]: cardAt(30, 2) } };
    const [listed] = learnedWords(fa, onlyHeard, NOW, DESIRED_RETENTION, LISTEN);
    expect([listed?.lexeme, listed?.due]).toEqual([kc, false]);
    expect(listed?.strength).toBeCloseTo(retrievability(onlyHeard, kc, "listen", fa.orthography, NOW));
  });

  it("changes nothing when nothing is turned off", () => {
    for (const at of [NOW, "2026-04-01T08:00:00.000Z"]) {
      expect(learnedWords(fa, state, at, DESIRED_RETENTION, new Set())).toEqual(learnedWords(fa, state, at));
      expect(dueFacets(fa, state, at, DESIRED_RETENTION, new Set())).toEqual(dueFacets(fa, state, at));
    }
  });
});

describe("finding a word by its reading", () => {
  const yue = loadCourse("yue");
  const lexemes = lexemesInOrder(yue).filter((l) => l.forms?.[yue.orthography] !== undefined);
  const card = { due: "2026-03-05T08:00:00.000Z", stability: 4, difficulty: 5, elapsed_days: 0, scheduled_days: 4, learning_steps: 0, reps: 1, lapses: 0, state: 2, last_review: NOW };
  const words = learnedWords(yue, { ...emptyLearnerState(), cards: Object.fromEntries(lexemes.map((k) => [`${k.id}|recognize`, card])) }, NOW);
  const found = (q: string): readonly string[] => words.filter(wordMatcher(yue, q)).map((w) => w.lexeme);

  it("finds it with or without tones and spaces, in any case", () => {
    expect(words.map((w) => w.lexeme)).toContain("lexeme:早晨");
    for (const q of ["zou2 san4", "zou2san4", "zousan", "ZOU SAN", "zou2"]) expect(found(q), q).toContain("lexeme:早晨");
    expect(found("zou3 san4")).not.toContain("lexeme:早晨");
  });
});
