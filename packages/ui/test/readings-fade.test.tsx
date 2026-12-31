/**
 * Readings on new words only (ADR 0131): a reading layer that fades (`fade: by-facet`) shows over the
 * words whose reading the learner has yet to show on a reading card, and leaves the others bare, in
 * a lesson or story that shows readings so. Cantonese and Chaghatay start that way.
 */
import { allSentences, createGrader, sampleExercise, seededRng, start, step, type Exercise, type Outcome, type Response } from "@nabu/core/lesson";
import { readProfile } from "@nabu/core/read-profile";
import { allStories, startStory, storyScript } from "@nabu/core/story";
import type { OrthographyProfile, SchemeId, TaggedText } from "@nabu/schema";
import type { JSX } from "react";
import { describe, expect, it } from "vitest";
import { DEMO_ORTHOGRAPHIES } from "../src/demo/profiles.ts";
import { ChoiceWords, FadeReadings, WordStatusProvider } from "../src/marks.tsx";
import { useDisplay, type DisplayChoice } from "../src/player/Display.tsx";
import { Feedback } from "../src/player/Feedback.tsx";
import { GlossContent, useGlosses } from "../src/player/Gloss.tsx";
import { LessonPlayer } from "../src/player/LessonPlayer.tsx";
import { defaultReadingWords, defaultRuby, ReadingsControl, useReadings } from "../src/player/Readings.tsx";
import { ReadingsToggle, useToggles } from "../src/player/Shell.tsx";
import { StoryReader } from "../src/story/StoryReader.tsx";
import { T } from "../src/T.tsx";
import { loadCourse } from "./course.ts";
import { render } from "./render.tsx";

const JYUTPING = "jyutping" as SchemeId;
const ORTH = "yue-Hant-HK/standard";
const yue = DEMO_ORTHOGRAPHIES.get(ORTH);
const lzh = DEMO_ORTHOGRAPHIES.get("lzh-Hant/standard");
const chg = readProfile("chg-Arab/standard");
const course = loadCourse("yue");

const word = (surface: string, jyutping: string, lexeme: string): TaggedText["tokens"][number] => {
  const syllables = jyutping.split(" ");
  return { surface, kind: "lexical", lexemes: [{ lexeme: `lexeme:${lexeme}` }], readings: { [JYUTPING]: jyutping }, ruby: { [JYUTPING]: [...surface].map((base, i) => ({ base, text: syllables[i] ?? "" })) } };
};
const sentence = (orthography: string): TaggedText => ({
  lang: "yue-Hant-HK" as TaggedText["lang"],
  orthography: orthography as TaggedText["orthography"],
  tokens: [word("我", "ngo5", "ngo"), word("嘅", "ge3", "ge"), word("書", "syu1", "syu"), { surface: "？", kind: "punct" }],
});
const text = sentence(ORTH);
/** The learner has read 書 right on a reading card. */
const shown: ReadonlySet<string> = new Set(["lexeme:syu"]);
/** Each reading's text, boxed (an ink-lifted script's: <T>'s `.reading`) or not. */
const rts = (html: string): readonly string[] => [...html.matchAll(/<rt[^>]*>(?:<span[^>]*>)?([^<]*)(?:<\/span>)?<\/rt>/gu)].map((m) => m[1] as string);
const inSession = (fade: boolean, node: JSX.Element, open = false): JSX.Element => (
  <WordStatusProvider course={course} known={undefined} readings={shown}>
    <FadeReadings on={fade} open={open}>
      {node}
    </FadeReadings>
  </WordStatusProvider>
);

describe("readings before the learner chooses (ADR 0131)", () => {
  it("show over new words only in Cantonese and Chaghatay, every word where a layer does not fade", () => {
    expect(defaultReadingWords(yue)).toBe("new");
    expect(defaultReadingWords(chg)).toBe("new");
    expect(defaultReadingWords(lzh)).toBe("all");
    // On for new words is on: the layer shows until the learner turns it off.
    expect(defaultRuby(yue)).toBe("jyutping");
    expect(defaultRuby(chg)).toBe("schluessel");
    expect(defaultRuby(lzh)).toBe(false);
  });

  const Control = ({ chosen }: { readonly chosen?: SchemeId | false }): JSX.Element => {
    const readings = useReadings(yue, chosen);
    const display = useDisplay(yue, "wordbank", undefined, undefined, undefined);
    return <ReadingsControl readings={readings} words={{ shown: display.readings, choose: display.setReadings }} />;
  };

  it("are a choice for a layer that fades: All words, New words, Unwritten (its scheme says what is), On demand, Off, under its name", () => {
    const html = render(<Control />);
    expect([...html.matchAll(/data-reading="([^"]+)"/gu)].map((m) => m[1])).toEqual(["all", "new", "open", "peek", "off"]);
    for (const label of ["Jyutping", "All words", "New words", "Unwritten", "On demand", "Off"]) expect(html).toContain(label);
    expect(html).toContain('data-readings-shown="new"');
    expect(html).not.toContain('role="switch"');
    expect(render(<Control chosen={false} />)).toContain('data-readings-shown="off"');
  });
});

describe("on-demand readings (peek mode)", () => {
  const mr = readProfile("mr-Deva/standard");
  const yueLatn = readProfile("yue-Latn/jyutping");
  const MR_SCHEME = "marathi-transcription" as SchemeId;

  const ControlFor = ({
    profile,
    chosen,
    display,
  }: {
    readonly profile: OrthographyProfile | undefined;
    readonly chosen?: SchemeId | false;
    readonly display?: DisplayChoice;
  }): JSX.Element => {
    const readings = useReadings(profile, chosen);
    const disp = useDisplay(profile, "wordbank", undefined, display, undefined);
    return <ReadingsControl readings={readings} words={{ shown: disp.readings, choose: disp.setReadings }} />;
  };

  it("offers On demand for Marathi, multi-layer profiles (Classical Chinese), and non-fading ruby layers (Jyutping characters)", () => {
    const mrHtml = render(<ControlFor profile={mr} chosen={MR_SCHEME} display={{ readings: "peek" }} />);
    expect([...mrHtml.matchAll(/data-reading="([^"]+)"/gu)].map((m) => m[1])).toEqual(["all", "new", "peek", "off"]);
    expect(mrHtml).toContain("On demand");
    expect(mrHtml).toContain('data-readings-shown="peek"');

    const lzhHtml = render(<ControlFor profile={lzh} chosen={"pinyin" as SchemeId} display={{ readings: "peek" }} />);
    expect([...lzhHtml.matchAll(/data-reading-words-choice="([^"]+)"/gu)].map((m) => m[1])).toEqual(["all", "new", "open", "peek"]);
    expect(lzhHtml).toContain('data-reading-words="peek"');

    const yueLatnHtml = render(<ControlFor profile={yueLatn} chosen={"characters" as SchemeId} display={{ readings: "peek" }} />);
    expect([...yueLatnHtml.matchAll(/data-reading="([^"]+)"/gu)].map((m) => m[1])).toEqual(["all", "peek", "off"]);
    expect(yueLatnHtml).toContain('data-readings-shown="peek"');
  });

  it("shows the quick header toggle in Marathi lessons only in On demand mode, starting with readings hidden", () => {
    const mrCourse = loadCourse("mr", "mr-Deva/standard");
    const ex = sampleExercise(mrCourse, "choose-translation", 7);
    if (ex === undefined) throw new Error("mr has a choose-translation card");
    const [answering] = step(start("lesson", [ex])[0], { tag: "ready" });
    const play = (extra: { reading?: SchemeId | false; display?: DisplayChoice }): string =>
      render(
        <LessonPlayer
          course={mrCourse}
          lessonId="lesson"
          exercises={[ex]}
          grader={createGrader(mrCourse)}
          imageUrl={(p) => p}
          language="Marathi"
          initialState={answering}
          {...extra}
        />,
      );

    // Default (off): no quick toggle, no ruby.
    const offHtml = play({});
    expect(offHtml).not.toContain('data-action="readings-peek"');
    expect(rts(offHtml)).toEqual([]);

    // All words: no quick toggle, ruby shown.
    const allHtml = play({ reading: MR_SCHEME, display: { readings: "all" } });
    expect(allHtml).not.toContain('data-action="readings-peek"');
    expect(rts(allHtml).length).toBeGreaterThan(0);

    // On demand: quick toggle appears in header, readings start hidden on the card.
    const peekHtml = play({ reading: MR_SCHEME, display: { readings: "peek" } });
    expect(peekHtml).toContain('data-action="readings-peek"');
    expect(peekHtml).toContain('data-readings-peek="off"');
    expect(peekHtml).toContain('aria-label="Show \u2068Transcription\u2069"');
    expect(rts(peekHtml)).toEqual([]);
  });

  it("shows the quick header toggle in stories in On demand mode, starting with readings hidden", () => {
    const mrCourse = loadCourse("mr", "mr-Deva/standard");
    const [story] = allStories(mrCourse);
    if (story === undefined) throw new Error("mr has a story");
    const script = storyScript(mrCourse, story, seededRng(7));
    const html = render(
      <StoryReader
        course={mrCourse}
        script={script}
        grader={createGrader(mrCourse)}
        imageUrl={(p) => p}
        language="Marathi"
        initialState={startStory(script)[0]}
        sound={false}
        reading={MR_SCHEME}
        display={{ readings: "peek" }}
      />,
    );
    expect(html).toContain('data-action="readings-peek"');
    expect(html).toContain('data-readings-peek="off"');
    expect(rts(html)).toEqual([]);
  });

  it("renders ReadingsToggle with its on/off icons and scheme label", () => {
    const off = render(<ReadingsToggle on={false} onChange={() => undefined} scheme={MR_SCHEME} />);
    expect(off).toContain('data-action="readings-peek"');
    expect(off).toContain('data-readings-peek="off"');
    expect(off).toContain('data-icon="readings-off"');
    expect(off).toContain('aria-label="Show \u2068Transcription\u2069"');

    const on = render(<ReadingsToggle on onChange={() => undefined} scheme={JYUTPING} />);
    expect(on).toContain('data-readings-peek="on"');
    expect(on).toContain('data-icon="readings-on"');
    expect(on).toContain('aria-label="Show \u2068Jyutping\u2069"');
  });

  it("disables fading and hides readings until peeked in useToggles", () => {
    const Probe = ({ reading, display }: { readonly reading?: SchemeId | false; readonly display?: DisplayChoice }): JSX.Element => {
      const t = useToggles(yue, "wordbank", { reading, display });
      return (
        <output
          data-peekable={String(t.peekable)}
          data-fade={String(t.fade)}
          data-open={String(t.open)}
          data-ruby={String(t.rubyAt("0:c1"))}
          data-gloss={String(t.glossRuby)}
        />
      );
    };
    const html = render(<Probe reading={JYUTPING} display={{ readings: "peek" }} />);
    expect(html).toContain('data-peekable="true"');
    expect(html).toContain('data-fade="false"');
    expect(html).toContain('data-open="false"');
    expect(html).toContain('data-ruby="false"');
    expect(html).toContain('data-gloss="jyutping"');

    // Turning readings off disables peekable even if display.readings was "peek".
    const off = render(<Probe reading={false} display={{ readings: "peek" }} />);
    expect(off).toContain('data-peekable="false"');
    expect(off).toContain('data-ruby="false"');
  });
});

describe("a choice's words, alike (ADR 0132)", () => {
  const option = (surface: string, jyutping: string, lexeme: string): TaggedText => ({ ...text, tokens: [word(surface, jyutping, lexeme)] });
  const known = option("書", "syu1", "syu");
  const fresh = option("我", "ngo5", "ngo");
  const choice = (options: readonly TaggedText[], open = false): JSX.Element =>
    inSession(
      true,
      <ChoiceWords texts={options}>
        {options.map((o, i) => (
          <T key={i} text={o} ruby={JYUTPING} />
        ))}
      </ChoiceWords>,
      open,
    );

  it("keep every option's reading where one of them is new, so the new word does not stand out", () => {
    expect(rts(render(choice([known, fresh])))).toEqual(["syu1", "ngo5"]);
    // Outside a choice, the word read before goes bare.
    expect(rts(render(inSession(true, <T text={known} ruby={JYUTPING} />)))).toEqual([]);
  });

  it("leave every option bare, or with only what the script leaves unwritten, where all were read before", () => {
    const again = option("書", "syu1", "syu");
    expect(rts(render(choice([known, again])))).toEqual([]);
    expect(rts(render(choice([known, again], true)))).toEqual(["\u00B71", "\u00B71"]);
  });
});

describe("readings on new words only (ADR 0131)", () => {
  it("leave off the readings the learner has shown, in a session that fades them", () => {
    expect(rts(render(inSession(true, <T text={text} ruby={JYUTPING} />)))).toEqual(["ngo5", "ge3"]);
  });

  it("keep only what the script leaves unwritten over the words read before, where the learner chose so (ADR 0141)", () => {
    const html = render(inSession(true, <T text={text} ruby={JYUTPING} />, true));
    // 書 syu1, read before: its tone alone, the rest a dot.
    expect(rts(html)).toEqual(["ngo5", "ge3", "\u00B71"]);
    expect([...html.matchAll(/data-open-letters/gu)]).toHaveLength(1);
  });

  it("keep every reading over all words, outside a session, in another orthography, and in a tapped word's gloss", () => {
    expect(rts(render(inSession(false, <T text={text} ruby={JYUTPING} />)))).toEqual(["ngo5", "ge3", "syu1"]);
    expect(rts(render(<T text={text} ruby={JYUTPING} />))).toEqual(["ngo5", "ge3", "syu1"]);
    // The words shown are the course orthography's: the same word in another one keeps its reading.
    expect(rts(render(inSession(true, <T text={sentence("yue-Latn/jyutping")} ruby={JYUTPING} />)))).toEqual(["ngo5", "ge3", "syu1"]);
    // The gloss dialog turns fading off again inside a session (where a faded reading is looked up).
    expect(rts(render(inSession(true, <FadeReadings on={false}>{<T text={text} ruby={JYUTPING} />}</FadeReadings>)))).toEqual(["ngo5", "ge3", "syu1"]);
  });

  it("keep the reading of a word marked as wrong: the word feedback corrects shows it, as the rest of the sentence does", () => {
    expect(rts(render(inSession(true, <T text={text} ruby={JYUTPING} highlight={[2]} />)))).toEqual(["ngo5", "ge3", "syu1"]);
    // Only the marked word: another shown reading still fades.
    const shownToo = new Set(["lexeme:syu", "lexeme:ngo"]);
    const html = render(
      <WordStatusProvider course={course} known={undefined} readings={shownToo}>
        <FadeReadings on>
          <T text={text} ruby={JYUTPING} highlight={[2]} />
        </FadeReadings>
      </WordStatusProvider>,
    );
    expect(rts(html)).toEqual(["ge3", "syu1"]);
    // In feedback: 書 slipped (a typo), so the solution marks it, with its reading.
    const ex = { template: "translate-type", orthography: ORTH } as unknown as Exercise;
    const outcome: Outcome = {
      verdict: "CORRECT_WITH_TYPO",
      notes: [],
      solution: text,
      closestIsSolution: true,
      alignment: [
        { op: "match", expected: "我", actual: "我", kind: "exact" },
        { op: "match", expected: "嘅", actual: "嘅", kind: "exact" },
        { op: "substitute", expected: "書", actual: "樹" },
      ],
    };
    const feedback = render(inSession(true, <Feedback ex={ex} outcome={outcome} response={{ tag: "text", text: "我嘅樹？" }} course={course} ruby={JYUTPING} marks="show" />));
    const solution = feedback.slice(feedback.indexOf("data-solution"), feedback.indexOf("data-answer-diff"));
    expect(solution).toContain('data-highlight="true"');
    expect(rts(solution)).toEqual(["ngo5", "ge3", "syu1"]);
  });

  it("keep the reading of a tapped word: tapping is how a faded reading is looked up", () => {
    const tapped = (pressed: number | undefined, ruby: SchemeId | false = JYUTPING): readonly string[] =>
      rts(render(inSession(true, <T text={text} ruby={ruby} onTokenPress={() => undefined} pressed={pressed} />)));
    expect(tapped(undefined)).toEqual(["ngo5", "ge3"]);
    expect(tapped(2)).toEqual(["ngo5", "ge3", "syu1"]);
    // Another word tapped: 書 fades again.
    expect(tapped(0)).toEqual(["ngo5", "ge3"]);
    // A card that shows no reading (one asking for it) shows none for a tap either.
    expect(tapped(2, false)).toEqual([]);
  });

  it("show a right typed answer again only where a word of it still has its reading", () => {
    const ex = { template: "translate-type", orthography: ORTH } as unknown as Exercise;
    const typed: Response = { tag: "text", text: "我嘅書？" };
    const right = (solution: TaggedText): Outcome => ({ verdict: "CORRECT", notes: [], solution, closestIsSolution: true });
    const feedback = (solution: TaggedText): string => render(inSession(true, <Feedback ex={ex} outcome={right(solution)} response={typed} course={course} ruby={JYUTPING} marks="show" />));
    const html = feedback(text);
    expect(html).toContain("data-solution");
    expect(rts(html)).toEqual(["ngo5", "ge3"]);
    // Every reading shown: the sentence again would say nothing the field does not.
    expect(feedback({ ...text, tokens: [word("書", "syu1", "syu"), { surface: "？", kind: "punct" }] })).not.toContain("data-solution");
  });
});

describe("a tapped word's gloss always shows its reading (ADR 0131 amendment)", () => {
  const SCHLUESSEL = "schluessel" as SchemeId;
  const chgCourse = loadCourse("chg");
  const sentence = allSentences(chgCourse)
    .map((s) => s.forms["chg-Arab/standard"]?.text)
    .find((t) => t?.tokens.some((k) => k.surface === "اشلیغی"));
  if (sentence === undefined) throw new Error("no اشلیغی sentence");
  const tap = { text: sentence, token: sentence.tokens.findIndex((k) => k.surface === "اشلیغی") };
  const Panel = ({ ruby }: { readonly ruby: SchemeId | false }): JSX.Element => {
    const glosses = useGlosses(chgCourse, tap);
    return <GlossContent course={chgCourse} tap={tap} glosses={glosses} ruby={ruby} marks="show" onClose={() => undefined} />;
  };
  const panel = (ruby: SchemeId | false): string =>
    render(
      <WordStatusProvider course={chgCourse} known={undefined} readings={new Set(["lexeme:ashligh", "lexeme:poss3"])}>
        <FadeReadings on>
          <Panel ruby={ruby} />
        </FadeReadings>
      </WordStatusProvider>,
    );

  it("heads a word glossed by its parts with the word and its reading, then each part with its own", () => {
    const html = panel(SCHLUESSEL);
    expect(html).toContain("data-gloss-word");
    // ašliǧi over the word, ašliǧ over its stem (spelled as its dictionary form); the suffix has none. Then the word's
    // parts (ADR 0159: the stem as the course writes it, readings and all, and what is merged with it).
    expect(html.indexOf("data-gloss-parts")).toBeGreaterThan(html.indexOf("data-gloss-id"));
    expect(rts(html.slice(0, html.indexOf("data-gloss-parts")))).toEqual(["ašliǧi", "ašliǧ"]);
    expect(html.indexOf("data-gloss-word")).toBeLessThan(html.indexOf("data-gloss-id"));
    // Then the stem's forms, each written as the course writes it, readings and all (ADR 0157).
    const forms = html.slice(html.indexOf("data-gloss-forms"));
    expect(rts(forms)).toContain("ašliǧi");
    expect(forms).toContain('data-current=""');
  });

  it("heads a word an entry glosses whole with the word too (the dialog's title, ADR 0157), and the entry has the reading", () => {
    const whole = { text: sentence, token: sentence.tokens.findIndex((k) => k.kind === "lexical" && (k.lexemes?.length ?? 0) === 1) };
    const Whole = (): JSX.Element => <GlossContent course={chgCourse} tap={whole} glosses={useGlosses(chgCourse, whole)} ruby={SCHLUESSEL} marks="show" onClose={() => undefined} />;
    const html = render(<Whole />);
    expect(html).toContain("data-gloss-word");
    const reading = sentence.tokens[whole.token]?.readings?.[SCHLUESSEL];
    expect(reading).toBeDefined();
    expect(rts(html)[0]).toBe(reading);
    expect(rts(html).length).toBeGreaterThan(1);
  });

  it("shows the only layer, or the first of several, with readings off", () => {
    const Gloss = ({ profile }: { readonly profile: OrthographyProfile | undefined }): JSX.Element => <span data-gloss-ruby={String(useToggles(profile, "reading", { reading: false }).glossRuby)} />;
    expect(render(<Gloss profile={chg} />)).toContain('data-gloss-ruby="schluessel"');
    expect(render(<Gloss profile={lzh} />)).toContain('data-gloss-ruby="pinyin"');
  });
});
