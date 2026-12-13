/**
 * A checkpoint (a gate, ADR 0173): a sentence the learner has never seen, written from its meaning or
 * understood, with no help, and feedback that shows no answer. Only Chaghatay has a gate pool, so the
 * stories show it whatever the toolbar's target: right to left, in Nastaliq, under every UI locale.
 */
import { createGrader, gateHint, gateSentences, gradeExercise, makeGate, start, step, type CourseView, type Draft, type Exercise, type GateProduce, type GateUnderstand, type Grader, type PlayerState } from "@nabu/core/lesson";
import { surfaceOf } from "@nabu/core/text";
import { courseName } from "@nabu/i18n";
import type { LexemeId } from "@nabu/schema";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useMemo, type JSX } from "react";
import { BUNDLES } from "../demo/bundles.ts";
import { useTranslator } from "../context.tsx";
import { fetchCourse, type LoadedCourse } from "./load.ts";
import { LessonPlayer } from "./LessonPlayer.tsx";

type Screen = "produce" | "produce-hint" | "understand" | "passed" | "missed";

/**
 * The first production gate on a test with a host and a second host of the same target (for the hint), or
 * the first understanding gate: the pool's first, so the story is the same on every build that keeps it.
 */
const gateFor = (course: CourseView, screen: Screen): GateProduce | GateUnderstand | undefined => {
  const pool = gateSentences(course);
  if (screen === "understand") {
    for (const { sentence } of pool) for (const test of sentence.tests ?? []) {
      const card = makeGate(course, sentence, test, "understanding");
      if (card !== undefined) return card;
    }
    return undefined;
  }
  for (const { sentence } of pool)
    for (const test of sentence.tests ?? []) {
      if (screen === "produce-hint") {
        if (test.host === undefined) continue;
        const like = pool.flatMap(({ sentence: s }) => (s.tests ?? []).filter((t) => t.target === test.target && t.host !== undefined && t.host !== test.host).map((t) => t.host as LexemeId))[0];
        const hint = like === undefined ? undefined : gateHint(course, sentence, test, like);
        if (hint === undefined) continue;
        const card = makeGate(course, sentence, test, "production", hint);
        if (card !== undefined) return card;
        continue;
      }
      const card = makeGate(course, sentence, test, "production");
      if (card !== undefined) return card;
    }
  return undefined;
};

/** What a screen typed: nothing yet, the sentence itself (passed), or a word short of it (missed). */
const draftFor = (screen: Screen, ex: Exercise): Draft | undefined => {
  if (ex.template !== "gate-produce") return undefined;
  if (screen === "passed") return { tag: "text", text: surfaceOf(ex.canonical) };
  if (screen === "missed") {
    const words = surfaceOf(ex.canonical).split(" ");
    return { tag: "text", text: words.slice(0, Math.max(1, words.length - 1)).join(" ") };
  }
  return undefined;
};

const stateFor = (screen: Screen, ex: Exercise, grader: Grader): PlayerState => {
  const [presenting] = start("story", [ex]);
  const [answering] = step(presenting, { tag: "ready" });
  const draft = draftFor(screen, ex);
  if (draft === undefined) return answering;
  const [drafted] = step(answering, { tag: "input", draft });
  const [checking] = step(drafted, { tag: "submit" });
  if (checking.tag !== "checking") return drafted;
  return step(checking, { tag: "graded", outcome: gradeExercise(ex, checking.response, grader) })[0];
};

const Card = ({ loaded, screen }: { loaded: LoadedCourse; screen: Screen }): JSX.Element => {
  const t = useTranslator();
  const { course, imageUrl } = loaded;
  const grader = useMemo(() => createGrader(course), [course]);
  const ex = useMemo(() => gateFor(course, screen === "passed" || screen === "missed" ? "produce" : screen), [course, screen]);
  const initialState = useMemo(() => (ex === undefined ? undefined : stateFor(screen, ex, grader)), [screen, ex, grader]);
  if (ex === undefined || initialState === undefined) return <p data-no-gate="">{t.format("debug.cards.none")}</p>;
  return (
    <LessonPlayer
      key={`${course.id}:${screen}`}
      course={course}
      lessonId="story"
      exercises={[ex]}
      grader={grader}
      imageUrl={imageUrl}
      language={courseName(t, course)}
      sound={false}
      initialState={initialState}
    />
  );
};

const meta = {
  title: "Player/Gate",
  loaders: [async () => ({ course: await fetchCourse(BUNDLES, "chg", "chg-Arab/standard") })],
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const story = (screen: Screen): Story => ({
  render: (_args, { loaded }) => <Card loaded={loaded["course"] as LoadedCourse} screen={screen} />,
});

/** A sentence to write from its meaning: the Checkpoint tag, the meaning, and the field; no audio, no word taps. */
export const Produce: Story = story("produce");
/** The same, tried again after a miss: a word the learner knows that works the same way. */
export const ProduceHint: Story = story("produce-hint");
/** A sentence to understand: typed in the learner's language. */
export const Understand: Story = story("understand");
/** Passed: what it tested, and where that applies; never the answer. */
export const Passed: Story = story("passed");
/** Missed: what it tested, and that it comes back with another sentence; never the answer. */
export const Missed: Story = story("missed");
