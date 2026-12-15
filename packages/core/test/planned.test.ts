/**
 * What lessons are, checked on what plan() plans (C5 in the 2026-11 review). A learner walks every
 * fixture course's path (test/planned.ts), and each session's cards are graded, compared and counted
 * (planned-suite.ts: this file walks some courses, the other planned*.test.ts the rest). Here too,
 * what one course or several plan: speech, tones, pronunciation cards.
 */
import { existsSync } from "node:fs";
import type { BundleClip, TaggedText } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { creditOf } from "../src/learner/credit.ts";
import { plan, type PlanOptions, type SessionPlan } from "../src/learner/index.ts";
import {
  allSentences,
  answerReadingHidden,
  createGrader,
  gradeExercise,
  LISTENING,
  makeToneIdentify,
  sampleExercise,
  SCRIPT_TEMPLATES,
  seededRng,
  start,
  step,
  TEMPLATES,
  type CourseView,
  type Exercise,
  type TemplateId,
} from "../src/lesson/index.ts";
import { gradeVowels, withoutMarks } from "../src/match/pronounce.ts";
import { graphemes, surfaceOf } from "../src/text/index.ts";
import { loadCourse } from "./learner-fixtures.ts";

/**
 * A reading card keeps its sentence's readings (shown as the learner's readings choice says) and, until answered,
 * shows none over the word asked about or a word whose readings stand over the same bases (answerReadingHidden).
 */
const hidesOnlyTheAnswer = (prompt: TaggedText, word: number): boolean => {
  const asked = prompt.tokens[word];
  const bases = new Set(Object.values(asked?.ruby ?? {}).flatMap((segments) => segments.map((s) => s.base)));
  const before = answerReadingHidden(prompt, word);
  const shown = before.tokens.flatMap((t) => Object.values(t.ruby ?? {}).flatMap((segments) => segments.map((s) => s.base)));
  return asked?.ruby !== undefined && before.tokens[word]?.ruby === undefined && shown.every((base) => !bases.has(base));
};
import { plannedCards } from "./planned.ts";
import { COURSES, describePlanned, GROUPS, lessons, templatesOf, walked } from "./planned-suite.ts";

describePlanned(GROUPS.planned ?? []);

describe("the walks", () => {
  it("are spread over planned*.test.ts: every fixture course and orthography once, each group in its own file", () => {
    const listed = Object.values(GROUPS).flat();
    expect([...listed].map((c) => c.join(" ")).sort()).toEqual(COURSES.map((c) => c.join(" ")).sort());
    for (const file of Object.keys(GROUPS)) expect(existsSync(new URL(`./${file}.test.ts`, import.meta.url)), file).toBe(true);
  });
});

describe("template coverage", () => {
  // Checked on this file's walks alone (the files cannot share theirs): between them they plan every kind.
  it("every kind of card is planned in some fixture course, but stories', script tracks' and those the app must support", () => {
    const planned = new Set((GROUPS.planned ?? []).flatMap(([id, orthography]) => plannedCards(walked(id, orthography).sessions).map(({ ex }) => ex.template)));
    // Story questions come from stories (test/story.test.ts) and a script track's cards from its
    // nodes (test/script.test.ts); scored speaking and tones only where the app can do them (below); gates only
    // where plan's `gates` is on (test/gate.test.ts), off until the app shows one (ADR 0173 step 4).
    const elsewhere = new Set<TemplateId>(["speak", "listen-speak", "tone-identify", "gate-produce", "gate-understand", ...SCRIPT_TEMPLATES]);
    expect([...planned].sort()).toEqual((Object.keys(TEMPLATES) as TemplateId[]).filter((t) => !t.startsWith("story-") && !elsewhere.has(t)).sort());
  });
});

/** Each lesson of yue's walk planned again in `view`, with `extra` options. */
const yueLessons = (view: CourseView, extra: Partial<PlanOptions>, count?: number): readonly SessionPlan[] =>
  lessons(walked("yue").sessions)
    .slice(0, count)
    .map((s) => plan(view, s.state, s.request, { ...s.options, ...extra }));

describe("speech the app can do (§10.4, ADR 0093)", () => {
  const speech = { scored: true, tones: true };

  it("scored speaking takes tier 0's place, only when the app can score it, and never makes a lesson longer", () => {
    const { course } = walked("yue");
    const scored = yueLessons(course, { speech });
    const plain = lessons(walked("yue").sessions).map((s) => s.plan);
    const fa = walked("fa");
    const faScored = lessons(fa.sessions).map((s) => plan(fa.course, s.state, s.request, { ...s.options, speech }));
    expect(templatesOf(scored)).toContain("speak");
    // Both kinds of scored speaking take tier 0's place. Which a walk's calibration picks follows its
    // learner's history (yue's walk, since ADR 0132's questions, picks speak alone): fa's has both.
    expect([...templatesOf(scored), ...templatesOf(faScored)]).toContain("listen-speak");
    expect(templatesOf(scored)).not.toContain("speak.tier-0");
    expect(templatesOf(faScored)).not.toContain("speak.tier-0");
    expect(templatesOf(plain)).toContain("speak.tier-0");
    for (const t of ["speak", "listen-speak", "tone-identify"] as const) expect(templatesOf(plain)).not.toContain(t);
    expect(scored.map((p) => p.exercises.length)).toEqual(plain.map((p) => p.exercises.length));
    expect(faScored.map((p) => p.exercises.length)).toEqual(lessons(fa.sessions).map((s) => s.plan.exercises.length));
    // Persian readings carry no tones.
    expect(templatesOf(faScored)).not.toContain("tone-identify");
  });

  it("can leave speaking out", () => {
    const { course, sessions } = walked("fa");
    for (const s of sessions) {
      const p = plan(course, s.state, s.request, { ...s.options, exclude: new Set(["speak.tier-0"]) });
      expect(p.exercises.some((e) => e.template === "speak.tier-0"), s.label).toBe(false);
    }
  });
});

describe("tone cards, from clips a person confirmed (ADR 0046, 0125)", () => {
  /** What the app offers yue without a speech server (speechSupportOf): self-rated speaking, tones. */
  const tones = { scored: false, tones: true };
  /** 係！ (s.8, of the copula lesson): one syllable, with a clip only in these views. */
  const clip = (extra: Partial<BundleClip> = {}): BundleClip => ({ path: "audio/clips/s8.mp3", durationMs: 420, synthetic: true, license: "CC0-1.0", ...extra });
  const withS8 = (normal: BundleClip, slow?: BundleClip): CourseView => {
    const { course } = walked("yue");
    return { ...course, audio: { ...course.audio, "s.8": { normal, ...(slow === undefined ? {} : { slow }) } } };
  };
  const make = (view: CourseView): Exercise | undefined => {
    const s8 = allSentences(view).find((s) => s.id === "s.8");
    return s8 === undefined ? undefined : makeToneIdentify({ course: view, rng: seededRng(7), introduced: [] }, s8);
  };
  /** The tone cards each lesson plans. */
  const toneCards = (plans: readonly SessionPlan[]): readonly (readonly Exercise[])[] => plans.map((p) => p.exercises.filter((e) => e.template === "tone-identify"));

  it("ask a lone syllable's tone only of a clip a person confirmed: a recording, or a synthetic clip a listener marked right", () => {
    expect(make(withS8(clip()))).toBeUndefined();
    expect(make(withS8(clip({ confirmed: true })))?.template).toBe("tone-identify");
    expect(make(withS8(clip({ synthetic: false, confirmed: true })))?.template).toBe("tone-identify");
    // A slow take plays too, so it must be confirmed as well.
    expect(make(withS8(clip({ confirmed: true }), clip({ path: "audio/clips/s8-slow.mp3" })))).toBeUndefined();
    expect(make(withS8(clip({ confirmed: true }), clip({ path: "audio/clips/s8-slow.mp3", confirmed: true })))?.template).toBe("tone-identify");
    // The committed clips: the numbers drill's are of one syllable, but synthetic, and no listener
    // has marked one right yet.
    expect(sampleExercise(walked("yue").course, "tone-identify", 7)).toBeUndefined();
  });

  it("name one of Cantonese's six tones, and take the right one", () => {
    const view = withS8(clip({ confirmed: true }));
    const tone = make(view);
    if (tone?.template !== "tone-identify") throw new Error("no tone card from a confirmed clip");
    expect(tone.tones).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(gradeExercise(tone, { tag: "choice", index: tone.answer }, createGrader(view)).verdict).toBe("CORRECT");
  });

  it("have a place in every lesson that can make one, wherever the app offers tones", () => {
    const view = withS8(clip({ confirmed: true }));
    const copula = lessons(walked("yue").sessions).findIndex((s) => s.request.mode === "lesson" && s.request.node === "yue.copula");
    expect(copula).toBeGreaterThanOrEqual(0);
    for (const speech of [tones, { scored: true, tones: true }]) {
      const cards = toneCards(yueLessons(view, { speech }));
      // One in the lesson that teaches 係！, and never more than one a lesson; later lessons may
      // bring it back as review.
      expect(cards[copula]?.map((e) => e.item)).toEqual(["s.8"]);
      expect(cards.every((c) => c.length <= 1)).toBe(true);
      expect(cards.flat().every((e) => e.item === "s.8")).toBe(true);
      // It takes a card's place, or an empty one: lessons keep their length.
      expect(yueLessons(view, { speech }).map((p) => p.exercises.length)).toEqual(yueLessons(walked("yue").course, { speech }).map((p) => p.exercises.length));
    }
  });

  it("and none from a clip nobody confirmed, or where the app, the course or the learner hears no tones", () => {
    const view = withS8(clip({ confirmed: true }));
    const none = (plans: readonly SessionPlan[], why: string): void => expect(toneCards(plans).flat().map((e) => e.id), why).toEqual([]);
    // The courses as committed: no lesson of any walk plans one, with or without the app's support.
    const committed = yueLessons(walked("yue").course, { speech: tones });
    none(committed, "committed yue clips");
    // Without a speech server (speechSupportOf(yue, 0)), Cantonese speaking stays self-rated (ADR 0093):
    // what learner.test.ts once checked on a walk of its own.
    expect(templatesOf(committed)).toContain("speak.tier-0");
    expect(templatesOf(committed)).not.toContain("speak");
    expect(templatesOf(committed)).not.toContain("listen-speak");
    // No walk plans one either (describePlanned, in every planned*.test.ts).
    // The first lessons, up to the one that teaches 係！ and a few after it.
    const first = 8;
    none(yueLessons(withS8(clip()), { speech: tones }, first), "a clip nobody confirmed");
    none(yueLessons(view, {}, first), "no tones offered (no speech support)");
    none(yueLessons(view, { speech: tones, exclude: LISTENING }, first), "a listening break");
    none(yueLessons(view, { speech: tones, exclude: LISTENING, facetsOff: new Set(["listen"]) }, first), "listening turned off for good (D41)");
    none(yueLessons(view, { speech: tones, facetsOff: new Set(["listen"]) }, first), "listening turned off, its templates not left out");
    none(yueLessons({ ...view, facets: ["recognize", "produce", "speak", "read-script", "write-script"] }, { speech: tones }, first), "a course that is never heard");
    none(yueLessons({ ...view, audioQuality: "iffy" }, { speech: tones }, first), "a voice not relied on (ADR 0091)");
  });
});

describe("a word's pronunciation in its sentence (ADR 0054, 0095, 0098)", () => {
  const planned = (id: string, orthography: string | undefined, template: TemplateId): readonly Exercise[] =>
    plannedCards(walked(id, orthography).sessions).flatMap(({ ex }) => (ex.template === template ? [ex] : []));

  it("lessons plan a word's vowel marks where the script leaves them out (fa, apc-Arab, hbo): the sentence without marks, the word to choose with them", () => {
    expect([TEMPLATES.vocalize.facet, TEMPLATES.vocalize.modality.input]).toEqual(["read-script", "choice"]);
    for (const [id, orthography] of [["fa", undefined], ["apc", "apc-Arab/standard"], ["hbo", undefined]] as const) {
      const { course } = walked(id, orthography);
      const marks = course.profiles.get(course.orthography)?.marks;
      if (marks === undefined) throw new Error(`${id}: no marks`);
      const grader = createGrader(course);
      const cards = planned(id, orthography, "vocalize");
      expect(cards.length, id).toBeGreaterThan(0);
      for (const ex of cards) {
        if (ex.template !== "vocalize") continue;
        // The sentence is the prompt, without marks; the word asked about is one of its tokens.
        expect(ex.prompt.tokens.every((t) => withoutMarks(marks, t.surface) === t.surface.normalize("NFC")), ex.id).toBe(true);
        expect(ex.prompt.tokens[ex.word]?.surface, ex.id).toBe(withoutMarks(marks, surfaceOf(ex.vocalized)));
        // Three or four options: the vocalized word, and others with its letters that are wrong.
        const options = ex.options.map(surfaceOf);
        expect(options.length, ex.id).toBeGreaterThanOrEqual(3);
        expect(new Set(options).size, ex.id).toBe(options.length);
        expect(options[ex.answer], ex.id).toBe(surfaceOf(ex.vocalized));
        for (const [i, o] of options.entries()) {
          expect(withoutMarks(marks, o), ex.id).toBe(withoutMarks(marks, surfaceOf(ex.vocalized)));
          if (i !== ex.answer) expect(gradeVowels(marks, surfaceOf(ex.vocalized), o).verdict, `${ex.id}: ${o} is no wrong option`).toBe("WRONG");
        }
        const right = gradeExercise(ex, { tag: "choice", index: ex.answer }, grader);
        expect(right.verdict, ex.id).toBe("CORRECT");
        const wrongPick = gradeExercise(ex, { tag: "choice", index: (ex.answer + 1) % options.length }, grader);
        expect([wrongPick.verdict, wrongPick.solution], ex.id).toEqual(["WRONG", ex.vocalized]);
        // Credit goes to the word asked about; the rest of the sentence is given.
        const credit = creditOf(ex, right, course.profiles);
        expect(credit.filter((c) => c.status === "right").length, ex.id).toBeGreaterThan(0);
        expect(credit.filter((c) => c.status === "given").length, ex.id).toBe(new Set(ex.parts).size - credit.filter((c) => c.status === "right").length);
      }
      // The player starts with nothing chosen.
      const [presenting] = start("lesson", [cards[0] as Exercise]);
      const [answering] = step(presenting, { tag: "ready" });
      expect(answering.tag === "answering" ? answering.draft : undefined).toEqual({ tag: "choice", index: null });
    }
  });

  it("a fatha before an alif may be written or not, where the profile says so (apc-Arab, ADR 0054 as amended)", () => {
    const { course } = walked("apc", "apc-Arab/standard");
    const grader = createGrader(course);
    const cards = planned("apc", "apc-Arab/standard", "vocalize-build");
    // Each word's letters before a plain alif, with the fatha put on (مَرْحَبا as مَرْحَبَا) and with a kasra.
    const before = (ex: Exercise, mark: string): string | undefined => {
      if (ex.template !== "vocalize-build") return undefined;
      const gs = graphemes(surfaceOf(ex.vocalized));
      const at = gs.findIndex((g, i) => i + 1 < gs.length && gs[i + 1] === "\u0627" && !g.normalize("NFD").includes("\u064E"));
      return at < 0 ? undefined : gs.map((g, i) => (i === at ? `${g}${mark}`.normalize("NFC") : g)).join("");
    };
    const asked = cards.filter((ex) => before(ex, "\u064E") !== undefined);
    expect(asked.length).toBeGreaterThan(0);
    for (const ex of asked) {
      if (ex.template !== "vocalize-build") continue;
      expect(ex.optionalBefore, ex.id).toEqual([
        { marks: ["\u064E"], letters: ["\u0627", "\u0649"] },
        { marks: ["\u0650"], letters: ["\u064A"], bare: true, unless: ["\u0652"] },
        { marks: ["\u064F"], letters: ["\u0648"], bare: true, unless: ["\u0652"] },
      ]);
      expect(gradeExercise(ex, { tag: "text", text: before(ex, "\u064E") ?? "" }, grader).verdict, ex.id).toBe("CORRECT");
      expect(gradeExercise(ex, { tag: "text", text: before(ex, "\u0650") ?? "" }, grader).verdict, ex.id).toBe("WRONG");
    }
    // Persian writes no fatha there, and its profile says nothing of it: a fatha before ا is off (conformance vowels/fa/extra).
    expect(walked("fa").course.profiles.get("fa-Arab/standard")?.marks?.optionalBefore.length).toBe(0);
  });

  it("so may a kasra before a bare ya that writes a long i (فيلِم, فِيلِم): never offered as a wrong vocalization", () => {
    const { course } = walked("apc", "apc-Arab/standard");
    const marks = course.profiles.get(course.orthography)?.marks;
    if (marks === undefined) throw new Error("apc: no marks");
    // Each vocalized word's first letter with no mark of its own before a bare ya, with a kasra put on it.
    const kasra = (word: string): string | undefined => {
      const gs = graphemes(word);
      const bare = (g: string): boolean => g === withoutMarks(marks, g);
      const at = gs.findIndex((g, i) => i + 1 < gs.length && bare(g) && gs[i + 1] === "\u064A");
      return at < 0 ? undefined : gs.map((g, i) => (i === at ? `${g}\u0650`.normalize("NFC") : g)).join("");
    };
    const cards = planned("apc", "apc-Arab/standard", "vocalize").filter((ex) => ex.template === "vocalize" && kasra(surfaceOf(ex.vocalized)) !== undefined);
    expect(cards.length).toBeGreaterThan(0);
    for (const ex of cards) {
      if (ex.template !== "vocalize") continue;
      const word = surfaceOf(ex.vocalized);
      const written = kasra(word) ?? "";
      expect(gradeVowels(marks, word, written).verdict, `${ex.id}: ${written}`).toBe("CORRECT");
      expect(ex.options.map(surfaceOf), ex.id).not.toContain(written);
    }
  });

  it("a wrong vocalization never touches a long vowel's letter, nor the unmarked letter before a ya or waw; nor drops the kasra under إ", () => {
    const { course } = walked("apc", "apc-Arab/standard");
    const marks = course.profiles.get(course.orthography)?.marks;
    if (marks === undefined) throw new Error("apc: no marks");
    const cards = planned("apc", "apc-Arab/standard", "vocalize");
    expect(cards.length).toBeGreaterThan(0);
    const bare = (g: string): boolean => g === withoutMarks(marks, g);
    for (const ex of cards) {
      if (ex.template !== "vocalize") continue;
      const word = graphemes(surfaceOf(ex.vocalized));
      for (const [i, o] of ex.options.entries()) {
        if (i === ex.answer) continue;
        const option = graphemes(surfaceOf(o));
        for (const [k, g] of word.entries()) {
          const next = word[k + 1];
          // كيف: neither the ya nor the kaf before it changes (كيّفَك, كَيفَك are other words' shapes).
          if (next !== undefined && ["\u064A", "\u0648"].includes(next) && bare(next) && bare(g)) {
            expect(option[k], `${ex.id}: ${surfaceOf(o)}`).toBe(g);
            expect(option[k + 1], `${ex.id}: ${surfaceOf(o)}`).toBe(next);
          }
        }
        // إِمّ and إمّ are the same word: never one offered as wrong beside the other.
        expect(gradeVowels(marks, surfaceOf(ex.vocalized), surfaceOf(o)).verdict, `${ex.id}: ${surfaceOf(o)}`).toBe("WRONG");
      }
    }
    // The person a word's marks say is shown with the sentence's meaning (كيفَك to a man, كيفِك to a woman).
    const personal = cards.filter((ex) => ex.template === "vocalize" && ex.persons !== undefined);
    expect(personal.length).toBeGreaterThan(0);
  });

  it("and Cantonese a word's Jyutping to type: no reading gives the answer before it is given, every tone counting", () => {
    const { course } = walked("yue");
    const grader = createGrader(course);
    const cards = planned("yue", undefined, "transcribe");
    expect(cards.length).toBeGreaterThan(0);
    for (const ex of cards) {
      if (ex.template !== "transcribe") continue;
      expect(hidesOnlyTheAnswer(ex.prompt, ex.word), ex.id).toBe(true);
      expect(ex.prompt.tokens[ex.word]?.kind, ex.id).toBe("lexical");
      expect([ex.reading.lang, ex.orthography], ex.id).toEqual(["yue-Latn-HK-jyutping", "yue-Latn/jyutping"]);
      const reading = surfaceOf(ex.reading);
      expect(gradeExercise(ex, { tag: "text", text: reading.replace(/ /gu, "") }, grader).verdict, ex.id).toBe("CORRECT");
      const tone = gradeExercise(ex, { tag: "text", text: reading.replace(/([1-6])$/u, (d) => String((Number(d) % 6) + 1)) }, grader);
      expect([tone.verdict, tone.notes], ex.id).toEqual(["WRONG", ["reading-tone"]]);
    }
  });

  it("vowels written out: Lebanese in Arabizi is a vocalization too, and only the word's own spelling", () => {
    const { course } = walked("apc", "apc-Arab/standard");
    const ex = planned("apc", "apc-Arab/standard", "vocalize").find((e) => e.template === "vocalize" && e.spelled !== undefined);
    if (ex?.template !== "vocalize" || ex.spelled === undefined) throw new Error("apc: no vocalize card with an Arabizi spelling");
    expect(ex.spelled.orthography).toBe("apc-Latn/arabizi");
    const grader = createGrader(course);
    const spelled = surfaceOf(ex.spelled);
    expect(gradeExercise(ex, { tag: "text", text: spelled }, grader)).toMatchObject({ verdict: "CORRECT", solution: ex.spelled });
    expect(gradeExercise(ex, { tag: "text", text: spelled.toLocaleUpperCase(ex.spelled.lang) }, grader).verdict).toBe("CORRECT");
    // A slip in Arabizi may be a vowel: wrong, never a typo.
    const slip = spelled.replace(/[aeiou]/u, (v) => (v === "a" ? "i" : "a"));
    expect(gradeExercise(ex, { tag: "text", text: slip }, grader).verdict).toBe("WRONG");
    // fa names no orthography that spells its vowels.
    expect(planned("fa", undefined, "vocalize").some((e) => e.template === "vocalize" && e.spelled !== undefined)).toBe(false);
  });

  it("alphabets write their vowels: no such card for uz, and accents that are spelling (es, grc) are not asked for", () => {
    // A sample (the gallery's card) is made wherever any lesson can make one: none, no lesson plans one.
    const cardOf = (id: string, orthography: string | undefined, template: TemplateId): Exercise | undefined => sampleExercise(loadCourse(id, orthography), template, 3);
    expect(cardOf("uz", "uz-Latn/standard", "vocalize")).toBeUndefined();
    expect(cardOf("es", undefined, "vocalize")).toBeUndefined();
    expect(cardOf("grc", undefined, "vocalize")).toBeUndefined();
    expect(cardOf("hbo", undefined, "vocalize")?.template).toBe("vocalize");
    expect(cardOf("uz", "uz-Latn/standard", "transcribe")).toBeUndefined();
    expect(cardOf("fa", undefined, "transcribe")).toBeUndefined();
    expect(cardOf("yue", undefined, "vocalize")).toBeUndefined();
    // And the walks plan them only where the script leaves the vowels out, or has a reading to type (describePlanned).
  });
});

describe("Toki Pona in sitelen pona (ADR 0086)", () => {
  it("asks a logograph's word among words in Latin letters, and never splits a cartouche", () => {
    const { course, sessions } = walked("tok", "tok-Qaap/sitelen-pona");
    const reads = plannedCards(sessions).flatMap(({ ex }) => (ex.template === "char-read" ? [ex] : []));
    expect(reads.length).toBeGreaterThan(0);
    for (const ex of reads) {
      if (ex.template !== "char-read") continue;
      expect(ex.options.every((o) => o.orthography === "tok-Latn/standard"), ex.id).toBe(true);
      // In its sentence (ADR 0098): the word asked about is one whole token, a cartouche included.
      expect(ex.word === undefined ? undefined : ex.prompt.tokens[ex.word]?.kind, ex.id).toBe("lexical");
      if (ex.word !== undefined) expect(hidesOnlyTheAnswer(ex.prompt, ex.word), ex.id).toBe(true);
    }
    for (const s of course.units.flatMap((u) => u.sentences)) {
      for (const t of s.forms[course.orthography]?.text.tokens ?? []) {
        if (t.kind === "lexical" && t.surface.startsWith("\u{F1990}")) expect(t.surface.endsWith("\u{F1991}")).toBe(true);
      }
    }
  });
});
