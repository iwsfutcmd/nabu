/**
 * The lesson player (gameplan §11.5): header (quit, progress, the display menu and
 * sound), the current exercise's view, feedback and the footer. The shell is
 * usePlayer(); this component only renders state and turns clicks and keys
 * into PlayerEvents.
 *
 * Three language contexts (§11.2): the chrome follows the UI locale, prompts and
 * answers follow their own TaggedText, and answer regions take the target
 * script's direction, never the UI's.
 */
import type { Verdict } from "@nabu/core";
import {
  cameBack,
  countsAs,
  draftOf,
  emptyDraft,
  isCorrect,
  LISTENING,
  missedOf,
  progressOf,
  responseOf,
  SPEAKING,
  TEMPLATES,
  type AdaptiveTest,
  type CourseView,
  type Effect,
  type Beside,
  type Exercise,
  type Grader,
  type LessonEvent,
  type Missed,
  type Outcome,
  type PlayerState,
  type Response,
  type Session,
  type SessionSummary,
} from "@nabu/core/lesson";
import type { OrthographyProfile, SchemeId } from "@nabu/schema";
import { useEffect, useId, useMemo, useRef, useState, type JSX, type ReactNode } from "react";
import { Button, Link } from "react-aria-components";
import type { MessageId } from "@nabu/i18n";
import { CourseUiProvider, useTranslator } from "../context.tsx";
import { ArrowForwardIcon, SettingsIcon } from "../icons.tsx";
import { FadeReadings, HomographsProvider, WordStatusProvider } from "../marks.tsx";
import type { DisplayChoice } from "./Display.tsx";
import { Feedback } from "./Feedback.tsx";
import { GateFeedback } from "./GateFeedback.tsx";
import { GlossDialog, useGlosses, useOtherReadings, type WordTap } from "./Gloss.tsx";
import { DebugCard } from "./DebugCard.tsx";
import { lookupIsHint, withHint } from "./hints.ts";
import { besideOf, NewWordsAnswered, NewWordsTag, newOnCard, taughtIn, withBeside } from "./NewWords.tsx";
import { SessionEnd, type NextStep, type SessionProgress } from "./SessionEnd.tsx";
import styles from "./Player.module.css";
import { focusInReach, useActionsInReach, type Shortcuts, type WritingMode } from "./shared.ts";
import { HeaderToggles, QuitDialog, SessionHeader, usePlayerKeys, useQuitRequest, useToggles, type QuitCopy, type Toggles } from "./Shell.tsx";
import { SpeechProvider, type SpeechServices } from "./speech.tsx";
import { usePlayer } from "./usePlayer.ts";
import { ExerciseView, formatInstruction } from "./ExerciseView.tsx";

export interface LessonPlayerProps {
  readonly course: CourseView;
  readonly lessonId: string;
  readonly exercises: readonly Exercise[];
  readonly grader: Grader;
  /** Maps a bundle path (images/…) to a URL. */
  readonly imageUrl: (path: string) => string;
  /** The course name, for instructions ("Write this in Persian"). */
  readonly language: string;
  readonly onEvent?: (event: LessonEvent) => void;
  readonly onExit?: () => void;
  /**
   * Sound as the lesson opens (the learner's choice on this device; default on). Off, nothing plays by
   * itself: no feedback tones, no clip said on its own. The play buttons still work (P6).
   */
  readonly sound?: boolean;
  /** The learner switched sound on or off in the lesson's header: the app keeps the choice. */
  readonly onSoundChange?: ((on: boolean) => void) | undefined;
  /**
   * False while the learner is on a listening break ("Can't listen now" in an earlier session): no clip
   * plays by itself then either, as after "Can't listen now" in this lesson (P6).
   */
  readonly listening?: boolean | undefined;
  /** Initial writing mode for target prompts and word banks (vertical where allowed). */
  readonly writingMode?: WritingMode;
  /** For stories and tests: start from this state instead of the lesson's first exercise. */
  readonly initialState?: PlayerState;
  /** XP this session earned so far, shown when it ends (the app computes it from the event log). */
  readonly xpEarned?: number | undefined;
  /** How the session moved the learner's progress, shown when it ends (the app works it out from the log, P9). */
  readonly progress?: SessionProgress | undefined;
  /** Where to go next, as the course page's Continue has it (ADR 0105): offered when the session ends. */
  readonly next?: NextStep | undefined;
  /** Missed exercises come back at the end (default); off for a placement test. */
  readonly retries?: boolean | undefined;
  /** An adaptive test (the placement test, ADR 0077): what comes next depends on the answers. */
  readonly adaptive?: AdaptiveTest | undefined;
  /**
   * The learner pressed "Can't listen now": the app leaves listening out of the sessions of the next
   * hour. With it, the player says so when it happens (P13); without it, only this lesson drops them.
   */
  readonly onCantListen?: (() => void) | undefined;
  /** The learner pressed "Can't speak now": the app leaves speaking out of the next hour's sessions. */
  readonly onCantSpeak?: (() => void) | undefined;
  /**
   * More under the feedback for an answer (Phase 8: report it, a second check, an explanation).
   * The app supplies it; the player only places it, outside the live region. `revise` takes a
   * claim's or the judge's verdict on the answer into the session (ADR 0113), even after Continue.
   */
  readonly feedbackExtra?: ((ex: Exercise, outcome: Outcome, response: Response | null, revise: (verdict: Verdict) => void) => ReactNode) | undefined;
  /**
   * More under each card the end of the session lists as missed (M10): the app's AI help for it (an
   * explanation asked for in its feedback, kept, or one to ask for). The player only places it.
   */
  readonly missedExtra?: ((missed: Missed) => ReactNode) | undefined;
  /**
   * The exercises whose answers a language model accepted on a second check in this session (M10):
   * the end of the session lists them, said to be a model's, also where it answered after Continue.
   */
  readonly judged?: ReadonlySet<string> | undefined;
  /**
   * Whether the judge may still accept an answer (asked, or to be asked, and not answered no: ADR
   * 0148): its feedback holds back the labels lexical, grammatical, scope and order until it has.
   */
  readonly judging?: ((ex: Exercise, outcome: Outcome) => boolean) | undefined;
  /** What can score speech (Phase 9): the device's calibration, and the server when the app has one. */
  readonly speech?: SpeechServices | undefined;
  /** Debug mode: label each card with its kind (template id), to test every kind of card. */
  readonly debug?: boolean | undefined;
  /** Debug mode: a link that opens the card on screen again, exactly (the app's; it carries the card). */
  readonly cardLink?: ((ex: Exercise) => Promise<string>) | undefined;
  /** Debug mode: a link to a lexeme's entry on the course's Data page (the app's), shown under each glossary entry. */
  readonly glossLink?: ((id: string) => string) | undefined;
  /** What kind of session this is, for what quitting it says (P8): a lesson (default), practice or the placement test. */
  readonly mode?: SessionKind | undefined;
  /**
   * A lesson the learner finished before (ADR 0107: a replay pays its answers only): quitting it
   * loses nothing more, and its dialog says so (D13).
   */
  readonly replay?: boolean | undefined;
  /** The reading layer the learner chose before (false: none), which the app keeps (ADR 0071). */
  readonly reading?: SchemeId | false | undefined;
  /**
   * The words whose reading the learner has shown (core `readingsShown`, ADR 0131): where readings
   * show on new words only, these go without.
   */
  readonly readingsShown?: ReadonlySet<string> | undefined;
  /** The learner chose a reading layer, or none. */
  readonly onReadingChange?: ((scheme: SchemeId | false) => void) | undefined;
  /** A session picked up again after a reload (core `resume`, S3): where it stands, and what reopens it. */
  readonly resumed?: readonly [PlayerState, readonly Effect[]] | undefined;
  /**
   * The app bumps this to ask, as the quit button does, whether to quit (S3: Back, or the phone's
   * back button, in the middle of a lesson). Ignored once the lesson is over.
   */
  readonly quitRequest?: number | undefined;
  /** What the quit dialog says, where quitting means something else (stopping a placement test, S5). */
  readonly quitCopy?: QuitCopy | undefined;
  /** What the end screen says above its XP and Continue, in place of the score (a placement test's result, S5). */
  readonly summary?: ((summary: SessionSummary) => ReactNode) | undefined;
  /**
   * Vowel marks and vertical text as the learner chose them for this course (P12), which the app
   * keeps; where they have not chosen, the profile's defaults.
   */
  readonly display?: DisplayChoice | undefined;
  /** The learner chose vowel marks or vertical text: the app keeps the choice for the course. */
  readonly onDisplayChange?: ((choice: DisplayChoice) => void) | undefined;
  /**
   * The words (lexeme ids) the learner knows (ADR 0100), for vowel marks on new words only (P12).
   * Without it every word counts as new.
   */
  readonly known?: ReadonlySet<string> | undefined;
  /** For Storybook and tests: the display menu starts open. */
  readonly displayOpen?: boolean | undefined;
  /**
   * The app's preferences screen (S8): a link in the header. Following it leaves the lesson, which the
   * app picks up again where it was when the learner comes back (ADR 0108).
   */
  readonly preferences?: string | undefined;
}

/** A session's kind, as the app plans it. */
export type SessionKind = "lesson" | "review" | "mistakes" | "placement" | "script";

/**
 * The answers of a session a language model accepted on a second check (M10), in the order they
 * were given: each with its card and what the learner answered, as the end of the session lists them.
 */
const acceptedOf = (session: Pick<Session, "results" | "queue">, judged: ReadonlySet<string> | undefined): readonly Missed[] =>
  judged === undefined || judged.size === 0
    ? []
    : session.results.flatMap((r) => {
        const ex = judged.has(r.exercise) ? session.queue.find((e) => e.id === r.exercise) : undefined;
        return ex === undefined ? [] : [{ ex, verdict: r.verdict, ...(r.response === undefined ? {} : { response: r.response }) }];
      });

/** The end of a session, by kind (S15): a review or a placement test is no lesson. */
const FINISHED: Readonly<Record<SessionKind, MessageId>> = {
  lesson: "player.finished.title",
  review: "player.finished.title.review",
  mistakes: "player.finished.title.mistakes",
  script: "player.finished.title.mistakes",
  placement: "player.finished.title.placement",
};

/**
 * What quitting a session asks, and says it keeps, by kind (P8). A placement test says what the app
 * gives it to say (`quitCopy`, S5: stopping part-way places by the answers so far); without that, as
 * practice does.
 */
const QUIT: Readonly<Record<SessionKind, { readonly title: MessageId; readonly kept: MessageId }>> = {
  lesson: { title: "player.quit.title", kept: "player.quit.kept" },
  review: { title: "player.quit.title.practice", kept: "player.quit.kept.practice" },
  mistakes: { title: "player.quit.title.practice", kept: "player.quit.kept.practice" },
  script: { title: "player.quit.title.practice", kept: "player.quit.kept.practice" },
  placement: { title: "player.quit.title.practice", kept: "player.quit.kept.practice" },
};

/** The lesson's toggles, and readings faded inside it where the learner shows them on new words only (ADR 0131). */
const PlayerBody = (props: LessonPlayerProps & { readonly profile: OrthographyProfile | undefined }): JSX.Element => {
  // Sound, the reading layer, vowel marks and vertical text: the learner's choices for the course,
  // else the profile's (P6, P12; vertical text in word banks and prompts).
  const toggles = useToggles(props.profile, "wordbank", props);
  // Homographs marked in the reading shown, else the first (ADR 0140); words read before keep what
  // the script leaves unwritten where the learner chose so (ADR 0141).
  return (
    <HomographsProvider course={props.course} scheme={toggles.glossRuby}>
      <FadeReadings on={toggles.fade} open={toggles.open}>
        <PlayerView {...props} toggles={toggles} />
      </FadeReadings>
    </HomographsProvider>
  );
};

const PlayerView = (props: LessonPlayerProps & { readonly profile: OrthographyProfile | undefined; readonly toggles: Toggles }): JSX.Element => {
  const { course, exercises, grader, lessonId, imageUrl, language, onEvent, onExit, profile, xpEarned, retries, adaptive, onCantListen, onCantSpeak, toggles } = props;
  const t = useTranslator();
  const kind = props.mode ?? "lesson";
  // What quitting says: a lesson done before loses nothing by it (D13).
  const quit = props.replay === true && kind === "lesson" ? { title: QUIT.lesson.title, kept: "player.quit.kept.replay" as const } : QUIT[kind];
  const { display, readings } = toggles;
  // Listening or speaking put off in this lesson ("Can't listen now"): said once it happens (P13).
  const [putOff, setPutOff] = useState<{ readonly listening: boolean; readonly speaking: boolean }>({ listening: false, speaking: false });
  // Nothing plays by itself with sound off, or while the learner can't listen (P6): no tones, no clips.
  const quiet = !toggles.sound || putOff.listening || props.listening === false;
  // The cards whose meanings were looked up before their answer was checked (D16): their answers are hinted.
  const hinted = useRef(new Set<string>());
  // The words this lesson introduces (P1): the card that first presents one says so.
  const introduces = useMemo(() => new Set<string>(course.units.flatMap((u) => u.nodes).find((n) => n.id === lessonId)?.introduces ?? []), [course, lessonId]);
  // What each card shows beside it of its new words (their principal parts), logged as it is shown
  // (ADR 0146): worked out as each card is presented, from the cards presented before it.
  const presented = useRef<Exercise[] | undefined>(undefined);
  const besides = useRef(new Map<string, Beside>());
  const beside = (event: LessonEvent): Beside | undefined => {
    if (event.type === "answer_submitted") return besides.current.get(event.ex.id);
    if (event.type !== "exercise_presented") return undefined;
    // A session picked up part-way has presented the cards before its position.
    presented.current ??= shell.state.session.queue.slice(0, shell.state.session.position);
    const made = besideOf(course, event.ex, newOnCard(event.ex, presented.current, introduces));
    presented.current.push(event.ex);
    besides.current.set(event.ex.id, made);
    return made;
  };
  const report = onEvent === undefined ? undefined : (event: LessonEvent): void => onEvent(withBeside(withHint(event, hinted.current), beside(event)));
  const shell = usePlayer({ lesson: lessonId, exercises, grader, onEvent: report, sound: !quiet, retries, adaptive, resumed: props.resumed });
  const [override, setOverride] = useState(props.initialState);
  const state = override ?? shell.state;
  const dispatch = (event: Parameters<typeof shell.dispatch>[0]): void => {
    setOverride(undefined);
    shell.dispatch(event);
  };
  // Leaving mid-lesson (S3) asks as the quit button does; the state machine ignores it once finished.
  useQuitRequest(props.quitRequest, () => dispatch({ tag: "interrupt", reason: "quit-confirm" }));
  const mode = display.mode;
  const cardKey = state.tag === "finished" ? "finished" : `${state.session.position}:${(state.tag === "interrupted" ? state.resume : state).ex.id}`;
  const ruby = toggles.rubyAt(cardKey);
  const marks = display.marks;
  const continueButton = useRef<HTMLButtonElement>(null);
  const checkButton = useRef<HTMLButtonElement>(null);
  // The card's instruction and prompt describe the control it focuses first (P10).
  const base = useId();
  const ids = { instruction: `${base}-instruction`, base };
  const footer = useRef<HTMLElement>(null);
  const card = useRef<HTMLElement>(null);
  useActionsInReach(card, footer, state.tag === "finished" ? "" : (state.tag === "interrupted" ? state.resume : state).ex.id);
  const shortcuts = useRef<Shortcuts | null>(null);
  // Keyboard (§11.3, §11.7): Enter checks and continues, number keys and Backspace go to the current view.
  const keys = usePlayerKeys();
  // Tap-for-gloss (P1): the word tapped on the card now (a new card starts with none) and its meaning.
  const shown = state.tag === "finished" ? undefined : (state.tag === "interrupted" ? state.resume : state).ex.id;
  const [tap, setTap] = useState<{ readonly card: string; readonly word: WordTap } | undefined>(undefined);
  const tapped = tap !== undefined && tap.card === shown ? tap.word : undefined;
  const glosses = useGlosses(course, tapped);
  const also = useOtherReadings(course, tapped, toggles.glossRuby);
  useEffect(() => {
    if (state.tag === "presenting") dispatch({ tag: "ready" });
  });
  // Continue takes the focus once, as the feedback opens (P11): never again on a later render, which
  // every recorded event causes, so focus stays where the learner put it (a correction's form).
  const feedbackOf = state.tag === "feedback" ? state.ex.id : undefined;
  useEffect(() => {
    if (feedbackOf !== undefined) focusInReach(continueButton.current, footer.current);
  }, [feedbackOf]);

  if (state.tag === "finished") {
    keys.current = undefined;
    // What the session taught and what to go over, then progress and the next step (P9). A placement
    // test says where it placed instead of its score, and lists no misses (nor second checks): it asks ahead of the path.
    return (
      <section className={styles.card} data-lesson-player="" data-state="finished" data-mode={kind}>
        <SessionEnd
          course={course}
          grader={grader}
          imageUrl={imageUrl}
          title={t.format(state.summary.completed ? FINISHED[kind] : "player.finished.stopped")}
          summary={state.summary}
          result={props.summary?.(state.summary)}
          words={props.replay === true ? [] : taughtIn(state.session.queue, introduces)}
          missed={kind === "placement" ? [] : missedOf(state.session)}
          missedExtra={props.missedExtra}
          accepted={kind === "placement" ? [] : acceptedOf(state.session, props.judged)}
          progress={props.progress}
          xp={xpEarned}
          next={props.next}
          onExit={onExit}
          ruby={readings.shown}
          marks={marks}
        />
      </section>
    );
  }

  const active = state.tag === "interrupted" ? state.resume : state;
  const ex = active.ex;
  const draft = draftOf(state) ?? emptyDraft(ex);
  const outcome = active.tag === "feedback" ? active.outcome : undefined;
  const locked = active.tag !== "answering" && active.tag !== "presenting";
  // Cards done for good out of the lesson's cards: a miss never moves the bar back (P4).
  const progress = progressOf(state);
  const left = progress.total - progress.done;
  // An adaptive test knows only the most it may still ask, so it says no count.
  const counted = state.session.adaptive === undefined;
  // Why this card is back: an earlier mistake, or a skip (P4).
  const back = cameBack(state.session, ex);
  // The lesson's new words this card shows first (P1): none came on a card before it.
  // A gate (ADR 0173): its own tag, and feedback that shows no answer.
  const gate = ex.template === "gate-produce" || ex.template === "gate-understand";
  const fresh = newOnCard(ex, state.session.queue.slice(0, state.session.position), introduces);
  const glossing = {
    tapped,
    onTap: (word: WordTap): void => {
      const closing = tapped !== undefined && tapped.key === word.key && tapped.token === word.token;
      // Opening a meaning before the answer is checked is a hint (D16); after it, it is learning.
      if (!closing && lookupIsHint(state, ex.template)) hinted.current.add(ex.id);
      setTap(closing ? undefined : { card: ex.id, word });
    },
  };
  // Check takes a press while a keyboard still composes the last word (ADR 0118): the submit then
  // waits for compositionend. Enter never checks mid-composition: an IME's Enter commits its text.
  const canCheck = active.tag === "answering" && responseOf(ex, active.draft) !== undefined;
  const enterChecks = canCheck && active.tag === "answering" && !active.composing;
  const check = (): void => {
    dispatch({ tag: "submit" });
    // Focus on Check ends the composition, as a tap anywhere else does; a press that left focus in the
    // field (an assistive technology's) would otherwise wait until the learner commits the word.
    if (active.tag === "answering" && active.composing) focusInReach(checkButton.current, footer.current);
  };
  const instruction = formatInstruction(t, ex, language);
  // Every speaking card can be put off, as every listening card can: rated or scored alike.
  const speaking = SPEAKING.has(ex.template);
  const listening = LISTENING.has(ex.template);
  const pairs = TEMPLATES[ex.template].modality.input === "pairs";

  // Enter continues from the feedback and checks an answer (never mid-composition); Shift+Enter toggles on-demand readings; the quit dialog's keys are its own.
  keys.current =
    state.tag === "interrupted"
      ? undefined
      : {
          enter: active.tag === "feedback" ? () => dispatch({ tag: "continue" }) : enterChecks ? () => dispatch({ tag: "submit" }) : undefined,
          shortcuts,
          toggleReadings: toggles.peekable ? () => toggles.togglePeek(cardKey) : undefined,
        };

  return (
    <section ref={card} className={styles.card} data-lesson-player="" data-template={ex.template} data-exercise={ex.id} data-state={state.tag}>
      <SessionHeader
        close={{ label: t.format("exercise.action.quit"), action: "quit", onPress: () => dispatch({ tag: "interrupt", reason: "quit-confirm" }) }}
        progress={{ ...progress, label: t.format("player.progress.label"), value: t.format("player.progress.value", { done: progress.done, total: progress.total }) }}
      >
        {/* How many cards remain, in sight (the bar's value says it to a screen reader). */}
        {counted && (
          <span className={styles.left} aria-hidden="true" data-cards-left={left}>
            {t.format("player.progress.left", { count: left })}
          </span>
        )}
        <HeaderToggles profile={profile} toggles={toggles} stepKey={cardKey} open={props.displayOpen === true} />
        {/* Text size, listening and speaking, and the rest, without going back to the course list (S8). */}
        {props.preferences !== undefined && (
          <Link className={styles.iconButton} href={props.preferences} aria-label={t.format("player.preferences")} data-action="preferences">
            <SettingsIcon />
          </Link>
        )}
      </SessionHeader>

      {/* "Can't listen now" and "Can't speak now" say what they did, for as long as the lesson lasts (P13). */}
      <div className={styles.notices} role="status" data-put-off={[putOff.listening ? "listening" : "", putOff.speaking ? "speaking" : ""].join(" ").trim() || undefined}>
        {putOff.listening && onCantListen !== undefined && <p className={styles.notice}>{t.format("player.put-off.listening")}</p>}
        {putOff.speaking && onCantSpeak !== undefined && <p className={styles.notice}>{t.format("player.put-off.speaking")}</p>}
      </div>

      {/*
        Said before the instruction: earlier material brought back because it is due (ADR 0097), and a
        card of this lesson back after a mistake or a skip (P4).
      */}
      {(ex.review === true || back !== undefined || fresh.length > 0 || gate) && (
        <div className={styles.tags}>
          {gate && (
            <p className={styles.gateTag} data-gate-tag="">
              {t.format("player.gate.tag")}
            </p>
          )}
          {ex.review === true && (
            <p className={styles.reviewTag} data-review-tag="">
              {t.format("player.review.tag")}
            </p>
          )}
          {back !== undefined && (
            <p className={styles.reviewTag} data-retry-tag={back}>
              {t.format(back === "skipped" ? "player.retry.skipped" : "player.retry.missed")}
            </p>
          )}
          {/* A first look at the lesson's new words (P1): never more than the card gives away. */}
          <NewWordsTag course={course} template={ex.template} lexemes={fresh} ruby={ruby} marks={marks} />
        </div>
      )}
      <h2 className={styles.instruction} id={ids.instruction}>
        {instruction}
      </h2>
      {/* Its own key: a sibling keyed like ExerciseView would be taken for it. A new card starts it afresh. */}
      {props.debug === true && <DebugCard key={`debug:${ex.id}`} course={course} ex={ex} cardLink={props.cardLink} />}

      <ExerciseView
        key={ex.id}
        ex={ex}
        draft={draft}
        dispatch={dispatch}
        course={course}
        locked={locked}
        ruby={ruby}
        marks={marks}
        writingMode={mode}
        imageUrl={imageUrl}
        sound={!quiet}
        outcome={outcome}
        language={language}
        shortcuts={shortcuts}
        ids={ids}
        glossing={glossing}
      />

      {/* What a tapped word means and its forms (P1, ADR 0157): a dialog while a word is tapped. */}
      <GlossDialog course={course} tap={tapped} glosses={glosses} ruby={toggles.glossRuby} marks={marks} also={also} onClose={() => setTap(undefined)} entryLink={props.glossLink} />

      <div className={styles.feedbackSlot} role="status" aria-live="polite" data-live-region="">
        {/* The solution shows its marks unless the learner hid them (a vocalize card's always: they are its answer). */}
        {active.tag === "feedback" && gate && <GateFeedback ex={ex} outcome={active.outcome} course={course} revised={active.revised} />}
        {active.tag === "feedback" && !gate && <Feedback ex={ex} outcome={active.outcome} response={active.response} course={course} ruby={ruby} marks={ex.template === "vocalize" || ex.template === "vocalize-build" || marks !== "hide" ? "show" : "hide"} glossing={glossing} held={props.judging?.(ex, active.outcome) === true} />}
      </div>
      {/* A composed sentence known to be absurd (ADR 0186) says so once answered: the silliness is meant. */}
      {active.tag === "feedback" && (ex.template === "transform" || ex.template === "compose-gloss") && ex.absurd === true && (
        <p className={styles.absurd} data-absurd="">
          {t.format("player.composed.absurd")}
        </p>
      )}
      {active.tag === "feedback" && !gate && <NewWordsAnswered course={course} template={ex.template} lexemes={fresh} ruby={ruby} marks={marks} />}
      {/*
        Claims and reports. A gate's (ADR 0173 §2) can be claimed right and nothing else: the caller offers no
        correction or explanation there, which would show the sentence.
      */}
      {active.tag === "feedback" && props.feedbackExtra?.(ex, active.outcome, active.response, (verdict) => dispatch({ tag: "revise", exercise: ex.id, verdict }))}

      {/*
        Putting off listening or speaking is its own, quieter action, apart from Skip (P13): a listening
        card can be skipped like any other without losing an hour of listening.
      */}
      {active.tag !== "feedback" && (speaking || listening) && (
        <p className={styles.putOff}>
          <Button
            className={styles.textButton}
            onPress={() => {
              if (speaking) onCantSpeak?.();
              else onCantListen?.();
              setPutOff((p) => (speaking ? { ...p, speaking: true } : { ...p, listening: true }));
              dispatch({ tag: "skip", reason: speaking ? "cant-speak" : "cant-listen" });
            }}
            isDisabled={locked}
            data-action={speaking ? "cant-speak" : "cant-listen"}
          >
            {t.format(speaking ? "player.action.cant-speak" : "player.action.cant-listen")}
          </Button>
        </p>
      )}

      <footer ref={footer} className={styles.footer}>
        {active.tag === "feedback" ? (
          <Button ref={continueButton} className={`${styles.primary} ${isCorrect(countsAs(active)) || active.outcome.selfRated === true || gate ? "" : styles.primaryWrong}`} onPress={() => dispatch({ tag: "continue" })} data-action="continue" data-counts-as={countsAs(active)}>
            {t.format("player.action.continue")}
            <ArrowForwardIcon />
          </Button>
        ) : (
          <>
            {/* A speaking card is rated, never skipped: "Couldn't say it" is its honest skip. */}
            {!speaking && (
              <Button className={styles.secondary} onPress={() => dispatch({ tag: "skip", reason: "skip" })} isDisabled={locked} data-action="skip">
                {t.format("exercise.action.skip")}
              </Button>
            )}
            {!speaking && !pairs && (
              <Button ref={checkButton} className={styles.primary} onPress={check} isDisabled={!canCheck} data-action="check">
                {t.format("exercise.action.check")}
                <ArrowForwardIcon />
              </Button>
            )}
          </>
        )}
      </footer>

      {/*
        Quitting says what it keeps (P8): every answer, with its XP, its mistakes and its scheduling;
        only finishing (and its bonus) waits. It goes straight back to the path, unless the end screen
        has more to say (a placement test's result).
      */}
      <QuitDialog
        open={state.tag === "interrupted"}
        copy={props.quitCopy ?? { title: t.format(quit.title), body: t.format(quit.kept), confirm: t.format("player.quit.confirm"), cancel: t.format("player.quit.cancel") }}
        replay={props.replay === true}
        mode={kind}
        onConfirm={() => {
          dispatch({ tag: "quit" });
          // Straight back, unless the end screen has more to say (a placement test's result, S5).
          if (props.summary === undefined) onExit?.();
        }}
        onCancel={() => dispatch({ tag: "resume" })}
      />
    </section>
  );
};

/** Plays one lesson. Provides the course's orthography profiles, and its target ones, to <T>. */
export const LessonPlayer = (props: LessonPlayerProps): JSX.Element => (
  <CourseUiProvider course={props.course}>
    <WordStatusProvider course={props.course} known={props.known} readings={props.readingsShown}>
      <SpeechProvider value={props.speech}>
        <PlayerBody {...props} profile={props.course.profiles.get(props.course.orthography)?.source} />
      </SpeechProvider>
    </WordStatusProvider>
  </CourseUiProvider>
);
