/**
 * What lessons are, checked on what plan() plans (C5 in the 2026-11 review): each fixture course's walk
 * (test/planned.ts) and the checks it goes through. The courses are spread over planned*.test.ts so that
 * Vitest runs them side by side (a file's tests run one after another, and one walk takes up to a minute
 * and a half): each file lists its own, and planned.test.ts checks that together they list COURSES. These
 * tests once ran on a lesson builder of the tests' own, which production never ran: they passed while
 * lessons never planned a pronunciation card (C1).
 */
import type { TaggedText } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { parseCardKey, plan, type SessionPlan } from "../src/learner/index.ts";
import { lessonCandidates } from "../src/lesson/candidates.ts";
import {
  allLexemes,
  createGrader,
  displayedBefore,
  displayedWith,
  lexemeFormKey,
  gradeExercise,
  isCorrect,
  lessonNodes,
  seededRng,
  TEMPLATES,
  type CourseView,
  type Exercise,
  type TemplateId,
} from "../src/lesson/index.ts";
import { surfaceOf } from "../src/text/index.ts";
import { rightAnswer, wrongAnswer } from "./answers.ts";
import { loadCourse } from "./learner-fixtures.ts";
import { plannedCards, walkPath, type PlannedSession } from "./planned.ts";

/** Every fixture course, in each orthography it is learned in. */
export const COURSES: readonly (readonly [string, string | undefined])[] = [
  ["fa", undefined],
  ["yue", undefined],
  ["yue", "yue-Latn/jyutping"],
  ["uz", "uz-Latn/standard"],
  ["uz", "uz-Cyrl/standard"],
  ["apc", "apc-Arab/standard"],
  ["apc", "apc-Latn/arabizi"],
  ["lzh", undefined],
  ["es", undefined],
  ["hbo", undefined],
  ["tok", "tok-Latn/standard"],
  ["tok", "tok-Qaap/sitelen-pona"],
  ["grc", undefined],
  ["chg", "chg-Arab/standard"],
  ["sk", "sk-Latn/standard"],
  ["bar", "bar-Latn/moser"],
  ["mnc", "mnc-Mong/standard"],
  ["mnc", "mnc-Latn/mollendorff"],
  ["mr", "mr-Deva/standard"],
  ["jv", "jv-Java/simplified"],
  ["jv", "jv-Latn/pujl"],
];

/**
 * Which planned*.test.ts walks which courses, each file named by its key. planned.test.ts walks the
 * courses its other checks read (each kind of card is planned in one of them), and the rest are grouped
 * so each file's walks take about as long (a walk on CI: chg's about three minutes, apc-Latn's one and
 * a half, lzh's one, the others well under).
 */
export const GROUPS: Readonly<Record<string, readonly (readonly [string, string | undefined])[]>> = {
  planned: [
    ["fa", undefined],
    ["yue", undefined],
    ["yue", "yue-Latn/jyutping"],
    ["apc", "apc-Arab/standard"],
    ["hbo", undefined],
    ["tok", "tok-Qaap/sitelen-pona"],
    ["jv", "jv-Latn/pujl"],
  ],
  "planned-chg": [["chg", "chg-Arab/standard"]],
  "planned-apc-lzh": [
    ["apc", "apc-Latn/arabizi"],
    ["lzh", undefined],
  ],
  "planned-others": [
    ["es", undefined],
    ["jv", "jv-Java/simplified"],
    ["uz", "uz-Latn/standard"],
    ["uz", "uz-Cyrl/standard"],
    ["tok", "tok-Latn/standard"],
    ["grc", undefined],
    ["sk", "sk-Latn/standard"],
    ["bar", "bar-Latn/moser"],
    ["mnc", "mnc-Mong/standard"],
    ["mnc", "mnc-Latn/mollendorff"],
    ["mr", "mr-Deva/standard"],
  ],
};

export interface Walked {
  readonly course: CourseView;
  readonly sessions: readonly PlannedSession[];
}

/**
 * How many lessons of a course's path its walk takes, where not all. Cuban Spanish has 169, about
 * three times the others, and a plan costs more the more the learner has met: its first half (A1 to
 * A2, every kind of card it makes) costs a fifth of the whole. Slovak has 89; its walk takes units 1-10
 * (53 lessons: A1 to early A2, every case but the dative).
 */
export const WALKED_LESSONS: Readonly<Record<string, number>> = { es: 85, sk: 53 };

const walks = new Map<string, Walked>();

/** A course and the sessions of its walk, planned once for each test file (Vitest loads modules afresh per file). */
export const walked = (id: string, orthography?: string): Walked => {
  const key = `${id} ${orthography ?? ""}`;
  const found = walks.get(key);
  if (found !== undefined) return found;
  const course = loadCourse(id, orthography);
  const lessons = WALKED_LESSONS[id];
  const made = { course, sessions: walkPath(course, lessons === undefined ? {} : { lessons }) };
  walks.set(key, made);
  return made;
};

export const lessons = (sessions: readonly PlannedSession[]): readonly PlannedSession[] => sessions.filter((s) => s.request.mode === "lesson");
export const templatesOf = (plans: readonly SessionPlan[]): readonly TemplateId[] => plans.flatMap((p) => p.exercises.map((e) => e.template));

/** The checks every walk goes through, for the courses a test file lists. */
export const describePlanned = (courses: readonly (readonly [string, string | undefined])[]): void => {
  describe.each(courses)("what plan() plans: %s %s", (id, orthography) => {
    it("every lesson, with more than one card and none twice, the same every time; reviews and mistakes too", () => {
      const { course, sessions } = walked(id, orthography);
      const nodes = lessonNodes(course);
      expect(nodes.length).toBeGreaterThan(2);
      expect(lessons(sessions).map((s) => s.label)).toEqual(nodes.slice(0, WALKED_LESSONS[id]).map((n) => `lesson ${n.node.id}`));
      expect(sessions.some((s) => s.request.mode === "review" && s.plan.exercises.length > 0)).toBe(true);
      expect(sessions.some((s) => s.request.mode === "mistakes" && s.plan.exercises.length > 0)).toBe(true);
      for (const s of sessions) {
        const ids = s.plan.exercises.map((e) => e.id);
        if (s.request.mode === "lesson") expect(ids.length, s.label).toBeGreaterThan(1);
        expect(new Set(ids).size, s.label).toBe(ids.length);
      }
      // Planned again, every tenth session and the last are the same (a plan costs as much again).
      for (const s of sessions.filter((_, i) => i % 10 === 0 || i === sessions.length - 1)) {
        expect(JSON.stringify(plan(course, s.state, s.request, s.options)), s.label).toBe(JSON.stringify(s.plan));
      }
      // A whole course's walk: chg's nineteen units take about two minutes alone, more on a busy machine.
    }, 300_000);

    it("accepts each card's own solution and rejects a wrong answer", () => {
      const { course, sessions } = walked(id, orthography);
      const grader = createGrader(course);
      for (const { session, ex } of plannedCards(sessions)) {
        const right = gradeExercise(ex, rightAnswer(ex), grader);
        expect(isCorrect(right.verdict), `${session.label} ${ex.id}: ${right.verdict} ${JSON.stringify(right.notes)}`).toBe(true);
        const wrong = wrongAnswer(ex);
        if (wrong === undefined || (wrong.tag === "tiles" && wrong.order.length === 0)) continue;
        const outcome = gradeExercise(ex, wrong, grader);
        // Tiles in another order may still be right (a free word order): they only have to grade.
        if (wrong.tag !== "tiles") expect(isCorrect(outcome.verdict), `${session.label} ${ex.id} accepted a wrong answer`).toBe(false);
      }
    });

    it("never offers two options that look the same", () => {
      for (const { session, ex } of plannedCards(walked(id, orthography).sessions)) {
        const options =
          ex.template === "select-image"
            ? ex.options.map((o) => o.text)
            : ex.template === "whole-parts"
              ? ex.options.map((o) => o.text ?? o.gloss)
              : "options" in ex
                ? ex.options
                : ex.template === "match-pairs"
                  ? ex.left
                  : [];
        const surfaces = options.map((o) => surfaceOf(o));
        expect(new Set(surfaces).size, `${session.label} ${ex.id}`).toBe(surfaces.length);
      }
    });

    it("never shows two words or two meanings alike in matching pairs, whatever the seed", () => {
      const { course, sessions } = walked(id, orthography);
      const key = (t: TaggedText): string => surfaceOf(t).normalize("NFC").toLocaleLowerCase("und").replace(/[\p{P}\s]+/gu, " ").trim();
      const distinct = (texts: readonly TaggedText[]): boolean => new Set(texts.map(key)).size === texts.length;
      const pairs: { readonly label: string; readonly ex: Exercise }[] = plannedCards(sessions).flatMap(({ session, ex }) => (ex.template === "match-pairs" ? [{ label: session.label, ex }] : []));
      expect(pairs.length).toBeGreaterThan(0);
      // And the pairs each lesson plans among with other seeds: its words as that learner had met them.
      const onlyPairs = new Set((Object.keys(TEMPLATES) as TemplateId[]).filter((t) => t !== "match-pairs"));
      const nodes = new Map(lessonNodes(course).map((n) => [n.node.id, n] as const));
      for (const s of lessons(sessions)) {
        const at = s.request.mode === "lesson" ? nodes.get(s.request.node) : undefined;
        if (at === undefined) throw new Error(s.label);
        const seen = new Set(Object.keys(s.state.cards).map((k) => parseCardKey(k).part));
        for (const seed of [1, 11]) {
          for (const ex of lessonCandidates({ course, rng: seededRng(seed), introduced: at.node.introduces }, at, seen, onlyPairs)) pairs.push({ label: `${s.label} (seed ${String(seed)})`, ex });
        }
      }
      for (const { label, ex } of pairs) {
        if (ex.template !== "match-pairs") continue;
        expect(distinct(ex.left), `${label} ${ex.id}`).toBe(true);
        expect(distinct(ex.right), `${label} ${ex.id}`).toBe(true);
      }
    });

    it("every card says what it displays (ADR 0146): lexemes of the course, each in a form a token of the course has", () => {
      const { course, sessions } = walked(id, orthography);
      // Every form key a token of the course writes, in any text the bundle holds (sentences, story lines and options).
      const forms = new Set<string>();
      const visit = (value: unknown): void => {
        if (Array.isArray(value)) for (const v of value) visit(v);
        else if (typeof value === "object" && value !== null) {
          const lexemes = (value as { readonly lexemes?: unknown }).lexemes;
          if (typeof (value as { readonly surface?: unknown }).surface === "string" && Array.isArray(lexemes))
            for (const l of lexemes as readonly { readonly lexeme: string; readonly feats?: Readonly<Record<string, string>> }[]) forms.add(lexemeFormKey(l.lexeme, l.feats));
          // A phrase lexeme written over several tokens (buenas tardes) is in the form its words give together.
          const tokens = (value as { readonly tokens?: unknown }).tokens;
          if (Array.isArray(tokens)) {
            let open = new Map<string, Record<string, string>>();
            for (const t of tokens as readonly { readonly kind?: string; readonly lexemes?: readonly { readonly lexeme: string; readonly feats?: Readonly<Record<string, string>> }[] }[]) {
              if (t.kind === "space") continue;
              const next = new Map<string, Record<string, string>>();
              for (const l of t.lexemes ?? []) {
                const merged = { ...(l.feats ?? {}), ...(open.get(l.lexeme) ?? {}) };
                next.set(l.lexeme, merged);
                forms.add(lexemeFormKey(l.lexeme, merged));
              }
              open = next;
            }
          }
          for (const v of Object.values(value)) visit(v);
        }
      };
      visit(course.units);
      const lexemes = new Map(allLexemes(course).map((k) => [k.id, k]));
      let shown = 0;
      for (const { session, ex } of plannedCards(sessions)) {
        const before = displayedBefore(course, ex);
        const after = displayedWith(course, ex);
        const keys = [...before, ...after].map((p) => lexemeFormKey(p.lexeme, p.feats));
        expect(new Set(keys).size, `${session.label} ${ex.id}: each pair once`).toBe(keys.length);
        for (const p of [...before, ...after]) {
          const at = `${session.label} ${ex.id}: ${lexemeFormKey(p.lexeme, p.feats)}`;
          expect(lexemes.has(p.lexeme), at).toBe(true);
          // A pair without feats is a token that chooses none, or the lexeme as the lexicon spells it.
          if (p.feats === undefined) expect(forms.has(p.lexeme) || (lexemes.get(p.lexeme)?.forms?.[course.orthography]?.length ?? 0) > 0, at).toBe(true);
          else expect(forms.has(lexemeFormKey(p.lexeme, p.feats)), at).toBe(true);
        }
        shown += before.length + after.length;
      }
      expect(shown).toBeGreaterThan(0);
    }, 300_000);

    it("plans a tone card nowhere: no committed clip is confirmed (ADR 0046, 0125)", () => {
      expect(plannedCards(walked(id, orthography).sessions).some(({ ex }) => ex.template === "tone-identify")).toBe(false);
    });

    it("plans vowel marks only where the script leaves the vowels out, and a reading to type only where there is one", () => {
      const asked = new Set(plannedCards(walked(id, orthography).sessions).map(({ ex }) => ex.template));
      expect(asked.has("vocalize")).toBe(["fa", "apc-Arab/standard", "hbo"].includes(orthography ?? id));
      // Typing a word's Jyutping: in the characters, not in Jyutping itself (ADR 0126); a Chaghatay
      // word's Schluessel, once read right by choice (ADR 0131); a Classical Chinese word's reading in
      // the learner's tradition (Pinyin, for a learner who chose none), once read right by choice (ADR 0138).
      expect(asked.has("transcribe")).toBe(["yue", "chg-Arab/standard", "lzh"].includes(orthography ?? id));
    });
  });
};
