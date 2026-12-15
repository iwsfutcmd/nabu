/**
 * Phase 6: stories as the reader plays them, tap-for-gloss on story lines, and stories on the
 * path and in the learner model.
 */
import type { LearnerEvent, SchemeId, TaggedText, Token } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { learnerEventOf, pathOf, replay, type EventMeta, type SessionMeta } from "../src/learner/index.ts";
import { allLexemes, allSentences, answerTextOf, lexemesById, createGrader, gradeExercise, seededRng, type CourseView, type Effect, type Exercise, type LessonEvent, type Response } from "../src/lesson/index.ts";
import { allStories, courseGlossary, glossAt, glossLine, startStory, stepStory, storyAt, storyScript, type StoryScript, type StoryState } from "../src/story/index.ts";
import { baseIdOf, formSignature, lexemeIdsOf, lexemesOf } from "../src/lesson/lexemes.ts";
import { surfaceOf } from "../src/text/index.ts";
import { loadCourse } from "./learner-fixtures.ts";

const VARIANTS: readonly (readonly [string, string | undefined])[] = [
  ["fa", undefined],
  ["yue", undefined],
  ["uz", "uz-Latn/standard"],
  ["uz", "uz-Cyrl/standard"],
  ["apc", "apc-Arab/standard"],
  ["apc", "apc-Latn/arabizi"],
];

const HARAKAT_ALL = /[\u064B-\u0652\u0670]/gu;
const HARAKAT = /[ً-ْٰ]/u;

const scriptOf = (course: CourseView, seed = 3): StoryScript => {
  const [story] = allStories(course);
  if (story === undefined) throw new Error(`${course.id} has no story`);
  return storyScript(course, story, seededRng(seed));
};

const right = (ex: Exercise): Response => {
  switch (ex.template) {
    case "story-choose":
    case "story-complete":
      return { tag: "choice", index: ex.answer };
    case "story-arrange":
      return { tag: "tiles", order: ex.solution };
    default:
      throw new Error(`not a story question: ${ex.template}`);
  }
};

const wrong = (ex: Exercise): Response => {
  switch (ex.template) {
    case "story-choose":
    case "story-complete":
      return { tag: "choice", index: (ex.answer + 1) % ex.options.length };
    case "story-arrange":
      return { tag: "tiles", order: [...ex.solution].reverse() };
    default:
      throw new Error(`not a story question: ${ex.template}`);
  }
};

/** Plays a story to the end, grading through the real grader; `miss` answers wrong once first. */
const play = (course: CourseView, script: StoryScript, miss: ReadonlySet<string> = new Set()): { state: StoryState; events: LessonEvent[] } => {
  const grader = createGrader(course);
  const events: LessonEvent[] = [];
  const missed = new Set<string>();
  let state: StoryState;
  const run = (fx: readonly Effect[]): void => {
    for (const e of fx) {
      if (e.tag === "emit") events.push(e.event);
      if (e.tag === "grade") dispatch({ tag: "player", event: { tag: "graded", outcome: gradeExercise(e.ex, e.response, grader) } });
    }
  };
  const dispatch = (event: Parameters<typeof stepStory>[1]): void => {
    const [next, effects] = stepStory(state, event);
    state = next;
    run(effects);
  };
  const [first, effects] = startStory(script);
  state = first;
  run(effects);
  for (let guard = 0; state.tag !== "finished" && guard < 200; guard += 1) {
    if (state.tag === "reading") {
      dispatch({ tag: "continue" });
    } else if (state.player.tag === "presenting") {
      dispatch({ tag: "player", event: { tag: "ready" } });
    } else if (state.player.tag === "answering") {
      const ex = state.player.ex;
      const base = ex.id.split("#")[0] as string;
      const response = miss.has(ex.template) && !missed.has(base) ? (missed.add(base), wrong(ex)) : right(ex);
      const draft = response.tag === "choice" ? { tag: "choice" as const, index: response.index } : { tag: "tiles" as const, order: response.tag === "tiles" ? response.order : [] };
      dispatch({ tag: "player", event: { tag: "input", draft } });
      dispatch({ tag: "player", event: { tag: "submit" } });
    } else if (state.player.tag === "feedback") {
      dispatch({ tag: "player", event: { tag: "continue" } });
    } else {
      throw new Error(`stuck in ${state.player.tag}`);
    }
  }
  return { state, events };
};

describe("story scripts", () => {
  it.each(VARIANTS)("%s (%s): every line, three kinds of question, in the learner's orthography", (id, orthography) => {
    const course = loadCourse(id, orthography);
    const script = scriptOf(course);
    expect(script.lines.length).toBeGreaterThanOrEqual(5);
    expect(new Set(script.lines.map((l) => l.text.orthography))).toEqual(new Set([course.orthography]));
    const templates = script.steps.flatMap((s) => (s.tag === "question" ? [s.ex.template] : []));
    expect(new Set(templates)).toEqual(new Set(["story-choose", "story-complete", "story-arrange"]));
    for (const step of script.steps) {
      if (step.tag !== "question") continue;
      if (step.ex.template === "story-choose") expect(step.ex.orthography).toBe(course.support);
      else expect(step.reveals).toBeDefined();
    }
    // Every line appears exactly once: on its own step or revealed by its question.
    const appearing = script.steps.map((s) => (s.tag === "line" ? s.line : s.reveals)).filter((x) => x !== undefined);
    expect([...appearing].sort((a, b) => a - b)).toEqual(script.lines.map((l) => l.index));
  });

  it("shuffles options with the seed only", () => {
    const course = loadCourse("fa");
    const a = scriptOf(course, 1);
    expect(scriptOf(course, 1)).toEqual(a);
    const answers = (s: StoryScript): number[] => s.steps.flatMap((st) => (st.tag === "question" && "answer" in st.ex ? [st.ex.answer] : []));
    const seen = new Set([1, 2, 3, 4, 5, 6].flatMap((seed) => answers(scriptOf(course, seed))));
    expect(seen.size).toBeGreaterThan(1); // the right option is not always first
  });

  it("a completed line keeps its gap token's lexeme, and shows each distractor in the gap's form (ADR 0132)", () => {
    const course = loadCourse("uz", "uz-Cyrl/standard");
    const q = scriptOf(course).steps.find((s) => s.tag === "question" && s.ex.template === "story-complete");
    if (q?.tag !== "question" || q.ex.template !== "story-complete") throw new Error("no complete question");
    const answer = q.ex.options[q.ex.answer] as TaggedText;
    expect(surfaceOf(answer)).toBe("талабаман");
    expect(q.ex.asks).toBe("lexeme");
    const lexemes = lexemesById(course);
    const signature = (t: TaggedText): string => {
      const token = t.tokens[0] as Token;
      return formSignature(token, lexemes.get(baseIdOf(token) ?? "")).join(" ");
    };
    // Each option is a word the course writes, in the learner's orthography, analysed as the answer is.
    for (const o of q.ex.options) {
      expect(o.orthography).toBe("uz-Cyrl/standard");
      expect(signature(o)).toBe(signature(answer));
    }
    expect(surfaceOf(q.ex.before)).toBe("Ҳа, мен ");
  });
});

describe("a story answer as text, for a report", () => {
  it("is the line as the learner built it, or with the word they chose in its gap", () => {
    const course = loadCourse("yue");
    const questions = allStories(course).flatMap((st) => storyScript(course, st, seededRng(3)).steps.flatMap((s) => (s.tag === "question" ? [s.ex] : [])));
    const arrange = questions.find((q) => q.template === "story-arrange");
    const complete = questions.find((q) => q.template === "story-complete");
    if (arrange?.template !== "story-arrange" || complete?.template !== "story-complete") throw new Error("yue asks both kinds");
    const reversed = [...arrange.solution].reverse();
    expect(answerTextOf(arrange, { tag: "tiles", order: reversed })).toBe(reversed.map((i) => surfaceOf(arrange.tiles[i] as TaggedText)).join(arrange.joiner));
    const wrong = complete.answer === 0 ? 1 : 0;
    const chosen = complete.options[wrong] as TaggedText;
    expect(answerTextOf(complete, { tag: "choice", index: wrong })).toBe(`${surfaceOf(complete.before)}${surfaceOf(chosen)}${surfaceOf(complete.after)}`);
    expect(answerTextOf(complete, { tag: "choice", index: 99 })).toBeUndefined();
    expect(answerTextOf(complete, { tag: "text", text: "我" })).toBe("我");
  });
});

describe("the story player", () => {
  it.each(VARIANTS)("%s (%s): read to the end, every question right first time", (id, orthography) => {
    const course = loadCourse(id, orthography);
    const script = scriptOf(course);
    const { state, events } = play(course, script);
    expect(state.tag).toBe("finished");
    if (state.tag !== "finished") return;
    const questions = script.steps.filter((s) => s.tag === "question").length;
    expect(state.summary).toEqual({ completed: true, exercises: questions, correctFirstTry: questions, retries: 0, skipped: 0 });
    expect(state.shown).toEqual(script.lines.map((l) => l.index));
    // Each line is logged as it joins the transcript (ADR 0146): read, or revealed by its question's answer.
    expect(events.map((e) => e.type)).toEqual([
      "session_started",
      ...script.steps.flatMap((s) => (s.tag === "line" ? ["story_line_read"] : ["exercise_presented", "answer_submitted", ...(s.reveals === undefined ? [] : ["story_line_read"])])),
      "session_completed",
    ]);
    expect(events[0]).toMatchObject({ type: "session_started", lesson: script.node, exercises: questions });
  });

  it("asks a wrong answer again until it is right", () => {
    const course = loadCourse("apc", "apc-Arab/standard");
    const script = scriptOf(course);
    const { state, events } = play(course, script, new Set(["story-arrange", "story-choose"]));
    if (state.tag !== "finished") throw new Error("not finished");
    const choose = script.steps.filter((s) => s.tag === "question" && s.ex.template === "story-choose").length;
    expect(state.summary.retries).toBe(1 + choose);
    expect(state.summary.correctFirstTry).toBe(state.summary.exercises - 1 - choose);
    const answers = events.filter((e) => e.type === "answer_submitted");
    expect(answers.some((e) => e.exercise.id.endsWith("#2"))).toBe(true);
  });

  it("a question claimed right in its feedback is not asked again, and counts right; a later revision counts too (ADR 0113)", () => {
    const course = loadCourse("apc", "apc-Arab/standard");
    const script = scriptOf(course);
    const grader = createGrader(course);
    const questions = script.steps.flatMap((s) => (s.tag === "question" ? [s.ex] : []));
    const [claimed, revisedLater] = questions;
    if (claimed === undefined || revisedLater === undefined) throw new Error("the story needs two questions");
    let state: StoryState = startStory(script)[0];
    const dispatch = (event: Parameters<typeof stepStory>[1]): void => {
      const [next, effects] = stepStory(state, event);
      state = next;
      for (const e of effects) if (e.tag === "grade") dispatch({ tag: "player", event: { tag: "graded", outcome: gradeExercise(e.ex, e.response, grader) } });
    };
    const asked: string[] = [];
    for (let guard = 0; state.tag !== "finished" && guard < 200; guard += 1) {
      if (state.tag === "reading") dispatch({ tag: "continue" });
      else if (state.player.tag === "presenting") {
        asked.push(state.player.ex.id);
        dispatch({ tag: "player", event: { tag: "ready" } });
      } else if (state.player.tag === "answering") {
        const ex = state.player.ex;
        const response = ex.id === claimed.id || ex.id === revisedLater.id ? wrong(ex) : right(ex);
        const draft = response.tag === "choice" ? { tag: "choice" as const, index: response.index } : { tag: "tiles" as const, order: response.tag === "tiles" ? response.order : [] };
        dispatch({ tag: "player", event: { tag: "input", draft } });
        dispatch({ tag: "player", event: { tag: "submit" } });
        if (ex.id === claimed.id) dispatch({ tag: "player", event: { tag: "revise", exercise: ex.id, verdict: "CORRECT" } });
      } else if (state.player.tag === "feedback") {
        const done = state.player.ex.id === `${revisedLater.id}#2`;
        dispatch({ tag: "player", event: { tag: "continue" } });
        // The judge's accept of the first try comes once the question is behind the reader.
        if (done) dispatch({ tag: "player", event: { tag: "revise", exercise: revisedLater.id, verdict: "CORRECT_PROVISIONAL" } });
      } else throw new Error(`stuck in ${state.player.tag}`);
    }
    if (state.tag !== "finished") throw new Error("not finished");
    expect(asked).not.toContain(`${claimed.id}#2`);
    expect(asked).toContain(`${revisedLater.id}#2`);
    expect(state.summary).toMatchObject({ exercises: questions.length, correctFirstTry: questions.length, retries: 1 });
  });

  it("quitting ends the session uncompleted", () => {
    const course = loadCourse("yue");
    const [state] = startStory(scriptOf(course));
    const [quit, effects] = stepStory(state, { tag: "quit" });
    expect(quit.tag).toBe("finished");
    expect(effects.map((e) => (e.tag === "emit" ? [e.event.type, e.event.type === "session_completed" && e.event.summary.completed] : [e.tag]))).toEqual([["session_completed", false]]);
    // Left before any question: none answered, whatever the story would have asked (P8).
    expect(quit.tag === "finished" && quit.summary.exercises).toBe(0);
  });

  it("arranging accepts tiles that read the same in either order", () => {
    const course = loadCourse("yue");
    const story = storyAt(course, "yue.story");
    if (story === undefined) throw new Error("no story");
    // 係，我係學生: the two 係 are interchangeable once tiled.
    const line = story.steps.find((s) => s.line !== undefined && surfaceOf(s.line.forms["yue-Hant-HK/standard"] as TaggedText) === "係，我係學生。");
    expect(line).toBeDefined();
    const ex: Exercise = {
      template: "story-arrange",
      id: "x",
      item: "x",
      parts: [],
      orthography: "yue-Hant-HK/standard",
      prompt: line?.line?.translations["en"] as TaggedText,
      tiles: ["係", "我", "係", "學生"].map((surface) => ({ lang: "yue-Hant-HK", orthography: "yue-Hant-HK/standard", tokens: [{ surface, kind: "lexical" }] }) as unknown as TaggedText),
      solution: [0, 1, 2, 3],
      joiner: "",
      canonical: line?.line?.forms["yue-Hant-HK/standard"] as TaggedText,
    };
    const grader = createGrader(course);
    expect(gradeExercise(ex, { tag: "tiles", order: [2, 1, 0, 3] }, grader).verdict).toBe("CORRECT");
    expect(gradeExercise(ex, { tag: "tiles", order: [1, 0, 2, 3] }, grader).verdict).toBe("WRONG");
  });
});

describe("tap-for-gloss on story lines", () => {
  it("a vocalized apc-Arab story glosses its words whatever marks they and the glossary carry (Phase 6 acceptance)", () => {
    const course = loadCourse("apc", "apc-Arab/standard");
    const glossary = courseGlossary(course);
    const script = scriptOf(course);
    let vocalized = 0;
    let folded = 0;
    for (const line of script.lines) {
      const glosses = glossLine(course, glossary, line.text);
      for (const [i, token] of line.text.tokens.entries()) {
        if (token.kind !== "lexical") continue;
        const marked = HARAKAT.test(token.surface);
        if (marked) vocalized += 1;
        // A word is glossed by its lexeme, or lexeme by lexeme where it writes several (badd + -ak:
        // baddak is a built word now, no entry of its own).
        const hits = glossAt(course, glossary, glosses, line.text, i);
        expect(hits.map((h) => h.id)).toEqual(lexemeIdsOf(token));
        for (const hit of hits) {
          expect(hit.form).toBeDefined();
          expect(hit.meaning).toBeDefined();
        }
      }
    }
    expect(vocalized).toBeGreaterThanOrEqual(8);
    // The glossary's forms carry the course vocalization's marks (ADR 0053); a word a story marks
    // otherwise still finds its entry, by the folded pass. The first story's one such word was
    // kifak, a built word now (kif + -ak); other stories have them (سَلامْتِك, قَلْبِك).
    for (const story of allStories(course)) {
      for (const line of storyScript(course, story, seededRng(3)).lines) {
        const glosses = glossLine(course, glossary, line.text);
        for (const [i, token] of line.text.tokens.entries()) {
          const match = glosses.find((g) => g.tokenStart <= i && i < g.tokenEnd);
          if (token.kind === "lexical" && HARAKAT.test(token.surface) && match?.pass === "folded") folded += 1;
        }
      }
    }
    expect(folded).toBeGreaterThan(0);
  });

  it("an analysed word is glossed morph by morph (我哋 = 我 + 哋, ADR 0061)", () => {
    const course = loadCourse("yue");
    const glossary = courseGlossary(course);
    const line = scriptOf(course).lines.find((l) => surfaceOf(l.text).startsWith("我哋"));
    if (line === undefined) throw new Error("no 我哋 line");
    const token = line.text.tokens[0];
    const hits = glossAt(course, glossary, glossLine(course, glossary, line.text), line.text, 0);
    expect(hits.map((h) => [h.id, surfaceOf(h.form), h.span])).toEqual((token === undefined ? [] : lexemesOf(token)).map((l) => [l.lexeme, l.surface, "part"]));
    expect(hits.length).toBe(2);
    expect(hits.every((h) => h.meaning !== undefined)).toBe(true);
    // 我 is spelled as its dictionary form: the entry is that form, with the reading its lexeme pins.
    expect(hits[0]?.form.tokens[0]?.ruby?.["jyutping" as SchemeId]?.map((s) => s.text)).toEqual(["ngo5"]);
  });

  it("a homograph is glossed as the word its token names, with that word's own form and reading (بیر: bir, not bär-)", () => {
    const course = loadCourse("chg");
    const glossary = courseGlossary(course);
    const schluessel = "schluessel" as SchemeId;
    const sentence = allSentences(course)
      .map((x) => x.forms[course.orthography]?.text)
      .find((t) => t?.tokens.some((k) => k.surface === "بیر" && baseIdOf(k) !== undefined && k.readings?.[schluessel] === "bir"));
    if (sentence === undefined) throw new Error("no بیر 'one' sentence");
    const at = sentence.tokens.findIndex((k) => k.surface === "بیر");
    const named = baseIdOf(sentence.tokens[at] as Token);
    const reading = (h: { readonly form: TaggedText } | undefined): readonly string[] | undefined => h?.form.tokens[0]?.ruby?.[schluessel]?.map((r) => r.text);
    // In its sentence, and alone (a word-bank tile): the same lexeme, its form and its reading.
    const inLine = glossAt(course, glossary, glossLine(course, glossary, sentence), sentence, at);
    const tile = { ...sentence, tokens: [sentence.tokens[at] as Token] };
    const alone = glossAt(course, glossary, glossLine(course, glossary, tile), tile, 0);
    for (const hits of [inLine, alone]) {
      const whole = hits.find((h) => h.span === "whole");
      expect(whole?.id).toBe(named);
      expect(surfaceOf(whole?.form ?? tile)).toBe("بیر");
      expect(reading(whole)).toEqual(["bir"]);
    }
  });

  it("a morph the word does not spell is glossed as unwritten: the Persian ezafe (ADR 0136)", () => {
    const course = loadCourse("fa");
    const glossary = courseGlossary(course);
    const unwritten = (t: Token): boolean => lexemesOf(t).some((l) => l.surface === "");
    const line = scriptOf(course).lines.find((l) => l.text.tokens.some(unwritten));
    if (line === undefined) throw new Error("no line with an ezafe");
    const at = line.text.tokens.findIndex(unwritten);
    const hits = glossAt(course, glossary, glossLine(course, glossary, line.text), line.text, at);
    const ezafe = hits.find((h) => h.id === "lexeme:ezafe");
    expect(ezafe?.unwritten).toBe(true);
    expect(ezafe?.meaning).toBeDefined();
    // Its form is the whole word, never an empty one; the word's stem is glossed as written.
    expect(ezafe?.form.tokens).toEqual([line.text.tokens[at]]);
    expect(hits.filter((h) => h.unwritten !== true).every((h) => surfaceOf(h.form) !== "")).toBe(true);
  });

  it("the stem of a word with an ezafe is its dictionary form: the kasra on its last letter is the ezafe's (ADR 0136)", () => {
    const course = loadCourse("fa");
    const glossary = courseGlossary(course);
    // اسمِ تو چیست؟ (What's your name?): اسمِ is esm + the ezafe.
    const s = allSentences(course).find((x) => x.id === "s.21");
    const text = s?.forms[course.orthography]?.text;
    if (text === undefined) throw new Error("no s.21");
    const at = text.tokens.findIndex((t) => lexemesOf(t).some((l) => l.lexeme === "lexeme:ezafe"));
    const hits = glossAt(course, glossary, glossLine(course, glossary, text), text, at);
    const name = hits.find((h) => h.id === "lexeme:esm");
    // Not "اسمِ, dictionary form: اسم": the stem is the word's own lexeme in its dictionary form.
    expect(name?.lemma).toBeUndefined();
    expect(surfaceOf(name?.form as TaggedText)).toBe(surfaceOf(allLexemes(course).find((l) => l.id === "lexeme:esm")?.forms?.[course.orthography]?.[0] as TaggedText));
  });

  it("Cantonese 嘅 is glossed as the linker it is, never as a possessive (issue #9)", () => {
    // 凍嘅，唔該。 "A cold one, please": 嘅 links a description to a noun left out; it is no "'s" there.
    const course = loadCourse("yue");
    const glossary = courseGlossary(course);
    const text = allSentences(course)
      .map((s) => s.forms[course.orthography]?.text)
      .find((t) => t !== undefined && surfaceOf(t) === "凍嘅，唔該。");
    if (text === undefined) throw new Error("no 凍嘅，唔該。");
    const at = text.tokens.findIndex((t) => t.surface === "嘅");
    const hits = glossAt(course, glossary, glossLine(course, glossary, text), text, at);
    expect(hits.map((h) => h.id)).toEqual(["lexeme:嘅"]);
    const meaning = surfaceOf(hits[0]?.meaning as TaggedText);
    expect(meaning).toMatch(/^linker\b/u);
    expect(meaning).not.toMatch(/possessive/u);
    const entry = allLexemes(course).find((l) => l.id === "lexeme:嘅");
    expect(entry?.label).toBe("LK");
    expect(entry?.feats?.["Poss"]).toBeUndefined();
  });

  it("a stem written otherwise than its dictionary form names it (ADR 0061)", () => {
    const course = loadCourse("uz", "uz-Latn/standard");
    const glossary = courseGlossary(course);
    for (const line of scriptOf(course).lines) {
      for (const [i, token] of line.text.tokens.entries()) {
        const morphs = lexemesOf(token);
        if (new Set(morphs.map((m) => m.lexeme)).size < 2) continue;
        const hits = glossAt(course, glossary, glossLine(course, glossary, line.text), line.text, i);
        expect(hits.map((h) => h.id)).toEqual(morphs.map((m) => m.lexeme));
        for (const [k, h] of hits.entries()) {
          const lemma = allLexemes(course).find((l) => l.id === h.id)?.forms?.["uz-Latn/standard"]?.[0];
          if (lemma === undefined || surfaceOf(lemma) === morphs[k]?.surface) expect(h.lemma).toBeUndefined();
          else expect(h.lemma).toEqual(lemma);
        }
        return;
      }
    }
    throw new Error("no analysed word in the uz story");
  });

  it("a word spelled like another glosses the sense it names (知 'wise', ADR 0071)", () => {
    const course = loadCourse("lzh");
    const glossary = courseGlossary(course);
    let homographs = 0;
    for (const story of allStories(course)) {
      for (const line of storyScript(course, story, seededRng(1)).lines) {
        const glosses = glossLine(course, glossary, line.text);
        for (const [i, token] of line.text.tokens.entries()) {
          const sense = baseIdOf(token);
          if (token.kind !== "lexical" || sense === undefined || lexemesOf(token).length > 1) continue;
          const hits = glossAt(course, glossary, glosses, line.text, i);
          const whole = hits.filter((h) => h.span === "whole");
          if (whole.length === 0) continue;
          expect(whole.map((h) => h.id), `${surfaceOf(line.text)} ${token.surface}`).toEqual([sense]);
          if (sense.includes(".")) homographs += 1;
        }
      }
    }
    // 女.ru and 知.zhi (Analects 2.17), 子.you (Zhuangzi), 是.cop (Li Bai) and others.
    expect(homographs).toBeGreaterThanOrEqual(5);
  });

  it.each([
    // Apa, the question's apa (never apa "what"), at the start of a question.
    ["jv", "jv-Latn/pujl", 40],
    // Sie, she or they at the start of a sentence (never Sie, the polite you); hoaß, I am called (never hot).
    ["bar", "bar-Latn/moser", 15],
    // אֶת, the object's et (never אַתְּ at, you), אֶל el, to (never אַל al, don't), read without their points.
    ["hbo", "hbo-Hebr/tiberian", 50],
    // son, they are (never the music); Como, I eat (never como, like).
    ["es", "es-Latn/standard", 40],
    // si, you are (never the reflexive si).
    ["sk", "sk-Latn/standard", 10],
  ])("%s %s: a word glosses the lexeme it names, though an entry of another is spelled as it is", (id, orthography, least) => {
    const course = loadCourse(id, orthography);
    const glossary = courseGlossary(course, orthography);
    const lexemes = lexemesById(course);
    let other = 0;
    for (const s of allSentences(course)) {
      const text = s.forms[orthography]?.text;
      if (text === undefined) continue;
      const glosses = glossLine(course, glossary, text);
      for (const [i, token] of text.tokens.entries()) {
        const sense = baseIdOf(token);
        if (token.kind !== "lexical" || sense === undefined || lexemeIdsOf(token).length > 1) continue;
        // A word of a phrase glosses its own entry where it has one (wordMeanings' rule).
        if (lexemes.get(sense)?.madeOf !== undefined && (lexemes.get(sense)?.forms?.[orthography] ?? []).length === 0) continue;
        const whole = glossAt(course, glossary, glosses, text, i).filter((h) => h.span === "whole");
        if (whole.length === 0) continue;
        expect(whole.map((h) => h.id), `${s.id} ${token.surface}`).toEqual([sense]);
        if (glosses.some((g) => g.tokenStart === i && g.tokenEnd === i + 1 && !g.partial && g.id !== sense)) other += 1;
      }
    }
    expect(other).toBeGreaterThanOrEqual(least);
  });

  it("falls back to the token's own lexeme when no entry reaches it", () => {
    const course = loadCourse("fa");
    const glossary = courseGlossary(course);
    // kitab-e: ketab with the ezafe kasra the story writes, and the vocalization's marks.
    const ezafe = (t: { readonly surface: string }): boolean => t.surface.replace(HARAKAT_ALL, "") === "\u06a9\u062a\u0627\u0628" && t.surface.endsWith("\u0650");
    const line = scriptOf(course).lines.find((l) => l.text.tokens.some(ezafe));
    if (line === undefined) throw new Error("no ezafe line");
    const at = line.text.tokens.findIndex(ezafe);
    const [hit] = glossAt(course, glossary, glossLine(course, glossary, line.text), line.text, at);
    expect(hit?.id).toBe("lexeme:ketab");
  });
});

describe("stories on the path and in the learner model", () => {
  const meta = (n: number, script: StoryScript): EventMeta => ({
    id: `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`,
    clientTime: `2026-05-01T10:${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}+04:30`,
    localDate: "2026-05-01",
    tz: "Asia/Tehran",
    device: "test",
    session: `story-${script.id}`,
    bundle: "b",
  });

  it("the story node opens after the last lesson, and reading it completes it", () => {
    const course = loadCourse("fa");
    const script = scriptOf(course);
    const path = pathOf(course, replay([]));
    const story = path.find((n) => n.kind === "story");
    expect(story?.node).toBe(script.node);
    const at = (node: string): number => path.findIndex((n) => n.node === node);
    for (const n of path.filter((p) => p.unit === story?.unit && p.kind === "lesson")) expect(at(n.node)).toBeLessThan(at(script.node));
    const { events } = play(course, script);
    const session: SessionMeta = { mode: "story", node: script.node, seed: 3, planner: "story" };
    const log = events.flatMap((e, i) => learnerEventOf(e, course, meta(i, script), session, e.type === "answer_submitted" ? { latencyMs: 2000 } : {}) ?? []) as LearnerEvent[];
    expect(log.find((e) => e.type === "session_started")).toMatchObject({ mode: "story", node: script.node });
    const state = replay(log);
    expect(state.completedNodes).toEqual([script.node]);
    expect(state.mistakes).toEqual([]);
    expect(state.xp.total).toBeGreaterThan(0);
    // Its questions credit the words of their lines.
    expect(Object.keys(state.cards).some((k) => k.startsWith("lexeme:man|recognize"))).toBe(true);
  });
});
