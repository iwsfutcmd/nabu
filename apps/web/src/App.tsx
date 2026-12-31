/**
 * The web client (gameplan §11.1): the course list, a course's path, and
 * sessions (a lesson, review or mistakes). Routes live in the URL hash so the
 * static build works anywhere (GitHub Pages):
 *   #/ · #/<course>/<orthography> · #/<course>/<orthography>/<node | review | mistakes | placement>
 *   · #/<course>/<orthography>/story/<node> · #/<course>/<orthography>/roleplay/<scenario>
 *   · #/<course>/<orthography>/<words | sentences | reports | offline> (the course page's links)
 *   · #/<course>/<orthography>/<cards | audio | data | rules | paradigms | phrases> (debug mode: the card gallery, the audio
 *     check, the course's data, the rules explorer, its paradigm tables and phrase explorer)
 *
 * Local-first (§14.2): every learner event goes to the on-device log, and the
 * path, XP and the next session are projections of it, computed by @nabu/core.
 * An account is optional; with one, the log syncs to the server.
 *
 * A running session holds the route: Back asks before leaving it, and leaving a
 * finished one goes back to where it was opened from (navigation.ts). A reload
 * picks a session up where it was (open-session.ts).
 */
import {
  applyEvents,
  continueOf,
  learnedWords,
  paceOf,
  pathOf,
  pathUnits,
  plan,
  plannable,
  practicableMistakes,
  readingsShown,
  remembersRules,
  replayAtoms,
  MAIN_TRACK,
  replayFor,
  scriptPathOf,
  wordCounts,
  hasClosedClasses,
  type AtomMemories,
  type LearnerState,
  type NodeStatus,
  type PaceChoice,
  type PathNode,
  type SessionPlan,
  type SessionRequest,
  type Studied,
} from "@nabu/core/learner";
import { cardGloss, createGrader, doneOf, entryOf, firstTriesOf, glossOfPart, kindOf, lessonNodes, prepareGrading, resume, seededRng, speechSupportOf, type CourseView, type Effect, type Exercise, type Facet, type PlayerState } from "@nabu/core/lesson";
import type { GameConfig, GameState } from "@nabu/core/game";
import { correctablesOf, draftCount } from "@nabu/core/corrections";
import { restrictMedia } from "@nabu/core/offline";
import { wordIndexes } from "@nabu/core/text";
import { prepareMeanings, storyAt, storyScript } from "@nabu/core/story";
import { courseBlurb, courseName, directionOf, orthographyHint, orthographyName, trackBlurb, trackName, type Named } from "@nabu/i18n";
import type { AnswerSubmitted, BundleNode, BundleUnit, LearnerEvent, SentenceReported, TaggedText } from "@nabu/schema";
import { CorrectIcon, CourseUiProvider, ExpandIcon, LockIcon, T, useTranslator } from "@nabu/ui";
import { fetchCourse, fetchCourseIndex, GlossLabel, newerFormatNeeded, LessonPlayer, type CourseIndexEntry, type LoadedCourse, type NextStep } from "@nabu/ui/player";
import { StoryReader } from "@nabu/ui/story";
import { Fragment, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type JSX, type MouseEvent } from "react";
import { AnswerHelp, MissedHelp, RoleplayPage, ScenarioEntries, useAccount, useAiStatus, useSessionHelp, type AiStatus } from "./ai.tsx";
import { judgeMayAccept } from "./judging.ts";
import { serverAllowed, speechServices, useSpeechTiers } from "./voice.ts";
import styles from "./App.module.css";
import summaries from "virtual:nabu-courses";
import { localDate, uuidv7 } from "./clock.ts";
import { BREAK_MS, exclusionsOf, facetsOffOf, isOff, offNow, playsUnasked, setBreakUntil, setTurnedOff, turnOn, type Modality } from "./breaks.ts";
import { paceChoiceOf, setPaceChoice } from "./pace.ts";
import { SentencesPage, useCorrections } from "./Corrections.tsx";
import { LineReport } from "./Report.tsx";
import { ReviewHome, ReviewPage, useReviewer } from "./Review.tsx";
import { WordsPage } from "./Words.tsx";
import { GrammarPage } from "./Grammar.tsx";
import { storedReading, storedTradition, storeReading } from "./readings.ts";
import { reportIntake, reportsThrough } from "./reports.ts";
import { ReportsLink, ReportsPage } from "./YourReports.tsx";
import { AudioCheckPage } from "./AudioCheck.tsx";
import { DataPage } from "./Data.tsx";
import { encodeCard } from "./card-link.ts";
import { CardPage, CardsPage, debugMode } from "./Debug.tsx";
import { GamePanel, gateClosed, loadGameConfig, sessionAllowed, useGame } from "./game.tsx";
import { deviceGoal, forgetDeviceGoal, goalEvent, goalToMigrate } from "./goal.ts";
import { Progress, SignedOutNotice } from "./Progress.tsx";
import { OfflineNotice, OfflinePage } from "./Offline.tsx";
import { ContinueCard, useStudied, type ContinueLinks } from "./HomeContinue.tsx";
import { lastPractised, orderCourses, resumeOf } from "./left-off.ts";
import { knownWords, storedDisplay, storeDisplay } from "./display.ts";
import { PreferencesPage, storedSound, storeSound, type PreferencesBack, type TextSample } from "./Preferences.tsx";
import { offlineSupported, registerWorker, useOnline, useStored } from "./offline.ts";
import { updateFor } from "./update.ts";
import { UI_CATALOGS } from "./caches.ts";
import { startNative } from "./native.ts";
import { cameFrom, holdRoute, leave, openAddress, routeVisit, watchRoute } from "./navigation.ts";
import { isOpenMessage } from "./caches.ts";
import { closeOpen, keepOpen, reopen, type OpenSession } from "./open-session.ts";
import { mostQuestions, PlacementIntro, PlacementResult } from "./Placement.tsx";
import { isNative } from "./platform.ts";
import { LeaguePanel } from "./social.tsx";
import { presentedIn, recorder, resetEvent, storyRecorder, trackEvent } from "./session.ts";
import { onLearnersTrack, trackOfNode } from "./track.ts";
import { nextStepOf, practises, useSessionEnd } from "./session-end.ts";
import { focusScreen, Loading, ScreenHeading, sessionName, titleOf, useScreen } from "./screen.tsx";
import { StartOver } from "./StartOver.tsx";
import { startUp, type StartupStatus } from "./startup.ts";
import { openStore, type EventStore } from "./store.ts";
import { bundleAliases, upgradeDeviceLog } from "./upgrade-log.ts";
import { createSync, type Account, type Sync } from "./sync.ts";

const BUNDLES = `${import.meta.env.BASE_URL}bundles/`;
/** The alias tables of the app's bundles, for the Data page: one function, so the page fetches a table once. */
const DATA_ALIASES = bundleAliases(BUNDLES);

/**
 * Courses offline in the browser (Phase 10): production builds with a service worker. The dev
 * server serves modules the worker cannot keep, and native builds ship every course inside.
 */
const OFFLINE = import.meta.env.PROD && offlineSupported() && !isNative();

/** The rules explorer (debug mode): its own chunk, so the realisation engine never ships in the learner's. */
const RulesPage = lazy(() => import("./Rules.tsx"));

/** Debug mode (?debug=1, remembered on this device): every card says its kind; a gallery of every kind. */
const DEBUG = debugMode;

export type Route =
  | { readonly tag: "home" }
  | { readonly tag: "preferences" }
  | { readonly tag: "course"; readonly course: string; readonly orthography: string }
  | { readonly tag: "session"; readonly course: string; readonly orthography: string; readonly request: SessionRequest }
  | { readonly tag: "story"; readonly course: string; readonly orthography: string; readonly node: string }
  | { readonly tag: "roleplay"; readonly course: string; readonly orthography: string; readonly scenario: string }
  | { readonly tag: "sentences"; readonly course: string; readonly orthography: string }
  | { readonly tag: "cards"; readonly course: string; readonly orthography: string }
  | { readonly tag: "card"; readonly course: string; readonly orthography: string; readonly code: string }
  | { readonly tag: "audio"; readonly course: string; readonly orthography: string }
  | { readonly tag: "data"; readonly course: string; readonly orthography: string; readonly view?: string | undefined; readonly entry?: string | undefined }
  | { readonly tag: "rules"; readonly course: string; readonly orthography: string; readonly view?: RulesView | undefined; readonly request?: string | undefined }
  | { readonly tag: "lexicon-rules"; readonly lexicon: string; readonly view?: RulesView | undefined; readonly request?: string | undefined }
  | { readonly tag: "words"; readonly course: string; readonly orthography: string }
  | { readonly tag: "grammar"; readonly course: string; readonly orthography: string }
  | { readonly tag: "reports"; readonly course: string; readonly orthography: string }
  | { readonly tag: "offline"; readonly course: string; readonly orthography: string }
  | { readonly tag: "review" }
  | { readonly tag: "review-course"; readonly course: string; readonly orthography: string };

/** The rules explorer, or the paradigm tables beside it (debug mode). */
type RulesView = "rules" | "paradigms" | "phrases";

/** Orthography ids carry a "/" (fa-Arab/standard): "." in the URL. */
const slug = (orthography: string): string => orthography.replace("/", ".");
const unslug = (s: string): string => s.replace(".", "/");

/** Node ids are course-prefixed ("fa.book"), so they never collide with "review", "mistakes", "script" or "placement". */
const requestOf = (segment: string): SessionRequest =>
  segment === "review" || segment === "mistakes" || segment === "script" || segment === "placement" ? { mode: segment } : { mode: "lesson", node: segment };

const parse = (hash: string): Route => {
  const [course, orthography, session, node, entry] = hash.replace(/^#\/?/u, "").split("/").filter((p) => p !== "").map(decodeURIComponent);
  if (course === "preferences" && orthography === undefined) return { tag: "preferences" };
  // The review workspace (ADR 0074): #/review, and #/review/<course>/<orthography>.
  if (course === "review") return orthography === undefined || session === undefined ? { tag: "review" } : { tag: "review-course", course: orthography, orthography: unslug(session) };
  if (course === undefined || orthography === undefined) return { tag: "home" };
  // The rules explorer over a lexicon no course uses (debug mode, ADR 0158): #/lexicon/arb/rules[/<request>].
  // The paradigm tables and the phrase explorer likewise: #/lexicon/arb/paradigms[/<request>], #/lexicon/arb/phrases[/<request>].
  if (course === "lexicon" && (session === "rules" || session === "paradigms" || session === "phrases")) return { tag: "lexicon-rules", lexicon: orthography, view: session, request: node };
  if (session === undefined) return { tag: "course", course, orthography: unslug(orthography) };
  if (session === "sentences") return { tag: "sentences", course, orthography: unslug(orthography) };
  if (session === "cards") return { tag: "cards", course, orthography: unslug(orthography) };
  // One exact card, carried in the link (debug mode, card-link.ts): #/<course>/<orthography>/card/<code>.
  if (session === "card" && node !== undefined) return { tag: "card", course, orthography: unslug(orthography), code: node };
  if (session === "audio") return { tag: "audio", course, orthography: unslug(orthography) };
  // The Data page's view and the lexeme open in it (#/es/es-Latn.standard/data/lexicon/lexeme%3Acasa).
  if (session === "data") return { tag: "data", course, orthography: unslug(orthography), view: node, entry };
  // The rules explorer and what it explores (#/apc/apc-Arab.standard/rules/b%3Dlexeme%253Ashereb…).
  // The paradigm tables beside it (#/chg/chg-Arab.standard/paradigms/c%3DVERB…), and the phrase explorer (…/phrases/w%3D…).
  if (session === "rules" || session === "paradigms" || session === "phrases") return { tag: "rules", course, orthography: unslug(orthography), view: session, request: node };
  if (session === "words") return { tag: "words", course, orthography: unslug(orthography) };
  if (session === "grammar") return { tag: "grammar", course, orthography: unslug(orthography) };
  if (session === "reports") return { tag: "reports", course, orthography: unslug(orthography) };
  if (session === "offline") return { tag: "offline", course, orthography: unslug(orthography) };
  if (session === "story" && node !== undefined) return { tag: "story", course, orthography: unslug(orthography), node };
  if (session === "roleplay" && node !== undefined) return { tag: "roleplay", course, orthography: unslug(orthography), scenario: node };
  return { tag: "session", course, orthography: unslug(orthography), request: requestOf(session) };
};

const segmentOf = (request: SessionRequest): string => (request.mode === "lesson" ? encodeURIComponent(request.node) : request.mode);

export const href = (route: Route): string =>
  route.tag === "home"
    ? "#/"
    : route.tag === "preferences"
      ? "#/preferences"
      : route.tag === "review"
        ? "#/review"
        : route.tag === "review-course"
          ? `#/review/${route.course}/${slug(route.orthography)}`
        : route.tag === "lexicon-rules"
          ? `#/lexicon/${route.lexicon}/${route.view ?? "rules"}${route.request === undefined ? "" : `/${encodeURIComponent(route.request)}`}`
      : route.tag === "course"
      ? `#/${route.course}/${slug(route.orthography)}`
      : route.tag === "story"
        ? `#/${route.course}/${slug(route.orthography)}/story/${encodeURIComponent(route.node)}`
        : route.tag === "roleplay"
          ? `#/${route.course}/${slug(route.orthography)}/roleplay/${encodeURIComponent(route.scenario)}`
          : route.tag === "card"
            ? `#/${route.course}/${slug(route.orthography)}/card/${route.code}`
          : route.tag === "data"
            ? `#/${route.course}/${slug(route.orthography)}/data${route.view === undefined ? "" : `/${encodeURIComponent(route.view)}${route.entry === undefined ? "" : `/${encodeURIComponent(route.entry)}`}`}`
          : route.tag === "rules"
            ? `#/${route.course}/${slug(route.orthography)}/${route.view ?? "rules"}${route.request === undefined ? "" : `/${encodeURIComponent(route.request)}`}`
          : route.tag === "sentences" || route.tag === "cards" || route.tag === "audio" || route.tag === "words" || route.tag === "grammar" || route.tag === "reports" || route.tag === "offline"
            ? `#/${route.course}/${slug(route.orthography)}/${route.tag}`
            : `#/${route.course}/${slug(route.orthography)}/${segmentOf(route.request)}`;

/**
 * Debug mode: a link that opens a card of `course` again, exactly (card-link.ts carries the card in it),
 * with debug mode on wherever it is opened.
 */
const cardLinkFor =
  (course: CourseView) =>
  async (ex: Exercise): Promise<string> =>
    `${window.location.origin}${window.location.pathname}?debug=1${href({ tag: "card", course: course.id, orthography: course.orthography, code: await encodeCard(ex) })}`;

/**
 * Debug mode: a link that opens a lexeme of `course` on its Data page (the Lexicon view, that entry open), with debug
 * mode on wherever it is opened: what a glossary entry links to (issue #115).
 */
const glossLinkFor =
  (course: CourseView) =>
  (id: string): string =>
    `${window.location.origin}${window.location.pathname}?debug=1${href({ tag: "data", course: course.id, orthography: course.orthography, view: "lexicon", entry: id })}`;

/**
 * The route in the URL hash, which a running session holds (navigation.ts, S3), and which visit to it this is
 * (`routeVisit`): a session is keyed by both, so leaving one for its own route (another review after a review)
 * opens a fresh session.
 */
const useRoute = (): { readonly route: Route; readonly visit: number } => {
  const [at, setAt] = useState(() => ({ route: parse(window.location.hash), visit: routeVisit() }));
  useEffect(() => watchRoute(() => setAt({ route: parse(window.location.hash), visit: routeVisit() })), []);
  return at;
};

/**
 * A link that leaves the screen it is on (navigation.ts): back to `to` when that is where the
 * learner came from, else in this screen's place, so Back never returns to what was left.
 */
const leaving =
  (to: string) =>
  (e: MouseEvent<HTMLAnchorElement>): void => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    leave(to);
  };

type Translator = ReturnType<typeof useTranslator>;

/** Where Preferences goes back to (S8): the course page or the session it was opened from, else the course list. */
const preferencesBack = (from: string | null): { readonly to: string; readonly label: PreferencesBack } => {
  const at = from === null ? undefined : parse(from);
  if (at?.tag === "course") return { to: href(at), label: "preferences.back.course" };
  if (at?.tag === "session") {
    const { mode } = at.request;
    return { to: href(at), label: mode === "lesson" ? "preferences.back.lesson" : mode === "placement" ? "preferences.back.placement" : "preferences.back.practice" };
  }
  return { to: href({ tag: "home" }), label: "preferences.back" };
};

/** A sentence of the course for Preferences' text size (S8): the first on its path of three words or more, else its first. */
const sampleOf = (course: CourseView, language: string): TextSample | undefined => {
  const sentences = lessonNodes(course).flatMap(({ unit, node }) =>
    node.sentences.flatMap((id) => {
      const sentence = unit.sentences.find((s) => s.id === id);
      const text = sentence?.forms[course.orthography]?.text;
      return sentence === undefined || text === undefined ? [] : [{ text, translation: sentence.translations[course.supportKey]?.text }];
    }),
  );
  const pick = sentences.find((s) => wordIndexes(s.text).length >= 3) ?? sentences[0];
  return pick === undefined ? undefined : { course, language, ...pick };
};

interface GameProps {
  readonly game: GameState | null;
  readonly gameConfig: GameConfig | null;
}

/** What a course's card says of its size and levels, from the bundles (vite-courses.ts). */
const aboutCourse = (t: Translator, id: string): string | undefined => {
  const summary = summaries[id];
  if (summary === undefined) return undefined;
  const { units, levels } = summary;
  if (levels === undefined) return t.format("app.home.course.units", { units });
  return levels[0] === levels[1] ? t.format("app.home.course.level", { level: levels[0], units }) : t.format("app.home.course.levels", { from: levels[0], to: levels[1], units });
};

/** What a course leaves out, said on its card: a reading course, or one without listening (ADR 0071, 0091). */
const leavesOut = (id: string): "app.home.course.reading" | "app.home.course.no-listening" | undefined => {
  const summary = summaries[id];
  if (summary === undefined || summary.listening) return undefined;
  return summary.speaking ? "app.home.course.no-listening" : "app.home.course.reading";
};

/**
 * A course in the list (S4): the whole card is the link to its course page, in its first writing
 * system, or the one the learner studies it in (S1); a line on what it teaches, its levels and size,
 * and what it leaves out, and when the learner last practised it. A course written in several
 * systems offers each, with a hint, and says the learner can switch any time.
 */
const CourseCard = ({ entry, studied }: { readonly entry: CourseIndexEntry; readonly studied?: Studied | undefined }): JSX.Element => {
  const t = useTranslator();
  const orthography = studied !== undefined && entry.orthographies.includes(studied.orthography) ? studied.orthography : entry.orthographies[0];
  const blurb = courseBlurb(t, entry);
  const about = aboutCourse(t, entry.id);
  const leaves = leavesOut(entry.id);
  return (
    <li className={`${styles.course} ${styles.courseCard}`} data-course={entry.id} data-studied={studied === undefined ? undefined : ""}>
      <h2 className={styles.courseName}>
        {orthography === undefined ? (
          courseName(t, entry)
        ) : (
          <a className={styles.courseLink} href={href({ tag: "course", course: entry.id, orthography })} data-course-link="">
            {courseName(t, entry)}
          </a>
        )}
      </h2>
      {studied !== undefined && (
        <p className={styles.muted} data-course-last="">
          {lastPractised(t, studied.at, new Date())}
        </p>
      )}
      {blurb !== undefined && <p className={styles.courseLine}>{blurb}</p>}
      {about !== undefined && (
        <p className={styles.muted} data-course-about="">
          {about}
        </p>
      )}
      {leaves !== undefined && (
        <p className={styles.courseTag} data-course-leaves="">
          {t.format(leaves)}
        </p>
      )}
      {entry.orthographies.length > 1 && (
        <div className={styles.scripts} role="group" aria-labelledby={`scripts-${entry.id}`}>
          <p className={`${styles.courseLine} ${styles.label}`} id={`scripts-${entry.id}`}>
            {t.format("app.home.writing")}
          </p>
          <p className={styles.muted}>{t.format("app.home.writing-switch")}</p>
          <div className={styles.links}>
            {entry.orthographies.map((o) => {
              const hint = orthographyHint(t, entry, o);
              return (
                <a key={o} className={`${styles.link} ${styles.scriptLink}`} href={href({ tag: "course", course: entry.id, orthography: o })} data-orthography={o}>
                  <span>{orthographyName(t, entry, o)}</span>
                  {hint !== undefined && <span className={styles.scriptHint}>{hint}</span>}
                </a>
              );
            })}
          </div>
        </div>
      )}
    </li>
  );
};

/** Where the learner left off (S1): the course Home continues, and once loaded, the course and the learner's state in it. */
interface LeftOff {
  readonly entry: CourseIndexEntry;
  readonly orthography: string;
  readonly course: CourseView | undefined;
  readonly state: LearnerState | undefined;
}

const Home = ({
  courses,
  store,
  sync,
  game,
  gameConfig,
  version,
  online,
  onGoal,
  studied,
  leftOff,
}: {
  courses: readonly CourseIndexEntry[];
  store: EventStore;
  sync: Sync;
  version: string;
  online: boolean;
  onGoal: (days: number) => void;
  /** The courses studied, the latest first (S1). */
  studied: readonly Studied[];
  leftOff: LeftOff | undefined;
} & GameProps): JSX.Element => {
  const t = useTranslator();
  const account = useSyncExternalStore(sync.subscribe, () => sync.get().account);
  const reviewer = useReviewer(sync);
  // A learner who has not started yet is told what this is and how to begin (S4).
  const fresh = game !== null && game.days.length === 0 && game.xp.total === 0;
  // The courses studied first, the latest first (S1); the rest in the order of their names as the UI language sorts them.
  const collator = new Intl.Collator(t.formattingLocale);
  const sorted = orderCourses(courses, studied, (a, b) => collator.compare(courseName(t, a), courseName(t, b)));
  const lastIn = new Map(studied.map((s) => [s.course, s]));
  const links = (r: LeftOff): ContinueLinks => {
    const at = { course: r.entry.id, orthography: r.orthography };
    return {
      page: href({ tag: "course", ...at }),
      review: href({ tag: "session", ...at, request: { mode: "review" } }),
      node: (n) => (n.kind === "story" ? href({ tag: "story", ...at, node: n.node }) : href({ tag: "session", ...at, request: { mode: "lesson", node: n.node } })),
    };
  };
  return (
    <main className={styles.page}>
      <h1 className={styles.heading}>{t.format("app.home.title")}</h1>
      {!online && <OfflineNotice synced={account !== undefined} />}
      <SignedOutNotice sync={sync} />
      {fresh && (
        <div className={styles.intro} data-home-intro="">
          <p>{t.format("app.home.intro")}</p>
          <p className={styles.muted}>{t.format("app.home.start")}</p>
        </div>
      )}
      {leftOff !== undefined && <ContinueCard entry={leftOff.entry} orthography={leftOff.orthography} course={leftOff.course} state={leftOff.state} links={links(leftOff)} />}
      {game !== null && gameConfig !== null && <GamePanel state={game} config={gameConfig} onGoal={onGoal} />}
      {account !== undefined && <LeaguePanel account={account} version={version} />}
      <ul className={styles.list} data-course-list="">
        {sorted.map((c) => (
          <CourseCard key={c.id} entry={c} studied={lastIn.get(c.id)} />
        ))}
      </ul>
      <Progress store={store} sync={sync} courses={courses} />
      <div className={styles.links}>
        <a className={styles.link} href={href({ tag: "preferences" })} data-preferences-link="">
          {t.format("app.preferences.link")}
        </a>
        {reviewer.kind === "reviewer" && (
          <a className={styles.link} href={href({ tag: "review" })} data-review-link="">
            {t.format("review.workspace.link")}
          </a>
        )}
      </div>
      {DEBUG && <StandaloneLexicons />}
    </main>
  );
};

/** Debug mode: the rules explorer of each lexicon no course uses (packages/katantra/languages/arb, ADR 0158), as lexicon-source/index.json lists them. */
const StandaloneLexicons = (): JSX.Element | null => {
  const t = useTranslator();
  const [lexicons, setLexicons] = useState<readonly string[]>([]);
  useEffect(() => {
    let live = true;
    fetch(`${import.meta.env.BASE_URL}lexicon-source/index.json`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<unknown>) : null))
      .then((v) => {
        const listed = typeof v === "object" && v !== null && "lexicons" in v && Array.isArray(v.lexicons) ? v.lexicons.filter((l): l is string => typeof l === "string") : [];
        if (live) setLexicons(listed);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  if (lexicons.length === 0) return null;
  return (
    <section aria-labelledby="standalone-lexicons" data-standalone-lexicons="">
      <h2 id="standalone-lexicons">{t.format("rules.lexicons")}</h2>
      <ul className={styles.list}>
        {lexicons.map((l) => (
          <li key={l}>
            <a className={styles.link} href={href({ tag: "lexicon-rules", lexicon: l })} data-lexicon-rules-link={l}>
              {t.format("rules.lexicon.open", { lexicon: l })}
            </a>
          </li>
        ))}
        {lexicons.map((l) => (
          <li key={`${l}-paradigms`}>
            <a className={styles.link} href={href({ tag: "lexicon-rules", lexicon: l, view: "paradigms" })} data-lexicon-paradigms-link={l}>
              {t.format("rules.paradigms.lexicon.open", { lexicon: l })}
            </a>
          </li>
        ))}
        {lexicons.map((l) => (
          <li key={`${l}-phrases`}>
            <a className={styles.link} href={href({ tag: "lexicon-rules", lexicon: l, view: "phrases" })} data-lexicon-phrases-link={l}>
              {t.format("rules.phrase.lexicon.open", { lexicon: l })}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
};

const STATUS_LABEL = { done: "app.path.done", available: "app.path.start", locked: "app.path.locked" } as const;

const Status = ({ status }: { status: NodeStatus }): JSX.Element => {
  const t = useTranslator();
  return (
    <span className={styles.status} data-status-label="">
      {status === "done" && <CorrectIcon size={20} />}
      {status === "locked" && <LockIcon size={18} />}
      {t.format(STATUS_LABEL[status])}
    </span>
  );
};

/** A word (or letter) a path node previews, and under it what it means or how it is spelled in Latin letters. */
interface PreviewItem {
  readonly text: TaggedText;
  readonly gloss?: TaggedText | undefined;
}

/**
 * What a path node brings (S11): its new words, each with its meaning under it, so a learner who
 * cannot read the script yet still knows what is coming. In the direction of the words' script.
 */
const Preview = ({ items, label }: { readonly items: readonly PreviewItem[]; readonly label?: string | undefined }): JSX.Element | null => {
  const first = items[0];
  if (first === undefined) return null;
  return (
    <span className={styles.preview} role={label === undefined ? undefined : "group"} aria-label={label} dir={directionOf(first.text.lang)} data-preview="">
      {items.map(({ text, gloss }, k) => (
        <span key={k} className={styles.previewItem} data-preview-item="">
          <T text={text} />
          {gloss !== undefined && <T className={styles.previewGloss} text={gloss} />}
        </span>
      ))}
    </span>
  );
};

/** A grammatical piece a lesson brings in: its gloss label (3SG, PRS), or its gloss where it has none. */
type GrammarItem = { readonly label: string } | { readonly gloss: TaggedText };

/**
 * A lesson's new words in the orthography being learned, each with its meaning as a card shows it
 * (its first sense). What a drill brings in has no spelling (a rule): it previews what it
 * practises ("numbers"). A prefix or an ending a lesson brings in (a bound lexeme: fa's na-, -id, mr's -त-) has no
 * spelling of its own either: it previews apart from the words, small, by its gloss label (ADR 0164: 3SG, PRS, each
 * abbreviation named), so a lesson that teaches only one is not shown empty (ADR 0159: lexemes are what is learned),
 * and never at a word's size as the sentence its gloss is. A zero (fa's pres) is never asked alone, and a feature
 * value is no word: neither is previewed.
 */
const previewOf = (course: CourseView, node: BundleNode): { readonly words: PreviewItem[]; readonly grammar: GrammarItem[] } => {
  const words: PreviewItem[] = [];
  const grammar: GrammarItem[] = [];
  const labels = new Set<string>();
  for (const id of node.introduces) {
    const entry = entryOf(course, id);
    const form = entry?.forms?.[course.orthography]?.[0];
    const gloss = glossOfPart(course, id);
    if (form !== undefined) {
      words.push({ text: form, gloss: gloss === undefined ? undefined : cardGloss(gloss) });
      continue;
    }
    if (node.kind === "practice") {
      if (gloss !== undefined) words.push({ text: cardGloss(gloss) });
      continue;
    }
    // A lexeme with no spelling of its own (an affix, a clitic pronoun: -am "my"), but never a zero, nor a letter
    // with no form to show (fa's ZWNJ): letters are not grammar.
    if (kindOf(id) !== "lexeme" || entry === undefined || !("gloss" in entry) || ("zero" in entry && entry.zero === true)) continue;
    const label = "label" in entry ? entry.label : undefined;
    if (label !== undefined) {
      // Two lexemes may share a label (apc -e and -i, both SG.F): one chip says it.
      if (!labels.has(label)) grammar.push({ label });
      labels.add(label);
    } else if (gloss !== undefined) grammar.push({ gloss: cardGloss(gloss) });
  }
  return { words, grammar };
};

/** The grammatical pieces a lesson brings in, after its words: small, apart, in the chrome's direction. */
const GrammarPreview = ({ items, label }: { readonly items: readonly GrammarItem[]; readonly label: string }): JSX.Element | null =>
  items.length === 0 ? null : (
    <span className={styles.previewGrammar} role="group" aria-label={label} data-preview-grammar="">
      <span className={styles.previewGrammarName} aria-hidden="true">
        {label}
      </span>
      {items.map((item, k) =>
        "label" in item ? (
          <GlossLabel key={k} className={styles.grammarChip} label={item.label} />
        ) : (
          <T key={k} className={styles.grammarChip} text={item.gloss} />
        ),
      )}
    </span>
  );

interface UnitHeadingProps {
  readonly course: CourseView;
  readonly unit: BundleUnit;
  /** Its number on the path; none for a unit of practice only, or an alphabet row. */
  readonly number: number | undefined;
  /** What it is called where it has no title of its own (a drill's unit: "Extra practice"). */
  readonly untitled?: string | undefined;
  readonly done: number;
  readonly total: number;
  /** A line under it: who an alphabet row is for. */
  readonly advice?: string | undefined;
  /** A finished unit folds away (S2): its heading shows and hides its lessons. */
  readonly fold?: Fold | undefined;
}

interface Fold {
  readonly open: boolean;
  /** The id of the list it shows and hides. */
  readonly list: string;
  readonly onToggle: () => void;
}

/**
 * A unit's heading on the path (S11): its number and title, its level, and how many of its lessons
 * and stories are done. A finished unit's heading is a button that shows its lessons again (S2).
 */
const UnitHeading = ({ course, unit, number, untitled, done, total, advice, fold }: UnitHeadingProps): JSX.Element => {
  const t = useTranslator();
  const title = unit.title?.[course.supportKey];
  const name = (
    <>
      {number !== undefined && (
        <>
          <span className={styles.unitNumber} data-unit-number={number}>
            {t.format("app.path.unit", { number })}
          </span>{" "}
        </>
      )}
      {title !== undefined ? <T text={title} /> : untitled}
    </>
  );
  return (
    <div className={styles.unitHead}>
      <h3 className={styles.unitName}>
        {fold === undefined ? (
          name
        ) : (
          <button type="button" className={styles.unitToggle} aria-expanded={fold.open} aria-controls={fold.list} onClick={fold.onToggle} data-action="unit-toggle">
            <span>{name}</span>
            {/* Down while folded; up once open, to fold it again. */}
            <ExpandIcon size={20} open={fold.open} />
          </button>
        )}
      </h3>
      <p className={styles.unitMeta}>
        {unit.cefr !== undefined && (
          <span className={styles.level} data-unit-level={unit.cefr}>
            {t.format("app.path.level", { level: unit.cefr })}
          </span>
        )}
        <span data-unit-done={done} data-unit-total={total}>
          {t.format("app.path.unit-done", { done, total })}
        </span>
      </p>
      {advice !== undefined && (
        <p className={styles.unitAdvice} data-unit-advice="">
          {advice}
        </p>
      )}
    </div>
  );
};

const OFF_COPY = {
  listening: { break: "app.listening.off", setting: "app.listening.off-setting", on: "app.listening.on", keep: "app.listening.keep-off" },
  speaking: { break: "app.speaking.off", setting: "app.speaking.off-setting", on: "app.speaking.on", keep: "app.speaking.keep-off" },
} as const;

/**
 * Listening or speaking off, on the course page: for an hour, or turned off in Preferences (S8). It
 * says which, turns them back on at once, and offers to keep a break's for good: a learner who cannot
 * listen at all should not have to say so every hour.
 */
const OffNotice = ({ modality, why, onChange }: { modality: Modality; why: "break" | "setting"; onChange: (why: "setting" | undefined) => void }): JSX.Element => {
  const t = useTranslator();
  const copy = OFF_COPY[modality];
  return (
    <p className={styles.notice} role="note" data-listening-off={modality === "listening" ? why : undefined} data-speaking-off={modality === "speaking" ? why : undefined}>
      {t.format(copy[why])}{" "}
      <span className={styles.noticeActions}>
        <button
          type="button"
          className={styles.inlineButton}
          onClick={() => {
            turnOn(modality);
            onChange(undefined);
          }}
          data-action={`${modality}-on`}
        >
          {t.format(copy.on)}
        </button>
        {why === "break" && (
          <button
            type="button"
            className={styles.inlineButton}
            onClick={() => {
              setTurnedOff(modality, true);
              onChange("setting");
            }}
            data-action={`${modality}-keep-off`}
          >
            {t.format(copy.keep)}
          </button>
        )}
      </span>
    </p>
  );
};

/** Whether the device is online, for the course page's offline notice. */
interface OfflineProps {
  readonly online: boolean;
  /** Whether progress syncs (an account): what the offline notice promises. */
  readonly synced: boolean;
}

/** The ids of the lists of a unit's lessons and of an alphabet row's, which a finished one's heading shows and hides (S2). */
const unitListId = (unit: string): string => `unit-lessons-${unit}`;
const lettersListId = (unit: string): string => `letter-lessons-${unit}`;

/**
 * The choice of track (ADR 0162): the course's own path and each track it names, with what each does,
 * before the learner picks. A choice is logged (track_chosen) and changes nothing done or learned.
 */
const TrackChoice = ({ course, chosen, onChoose }: { course: CourseView; chosen: string; onChoose: (track: string) => void }): JSX.Element => {
  const t = useTranslator();
  const tracks = [
    { id: MAIN_TRACK, name: t.format("app.track.main"), blurb: t.format("app.track.main.blurb") },
    ...(course.tracks ?? []).map((track) => ({ id: track.id, name: trackName(t, track.names) ?? track.id, blurb: trackBlurb(t, track.names) })),
  ];
  const current = tracks.some((track) => track.id === chosen) ? chosen : MAIN_TRACK;
  return (
    <fieldset className={styles.trackChoice} data-tracks="" data-track={current}>
      <legend>{t.format("app.track.legend")}</legend>
      {tracks.map((track) => (
        <label key={track.id} className={styles.trackOption} data-track-option={track.id}>
          <input type="radio" name="track" value={track.id} checked={track.id === current} onChange={() => onChoose(track.id)} />
          <span className={styles.trackName}>{track.name}</span>
          {track.blurb !== undefined && <span className={styles.trackBlurb}>{track.blurb}</span>}
        </label>
      ))}
      <p className={styles.paceLine}>{t.format("app.track.kept")}</p>
    </fieldset>
  );
};

/**
 * The course's path (§11.1): Continue, practice, XP, and the lessons in order, each done, open or
 * locked. Its other pages are linked near the top, finished units fold away, and on arrival the page
 * brings Continue's lesson into view (S2, through screen.tsx's `data-arrival`).
 */
const CoursePath = ({
  loaded,
  state,
  persistent,
  ai,
  offline,
  speechTiers,
  game,
  onReset,
  onTrack,
  reports,
}: {
  loaded: LoadedCourse;
  state: LearnerState;
  persistent: boolean;
  ai: AiStatus;
  offline: OfflineProps;
  speechTiers: readonly number[];
  /** The game state: XP comes from it alone, with the deployment's rules and quests (ADR 0107). */
  game: GameState | null;
  onReset: () => void;
  /** The learner chose a track (ADR 0162). */
  onTrack: (track: string) => void;
  /** The link to Your reports, beside the sentence list's (ADR 0115). */
  reports: JSX.Element;
}): JSX.Element => {
  const t = useTranslator();
  // Listening and speaking off: for an hour, or turned off in Preferences (S8).
  const [off, setOff] = useState(offNow);
  // Listening turned off for good is asked of no word and never due (D41); a break changes neither.
  const facetsOff = facetsOffOf(off);
  const { course } = loaded;
  const orthography = course.orthography;
  const now = new Date();
  const status = new Map(pathOf(course, state).map((n) => [n.node, n.status]));
  // A script track (ADR 0088): the alphabet, a row of its own that never gates the units.
  const scriptRow = scriptPathOf(course, state);
  // The words due for review and known (ADR 0100), as the word list counts them (W8): worked out once
  // a minute and when the log changes, not on every render (R12).
  const minute = Math.floor(now.getTime() / 60_000);
  // The learner's pace (ADR 0105): read from the log unless they chose one (D5). It sets what "due"
  // means (its retention target) and where Continue goes (D6).
  const [paceChoice, setChoice] = useState<PaceChoice>(() => paceChoiceOf(course.id));
  const pace = useMemo(() => paceOf(course, state, new Date(minute * 60_000).toISOString(), paceChoice, facetsOff), [course, state, minute, paceChoice, facetsOff]);
  // Readings are due in the tradition the learner reads in (ADR 0138), as reviews ask them.
  const counts = useMemo(
    () => wordCounts(learnedWords(course, state, new Date(minute * 60_000).toISOString(), pace.settings.retention, facetsOff, storedTradition(course.orthography))),
    [course, state, minute, pace, facetsOff],
  );
  const { due, known } = counts;
  const next = continueOf(course, state, pace);
  const studied = Object.keys(state.cards).length > 0;
  // What a mistakes session would hold now: a mistake on a listening card waits out a listening
  // break, and one the course no longer makes is not counted (practicableMistakes).
  const mistakes = useMemo(
    () => practicableMistakes(course, state, { exclude: exclusionsOf(off), speech: speechSupportOf(course, serverAllowed() ? speechTiers.length : 0), reading: storedTradition(course.orthography) }).length,
    [course, state, off, speechTiers],
  );
  const today = game?.xp.byDate[localDate(now)] ?? 0;
  // The demo's full builds keep drafts and say so (ADR 0073); a release build has none.
  const drafts = draftCount(course.units);
  // The path by unit, lessons numbered within theirs (S11).
  const units = pathUnits(course);
  const to = (request: SessionRequest): string => href({ tag: "session", course: course.id, orthography, request });
  const nodeHref = (n: PathNode): string => (n.kind === "story" ? href({ tag: "story", course: course.id, orthography, node: n.node }) : to({ mode: "lesson", node: n.node }));
  // Finished units fold away (S2); the learner opens one again with its heading. By their lists' ids.
  const [opened, setOpened] = useState<ReadonlySet<string>>(() => new Set());
  const foldOf = (list: string, finished: boolean): Fold | undefined =>
    finished
      ? {
          open: opened.has(list),
          list,
          onToggle: () =>
            setOpened((was) => {
              const now = new Set(was);
              if (!now.delete(list)) now.add(list);
              return now;
            }),
        }
      : undefined;
  // Where the page opens (S2): Continue's lesson or story, once the learner is past the first one.
  const arrival = state.completedNodes.length > 0 && next.kind !== "done" ? next.next?.node : undefined;
  // The alphabet's row folds away too, once every letter lesson is done.
  const scriptUnit = course.units.find((u) => u.id === scriptRow[0]?.unit);
  const scriptDone = scriptRow.filter((n) => n.status === "done").length;
  const scriptFold = scriptUnit === undefined ? undefined : foldOf(lettersListId(scriptUnit.id), scriptDone === scriptRow.length);
  // The line saying why (D5): what is slipping when practice comes first, else how the pace reads.
  // Practice with nothing slipping comes only once the path is done: that is the line then.
  const why =
    next.kind === "practice" && pace.slipping > 0
      ? t.format("app.pace.why.slipping", { count: pace.slipping })
      : next.kind !== "path"
        ? t.format("app.continue.done")
        : pace.reason === "chosen"
          ? t.format(pace.band === "consolidate" ? "app.pace.why.chosen-consolidate" : pace.band === "accelerate" ? "app.pace.why.chosen-accelerate" : "app.pace.why.chosen-steady")
          : pace.reason === "struggling"
            ? t.format("app.pace.why.struggling")
            : pace.reason === "breezing"
              ? t.format("app.pace.why.breezing")
              : pace.reason === "backlog"
                ? t.format("app.pace.why.backlog")
                : undefined;

  return (
    <main className={styles.page} data-course-path={course.id}>
      <p className={styles.pageLinks}>
        <a className={styles.back} href={href({ tag: "home" })}>
          {t.format("app.lessons.back")}
        </a>
      </p>
      <h1 className={styles.heading}>
        {courseName(t, course)} · {orthographyName(t, course, orthography)}
      </h1>
      {/* The course's other pages, near the top rather than after the whole path (S2). */}
      <nav className={styles.courseLinks} aria-label={t.format("app.course.links")} data-course-links="">
        {/* The words met and known (ADR 0100). */}
        <a href={href({ tag: "words", course: course.id, orthography })} data-words-link="" data-count={known}>
          {t.format("words.title")}
          {studied && <span className={styles.count}>{t.format("app.practice.known", { count: known })}</span>}
        </a>
        {/* How far through the grammar words (ADR 0162 amendment), in a course with a grammar-first path. */}
        {course.tracks?.some((tr) => tr.kind === "closed-first") === true && hasClosedClasses(course) && (
          <a href={href({ tag: "grammar", course: course.id, orthography })} data-grammar-link="">
            {t.format("grammar.title")}
          </a>
        )}
        {/* The course's sentences to correct, and what came of the learner's reports (ADR 0115). */}
        <a href={href({ tag: "sentences", course: course.id, orthography })} data-sentences-link="">
          {t.format("corrections.page.open")}
        </a>
        {reports}
        {/* Preferences from the course too, not only from the course list (S8). */}
        <a href={href({ tag: "preferences" })} data-preferences-link="">
          {t.format("app.preferences.link")}
        </a>
        {OFFLINE && (
          <a href={href({ tag: "offline", course: course.id, orthography })} data-offline-link="">
            {t.format("app.offline.link")}
          </a>
        )}
      </nav>
      {game !== null && (
        <p className={styles.stats} data-xp={game.xp.total} data-xp-today={today}>
          <span className={styles.stat}>{t.format("app.xp.total", { xp: game.xp.total })}</span>
          <span className={styles.stat}>{t.format("app.xp.today", { xp: today })}</span>
        </p>
      )}
      {!offline.online && <OfflineNotice synced={offline.synced} />}
      {drafts.drafts > 0 && (
        <p className={styles.notice} role="note" data-drafts={drafts.drafts}>
          {drafts.drafts === drafts.total ? t.format("app.course.unchecked.all") : t.format("app.course.unchecked.some", { drafts: drafts.drafts, total: drafts.total })}
        </p>
      )}
      {!persistent && (
        <p className={`${styles.notice} ${styles.warning}`} role="note" data-not-saved="">
          {t.format("app.store.memory")}
        </p>
      )}
      {off.listening !== undefined && <OffNotice modality="listening" why={off.listening} onChange={(why) => setOff({ ...off, listening: why })} />}
      {off.speaking !== undefined && <OffNotice modality="speaking" why={off.speaking} onChange={(why) => setOff({ ...off, speaking: why })} />}

      {course.tracks !== undefined && course.tracks.length > 0 && <TrackChoice course={course} chosen={state.track} onChoose={onTrack} />}

      {/* Placement can be taken again (S5): it only ever adds lessons done, so it is offered until all are. */}
      {[...status.values()].some((s) => s !== "done") && (
        <p>
          <a className={styles.back} href={to({ mode: "placement" })} data-practice-mode="placement" data-again={state.completedNodes.length > 0 ? "" : undefined}>
            {t.format(state.completedNodes.length === 0 ? "app.practice.placement" : "app.practice.placement-again", { language: courseName(t, course) })}
          </a>
        </p>
      )}

      <section className={styles.continue} aria-label={t.format("app.continue.label")} data-continue={next.kind} data-pace={pace.band} data-pace-reason={pace.reason}>
        {next.kind === "practice" ? (
          <>
            <a className={styles.primary} href={to({ mode: "review" })} data-action="continue">
              {t.format("app.continue.practice")}
            </a>
            {/* A new lesson is always on offer (D6). */}
            {next.next !== undefined && (
              <a className={styles.link} href={nodeHref(next.next)} data-action="new-lesson">
                {t.format("app.continue.new-lesson")}
              </a>
            )}
          </>
        ) : next.kind === "path" ? (
          <a className={styles.primary} href={nodeHref(next.next)} data-action="continue">
            {t.format("app.continue.lesson")}
          </a>
        ) : null}
        {why !== undefined && (
          <p className={styles.paceLine} data-pace-line="">
            {why}
          </p>
        )}
        <label className={styles.paceChoice}>
          {t.format("app.pace.label")}
          <select
            value={paceChoice}
            onChange={(e) => {
              const choice = e.currentTarget.value as PaceChoice;
              setPaceChoice(course.id, choice);
              setChoice(choice);
            }}
            data-field="pace"
          >
            <option value="auto">{t.format("app.pace.auto")}</option>
            <option value="consolidate">{t.format("app.pace.consolidate")}</option>
            <option value="steady">{t.format("app.pace.steady")}</option>
            <option value="accelerate">{t.format("app.pace.accelerate")}</option>
          </select>
        </label>
      </section>

      <h2 className={styles.subheading}>{t.format("app.practice.title")}</h2>
      <div className={styles.links} data-practice="">
        {studied ? (
          <a className={styles.link} href={to({ mode: "review" })} data-practice-mode="review" data-count={due}>
            {t.format("app.practice.review")}
            {due > 0 && <span className={styles.count}>{t.format("app.practice.due-words", { count: due })}</span>}
          </a>
        ) : (
          <span className={`${styles.link} ${styles.disabled}`} aria-disabled="true" data-practice-mode="review" data-count={0}>
            {t.format("app.practice.review")}
          </span>
        )}
        {mistakes > 0 ? (
          <a className={styles.link} href={to({ mode: "mistakes" })} data-practice-mode="mistakes" data-count={mistakes}>
            {t.format("app.practice.mistakes")}
            <span className={styles.count}>{t.format("app.practice.to-fix-later", { count: mistakes })}</span>
          </a>
        ) : (
          <span className={`${styles.link} ${styles.disabled}`} aria-disabled="true" data-practice-mode="mistakes" data-count={0}>
            {t.format("app.practice.mistakes")}
          </span>
        )}
        {/* The script by itself (ADR 0199): once a node of its row is done, or tested out of. */}
        {scriptRow.some((n) => n.status === "done") && (
          <a className={styles.link} href={to({ mode: "script" })} data-practice-mode="script">
            {t.format("app.practice.script")}
          </a>
        )}
      </div>

      <h2 className={styles.subheading}>{t.format("app.lessons.title")}</h2>
      {scriptRow.length > 0 && (
        <section className={styles.unit} data-script-track="" data-finished={scriptFold === undefined ? undefined : ""}>
          {/* The row never gates the units (ADR 0088): until it is begun, it says so, and who it is for (S11). */}
          {scriptUnit !== undefined && (
            <UnitHeading course={course} unit={scriptUnit} number={undefined} done={scriptDone} total={scriptRow.length} advice={scriptDone > 0 ? undefined : t.format("app.path.letters.advice")} fold={scriptFold} />
          )}
          <ol className={styles.list} id={scriptUnit === undefined ? undefined : lettersListId(scriptUnit.id)} hidden={scriptFold?.open === false}>
            {scriptRow.map((entry, k) => {
              const unit = course.units.find((u) => u.id === entry.unit);
              const node = unit?.nodes.find((n) => n.id === entry.node);
              // Each letter with its Latin spelling under it.
              const letters = (node?.alphabet?.letters ?? []).map((l): PreviewItem => ({ text: l.text, gloss: l.latin }));
              const body = (
                <>
                  <span className={styles.lessonHead}>
                    <span className={styles.lessonName} data-node-name="">{t.format("app.path.letters", { number: k + 1 })}</span>
                    <Status status={entry.status} />
                  </span>
                  <Preview items={letters} label={t.format("app.path.new-letters")} />
                </>
              );
              return (
                <li key={entry.node}>
                  {entry.status === "locked" ? (
                    <div className={`${styles.lesson} ${styles.locked}`} aria-disabled="true" data-script-node={entry.node} data-status={entry.status}>
                      {body}
                    </div>
                  ) : (
                    <a className={`${styles.lesson} ${entry.status === "available" ? styles.next : ""}`} href={to({ mode: "lesson", node: entry.node })} data-script-node={entry.node} data-status={entry.status}>
                      {body}
                    </a>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}
      {units.map(({ unit, number: unitNumber, entries }) => {
        const done = entries.filter((e) => status.get(e.node.id) === "done").length;
        const fold = foldOf(unitListId(unit.id), done === entries.length);
        return (
          <section key={unit.id} className={styles.unit} data-unit={unit.id} data-finished={fold === undefined ? undefined : ""}>
            <UnitHeading course={course} unit={unit} number={unitNumber} untitled={unitNumber === undefined ? t.format("app.path.extra-practice") : undefined} done={done} total={entries.length} fold={fold} />
            <ol className={styles.list} id={unitListId(unit.id)} hidden={fold?.open === false} data-lesson-list="">
              {entries.map(({ node, kind, number }) => {
                const s = status.get(node.id) ?? "locked";
                const story = kind === "story" ? (unit.stories ?? []).find((st) => st.node === node.id) : undefined;
                const storyTitle = story?.title[course.supportKey];
                // A lesson is numbered within its unit; a drill is practice (S11).
                const name = number === undefined ? t.format("app.path.practice") : t.format("app.lessons.lesson", { number });
                const preview = previewOf(course, node);
                const body =
                  kind === "story" ? (
                    <>
                      <span className={styles.lessonHead}>
                        <span className={styles.lessonName} data-node-name="">{t.format("app.path.story")}</span>
                        <Status status={s} />
                      </span>
                      {storyTitle !== undefined && (
                        <span className={styles.preview}>
                          <T text={storyTitle} />
                        </span>
                      )}
                    </>
                  ) : (
                    <>
                      <span className={styles.lessonHead}>
                        <span className={styles.lessonName} data-node-name="">{name}</span>
                        <Status status={s} />
                      </span>
                      {preview.words.length > 0 || preview.grammar.length > 0 || number === undefined ? (
                        <>
                          <Preview items={preview.words} label={number === undefined ? undefined : t.format("app.lessons.new-words")} />
                          <GrammarPreview items={preview.grammar} label={t.format("app.lessons.new-grammar")} />
                        </>
                      ) : (
                        // A lesson that brings in no new word practises what came before: say so, never an empty card.
                        <span className={styles.preview} data-preview="none">
                          {t.format("app.lessons.nothing-new")}
                        </span>
                      )}
                    </>
                  );
                const link = kind === "story" ? href({ tag: "story", course: course.id, orthography, node: node.id }) : to({ mode: "lesson", node: node.id });
                const data = kind === "story" ? { "data-story-node": node.id } : { "data-lesson": node.id };
                return (
                  <Fragment key={node.id}>
                    <li>
                      {s === "locked" ? (
                        <div className={`${styles.lesson} ${styles.locked}`} aria-disabled="true" {...data} data-status={s}>
                          {body}
                        </div>
                      ) : (
                        <a className={`${styles.lesson} ${s === "available" ? styles.next : ""}`} href={link} {...data} data-status={s} data-arrival={node.id === arrival ? "" : undefined}>
                          {body}
                        </a>
                      )}
                    </li>
                    {/* The conversations this node opens sit right after it (§13.4). */}
                    <ScenarioEntries course={course} node={node.id} state={state} status={ai} link={(scenario) => href({ tag: "roleplay", course: course.id, orthography, scenario })} />
                  </Fragment>
                );
              })}
            </ol>
          </section>
        );
      })}
      {DEBUG && (
        <p>
          <a className={styles.link} href={href({ tag: "cards", course: course.id, orthography })} data-cards-link="">
            {t.format("debug.cards.open")}
          </a>
        </p>
      )}
      {DEBUG && (
        <p>
          <a className={styles.link} href={href({ tag: "data", course: course.id, orthography })} data-data-link="">
            {t.format("data.open")}
          </a>
        </p>
      )}
      {DEBUG && (
        <p>
          <a className={styles.link} href={href({ tag: "rules", course: course.id, orthography })} data-rules-link="">
            {t.format("rules.open")}
          </a>
        </p>
      )}
      {DEBUG && (
        <p>
          <a className={styles.link} href={href({ tag: "rules", course: course.id, orthography, view: "paradigms" })} data-paradigms-link="">
            {t.format("rules.paradigms.open")}
          </a>
        </p>
      )}
      {DEBUG && course.audio !== undefined && Object.keys(course.audio).length > 0 && (
        <p>
          <a className={styles.link} href={href({ tag: "audio", course: course.id, orthography })} data-audio-check-link="">
            {t.format("audio.check.open")}
          </a>
        </p>
      )}
      <StartOver language={courseName(t, course)} hasProgress={studied || state.completedNodes.length > 0 || state.mistakes.length > 0} onReset={onReset} />
    </main>
  );
};

/** The session seed: ?seed=… for reproducible runs (tests), else fresh randomness. */
const seedFor = (): number => {
  const param = new URLSearchParams(window.location.search).get("seed");
  if (param !== null && /^\d+$/u.test(param)) return Number(param);
  return crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;
};

/**
 * The session gate is empty (§12.3, only where an instance turns it on): practice stays open. It says
 * when a lesson may start again (M5), and once that time comes, offers to start this one.
 */
const GateEmpty = ({ course, game, gameConfig, onOpen }: { course: LoadedCourse["course"]; onOpen: () => void } & GameProps): JSX.Element => {
  const t = useTranslator();
  const opensAt = game?.gate.opensAt;
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (opensAt === undefined) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Set from the clock again each time: a timer can fire early by the clock (set back), and then waits again.
    const arm = (): void => {
      const left = Date.parse(opensAt) - Date.now();
      if (left <= 0) setOpen(true);
      else timer = setTimeout(arm, left);
    };
    arm();
    return () => clearTimeout(timer);
  }, [opensAt]);
  const to = (mode: "review" | "mistakes"): string => href({ tag: "session", course: course.id, orthography: course.orthography, request: { mode } });
  const said = game === null || gameConfig === null ? undefined : gateClosed(t, game, gameConfig);
  return (
    <main className={styles.page}>
      {open ? (
        <p className={styles.notice} role="note" data-gate-open="">
          {t.format("game.gate.opened")}
        </p>
      ) : (
        <p className={styles.notice} role="note" data-gate-empty="" data-gate-opens={opensAt}>
          {said ?? t.format("game.gate.empty")}
        </p>
      )}
      <div className={styles.links}>
        {open && (
          <button type="button" className={styles.button} onClick={onOpen} data-action="gate-start">
            {t.format("game.gate.start")}
          </button>
        )}
        <a className={styles.link} href={to("review")} data-practice-mode="review">
          {t.format("app.practice.review")}
        </a>
        <a className={styles.link} href={to("mistakes")} data-practice-mode="mistakes">
          {t.format("app.practice.mistakes")}
        </a>
        <a className={styles.back} href={href({ tag: "course", course: course.id, orthography: course.orthography })} onClick={leaving(href({ tag: "course", course: course.id, orthography: course.orthography }))}>
          {t.format("app.practice.back")}
        </a>
      </div>
    </main>
  );
};

interface SessionProps extends GameProps {
  readonly loaded: LoadedCourse;
  readonly request: SessionRequest;
  readonly state: LearnerState;
  readonly device: string;
  readonly record: (event: LearnerEvent) => void;
  readonly store: EventStore;
  readonly account: Account | undefined;
  readonly ai: AiStatus;
  /** What the server's speech service can score here (Phase 9); empty without one. */
  readonly speechTiers: readonly number[];
  /** This device's corrections in the course (ADR 0051). */
  readonly corrections: ReadonlyMap<string, SentenceReported>;
}

/** A course or the course list could not be loaded: what happened, Try again, and (in a course) a way home. */
const LoadFailed = ({ message, home, onRetry }: { message: "app.error.index" | "app.error.load" | "app.error.outdated" | "app.offline.unavailable"; home: boolean; onRetry: () => void }): JSX.Element => {
  const t = useTranslator();
  return (
    <main className={styles.page}>
      <p role="alert" data-load-error="">
        {t.format(message)}
      </p>
      <p className={styles.links}>
        <button type="button" className={styles.link} onClick={onRetry} data-action="retry">
          {t.format("app.error.retry")}
        </button>
        {home && (
          <a className={styles.back} href={href({ tag: "home" })}>
            {t.format("app.lessons.back")}
          </a>
        )}
      </p>
    </main>
  );
};

/** A link to a lesson or story the course no longer has (an old bookmark, a tab restored after an update). */
const Missing = ({ course }: { course: CourseView }): JSX.Element => {
  const t = useTranslator();
  return (
    <main className={styles.page}>
      <p role="alert" data-missing-node="">
        {t.format("app.session.missing")}
      </p>
      <a className={styles.back} href={href({ tag: "course", course: course.id, orthography: course.orthography })} onClick={leaving(href({ tag: "course", course: course.id, orthography: course.orthography }))}>
        {t.format("app.practice.back")}
      </a>
    </main>
  );
};

/** A session as it opens: planned now, or picked up where a reload left it (S3). */
interface Setup {
  readonly seed: number;
  readonly planned: SessionPlan;
  /** The session's id: every event it records carries it. */
  readonly session: string;
  /** Picked up again: where the session stands, what reopens it, and its first tries so far. */
  readonly resumed?: { readonly from: readonly [PlayerState, readonly Effect[]]; readonly firstTries: ReadonlyMap<string, boolean>; readonly presented: ReadonlySet<string> } | undefined;
  /** A new session's plan, kept on the device once the session starts (S3). */
  readonly open?: OpenSession | undefined;
}

/** What the player starts a session's exercises with: retries, or the placement test's search. */
const startOptions = (request: SessionRequest, planned: SessionPlan) => ({ retries: request.mode !== "placement", ...(planned.placement === undefined ? {} : { adaptive: planned.placement.test }) });

/**
 * What the learner has shown of the course's rules (ADR 0172 §2), where it has words to build for them (§4): read
 * from the course's log as a session opens, since the learner state holds none of it.
 */
const atomsFor = async (course: CourseView, store: EventStore): Promise<AtomMemories | undefined> => (remembersRules(course) ? replayAtoms(course, await store.eventsOf(course.id)) : undefined);

/** Plans a new session from the learner's state as it opens (§9.4); its plan is kept from when it starts until it ends (S3). */
const plannedSetup = (props: SessionProps, route: string, atoms: AtomMemories | undefined): Setup => {
  const { loaded, request, state, speechTiers } = props;
  const { course } = loaded;
  const seed = seedFor();
  // Speaking is scored where tones can be judged here or the server scores it (§10.4).
  const speech = speechSupportOf(course, serverAllowed() ? speechTiers.length : 0);
  // As listening and speaking stand when it opens: off, their exercises are left out; listening
  // turned off for good is also asked of no word and never due (D41).
  const off = offNow();
  const exclude = exclusionsOf(off);
  const facetsOff = facetsOffOf(off);
  // The local date, as events stamp it: a word met today shows its skills from tomorrow (ADR 0100).
  const now = new Date();
  // The learner's pace (ADR 0105): a lesson's share of review and the retention target.
  const pace = paceOf(course, state, now.toISOString(), paceChoiceOf(course.id), facetsOff).band;
  // Reading cards ask the tradition the learner reads in, with its own progress (ADR 0138).
  const reading = storedTradition(course.orthography);
  const planned = plan(course, state, request, { now: now.toISOString(), today: localDate(now), seed, speech, pace, facetsOff, reading, gates: true, atoms, ...(exclude.size > 0 ? { exclude } : {}) });
  const session = uuidv7(now.getTime());
  const open: OpenSession | undefined = planned.exercises.length === 0 ? undefined : { route, course: course.id, session, seed, bundle: loaded.manifest.id, opened: now.getTime(), plan: planned };
  return { seed, planned, session, open };
};

/**
 * Opens a session (§9.4): the one this device was in the middle of at this route, picked up where
 * it was (S3: a reload, a phone that dropped the tab, the log reloading under it), or a new one.
 */
const Session = (props: SessionProps): JSX.Element => {
  const { loaded, request, game, gameConfig, store } = props;
  const route = href({ tag: "session", course: loaded.course.id, orthography: loaded.course.orthography, request });
  const [opened, setOpened] = useState<{ readonly setup: Setup } | "gate" | undefined>(undefined);
  const openNew = async (live: () => boolean): Promise<void> => {
    const atoms = await atomsFor(loaded.course, store);
    if (live()) setOpened({ setup: plannedSetup(props, route, atoms) });
  };
  const known = plannable(loaded.course, request);
  useEffect(() => {
    if (!known) return;
    let live = true;
    void reopen(store, { route, course: loaded.course.id, bundle: loaded.manifest.id, now: Date.now() }).then((found) => {
      if (!live) return;
      const done = found === undefined ? [] : doneOf(found.events, found.open.session);
      const from = found === undefined ? undefined : resume(request.mode === "lesson" ? request.node : request.mode, found.open.plan.exercises, startOptions(request, found.open.plan), done);
      if (found !== undefined && from !== undefined) {
        // What the session did so far is in the log already: its end counts from the log without it (session-end.ts).
        const { open } = found;
        setOpened({ setup: { seed: open.seed, planned: open.plan, session: open.session, resumed: { from, firstTries: firstTriesOf(done), presented: presentedIn(found.events, open.session) } } });
      } else if (!sessionAllowed(game, request.mode, gameConfig)) {
        // Decided once, when the session opens: answering inside it never closes the gate on it.
        setOpened("gate");
      } else {
        void openNew(() => live);
      }
    });
    return () => {
      live = false;
    };
    // Once, as the session opens: later states are its own doing.
  }, []);
  if (!known) return <Missing course={loaded.course} />;
  if (opened === undefined) return <Loading />;
  return opened === "gate" ? (
    <GateEmpty course={loaded.course} game={game} gameConfig={gameConfig} onOpen={() => void openNew(() => true)} />
  ) : (
    <SessionBody {...props} setup={opened.setup} route={route} />
  );
};

/**
 * While a session plays it holds the route (navigation.ts, S3): Back, or the phone's back button,
 * asks whether to quit as the quit button does, and quitting goes where Back was going. Once it
 * ends, leaving goes back to the course page it came from, so Back never plays it again.
 */
const useSessionRoute = (route: string, back: string, playing: boolean) => {
  const [quitRequest, setQuitRequest] = useState(0);
  // Where Back was going when the session asked: quitting goes there.
  const going = useRef<string | undefined>(undefined);
  const [ended, setEnded] = useState(false);
  const release = useRef<(() => void) | undefined>(undefined);
  useEffect(() => {
    if (!playing || ended) return undefined;
    release.current = holdRoute(route, (to) => {
      going.current = to ?? back;
      setQuitRequest((n) => n + 1);
    });
    return release.current;
  }, [route, back, playing, ended]);
  // Once: the end screen's Continue and a quit on the way out must not both go back.
  const left = useRef(false);
  const go = (to: string): void => {
    if (left.current) return;
    left.current = true;
    leave(to);
  };
  return {
    quitRequest,
    /** Whether the session has ended: its end screen shows. */
    over: ended,
    /** The session ended. A quit that Back asked for goes on where Back was going, unless the end screen has more to say (`stay`). */
    ended: (completed: boolean, stay = false): void => {
      // The route is free at once: nothing to ask about any more.
      release.current?.();
      setEnded(true);
      if (!completed && !stay && going.current !== undefined) go(going.current);
    },
    exit: (): void => go(going.current ?? back),
    /** The end screen's next step: another session, in this one's place (navigation.ts). */
    to: (where: string): void => go(where),
  } as const;
};

/**
 * Where the end of a session goes next (P9): the course page's Continue (ADR 0105), worked out from
 * the learner state with the session in it, once it has ended; right after practice, the next lesson
 * or story with more practice beside it (D34). `facetsOff`: listening turned off for good (D41), as on
 * the course page. While a deployment's gate keeps lessons closed, practice (M5).
 */
const useNextStep = (course: CourseView, state: LearnerState, over: boolean, go: (to: string) => void, facetsOff: ReadonlySet<Facet>, practised: boolean, { game, gameConfig }: GameProps): NextStep | undefined => {
  const t = useTranslator();
  const going = useRef(go);
  going.current = go;
  // The game state is worked out again once the session's end is logged: then this says it too.
  const gated = over && !sessionAllowed(game, "lesson", gameConfig);
  return useMemo(() => {
    if (!over) return undefined;
    const orthography = course.orthography;
    const hrefOf = (n: PathNode): string => (n.kind === "story" ? href({ tag: "story", course: course.id, orthography, node: n.node }) : href({ tag: "session", course: course.id, orthography, request: { mode: "lesson", node: n.node } }));
    const review = href({ tag: "session", course: course.id, orthography, request: { mode: "review" } });
    return nextStepOf({ course, state, now: new Date(), pace: paceChoiceOf(course.id), facetsOff, hrefOf, review, practised, gated, go: (to) => going.current(to), t });
  }, [course, state, over, facetsOff, practised, gated, t]);
};

const SessionBody = ({ loaded, request, state, device, record, store, account, ai, speechTiers, corrections, game, gameConfig, setup, route }: SessionProps & { readonly setup: Setup; readonly route: string }): JSX.Element => {
  const t = useTranslator();
  const { course, manifest, imageUrl } = loaded;
  const back = href({ tag: "course", course: course.id, orthography: course.orthography });
  const placement = request.mode === "placement";
  // A placement test starts once the learner has read what it does (S5); one picked up again goes on.
  const [started, setStarted] = useState(!placement || setup.resumed !== undefined);
  const playing = started && setup.planned.exercises.length > 0;
  const routing = useSessionRoute(route, back, playing);
  // The plan is kept from the start until the session ends, so a reload picks it up (S3).
  useEffect(() => {
    if (playing && setup.open !== undefined) void keepOpen(store, setup.open);
  }, [playing, setup.open, store]);
  // What was done before the session, and what a placement test placed: its result says what changed.
  const [before] = useState(() => new Set(state.completedNodes));
  const [placed, setPlaced] = useState<readonly string[] | undefined>(undefined);
  // Listening turned off for good, as the session opens: words are known without it (D41).
  const [facetsOff] = useState(() => facetsOffOf(offNow()));
  // The words the learner knows as the session opens: where a course marks vowels on new words only (P12).
  const [known] = useState(() => knownWords(course, state, new Date(), facetsOff));
  // And the words whose reading they have shown: where readings show on new words only (ADR 0131).
  const [readingsKnown] = useState(() => readingsShown(course, state, storedTradition(course.orthography)));
  // Each exercise's latest answer, for what the feedback offers under it (Phase 8).
  const [answers, setAnswers] = useState<ReadonlyMap<string, AnswerSubmitted>>(new Map());
  // The AI help the session's answers got, which its end shows again (M10).
  const help = useSessionHelp();
  const [onEvent] = useState(() => {
    const keep = (event: LearnerEvent): void => {
      if (event.type === "answer_submitted") setAnswers((m) => new Map(m).set(event.exercise.id, event));
      record(event);
      if (event.type === "session_completed") {
        void closeOpen(store, setup.session);
        if (event.mode === "placement") setPlaced(event.placed);
        // A placement test's end screen says where the learner placed, however it ended.
        routing.ended(event.summary.completed, placement);
      }
    };
    return recorder({ course, bundle: manifest.id, device, plan: setup.planned, seed: setup.seed, record: keep, session: setup.session, firstTries: setup.resumed?.firstTries, presented: setup.resumed?.presented });
  });
  // Its end (P9): what it changed, from the log with it against without it, and where to go next.
  const end = useSessionEnd({ store, config: gameConfig, course, session: setup.session, ended: routing.over, state, game, placement, facetsOff, t });
  const next = useNextStep(course, state, routing.over, routing.to, facetsOff, practises(request.mode), { game, gameConfig });
  const grader = useMemo(() => createGrader(course), [course]);
  const speech = useMemo(() => speechServices(course, account, speechTiers), [course, account, speechTiers]);
  // Nothing plays by itself with sound off or listening put off (P6).
  const sound = playsUnasked(new URLSearchParams(window.location.search).get("sound") !== "off" && storedSound());
  if (!started) {
    const start = (): void => {
      setStarted(true);
      // The player opens on the same screen: focus goes to it, as a new screen's does.
      requestAnimationFrame(focusScreen);
    };
    return <PlacementIntro language={courseName(t, course)} most={mostQuestions(setup.planned)} onStart={start} back={back} onBack={leaving(back)} />;
  }
  if (!playing) {
    return (
      <main className={styles.page}>
        <p data-empty-session="">{t.format("app.practice.empty")}</p>
        <a className={styles.back} href={back} onClick={leaving(back)}>
          {t.format("app.practice.back")}
        </a>
      </main>
    );
  }
  return (
    <main className={styles.player}>
      <ScreenHeading>{sessionName(t, request, course)}</ScreenHeading>
      <LessonPlayer
        course={course}
        lessonId={request.mode === "lesson" ? request.node : request.mode}
        exercises={setup.planned.exercises}
        grader={grader}
        imageUrl={imageUrl}
        language={courseName(t, course)}
        onEvent={onEvent}
        sound={sound}
        onSoundChange={storeSound}
        listening={!isOff("listening")}
        retries={request.mode !== "placement"}
        mode={request.mode}
        replay={request.mode === "lesson" && before.has(request.node)}
        adaptive={setup.planned.placement?.test}
        resumed={setup.resumed?.from}
        quitRequest={routing.quitRequest}
        quitCopy={
          placement
            ? { title: t.format("app.placement.quit.title"), body: t.format("app.placement.quit.body"), confirm: t.format("app.placement.quit.confirm"), cancel: t.format("app.placement.quit.cancel") }
            : undefined
        }
        summary={placement ? () => <PlacementResult course={course} state={state} before={before} placed={placed} /> : undefined}
        debug={DEBUG}
        cardLink={DEBUG ? cardLinkFor(course) : undefined}
        glossLink={DEBUG ? glossLinkFor(course) : undefined}
        reading={storedReading(course.orthography)}
        onReadingChange={(scheme) => storeReading(course.orthography, scheme)}
        display={storedDisplay(course.id, course.orthography)}
        onDisplayChange={(choice) => storeDisplay(course.id, course.orthography, choice)}
        known={known}
        readingsShown={readingsKnown}
        onCantListen={() => setBreakUntil("listening", Date.now() + BREAK_MS)}
        onCantSpeak={() => setBreakUntil("speaking", Date.now() + BREAK_MS)}
        xpEarned={end.xp}
        progress={end.progress}
        next={next}
        onExit={routing.exit}
        // Preferences mid-session (S8): a new navigation; the session is kept, and picked up on the way back.
        preferences={href({ tag: "preferences" })}
        speech={speech}
        feedbackExtra={(ex, _outcome, response, revise) => {
          const answer = answers.get(ex.id);
          // One report button beside the feedback (M6): claims about the answer, and corrections of what the card was built from.
          const correcting = { course, bundle: manifest.id, device, record, targets: correctablesOf(course, ex), corrections };
          return <AnswerHelp key={`help:${answer?.id ?? ex.id}`} answer={answer} ex={ex} response={response} status={ai} account={account} store={store} record={record} correcting={correcting} revise={revise} help={help} />;
        }}
        // The end of the session keeps the AI help (M10): explanations under the cards missed, the judge's accepts listed.
        missedExtra={(m) => <MissedHelp key={`missed-help:${m.ex.id}`} answer={answers.get(m.ex.id)} ex={m.ex} response={m.response} status={ai} account={account} help={help} />}
        judged={help.judged}
        // While the judge may still accept an answer, its feedback holds back what would call it wrong (ADR 0148).
        judging={(ex, outcome) => judgeMayAccept(ai.judge, account !== undefined, help.refused, ex, outcome.verdict, answers.get(ex.id))}
      />
    </main>
  );
};

interface StorySessionProps extends GameProps {
  readonly loaded: LoadedCourse;
  readonly node: string;
  readonly state: LearnerState;
  readonly device: string;
  readonly record: (event: LearnerEvent) => void;
  readonly corrections: ReadonlyMap<string, SentenceReported>;
  readonly store: EventStore;
  readonly account: Account | undefined;
  readonly ai: AiStatus;
}

/** Reads one story (Phase 6): a session of mode story at its node. */
const StorySession = (props: StorySessionProps): JSX.Element => {
  const [allowed, setAllowed] = useState(() => sessionAllowed(props.game, "story", props.gameConfig));
  if (storyAt(props.loaded.course, props.node) === undefined) return <Missing course={props.loaded.course} />;
  return allowed ? <StoryBody {...props} /> : <GateEmpty course={props.loaded.course} game={props.game} gameConfig={props.gameConfig} onOpen={() => setAllowed(true)} />;
};

const StoryBody = ({ loaded, node, state, device, record, corrections, store, account, ai, game, gameConfig }: StorySessionProps): JSX.Element => {
  const t = useTranslator();
  const { course, manifest, imageUrl } = loaded;
  const back = href({ tag: "course", course: course.id, orthography: course.orthography });
  const route = href({ tag: "story", course: course.id, orthography: course.orthography, node });
  const routing = useSessionRoute(route, back, storyAt(course, node) !== undefined);
  // Each question's latest answer, for "My answer should be accepted" under its feedback.
  const [answers, setAnswers] = useState<ReadonlyMap<string, AnswerSubmitted>>(new Map());
  // Listening turned off for good, as the story opens: words are known without it (D41).
  const [facetsOff] = useState(() => facetsOffOf(offNow()));
  const [setup] = useState(() => {
    const story = storyAt(course, node);
    if (story === undefined) return undefined;
    const seed = seedFor();
    const session = uuidv7();
    const keep = (event: LearnerEvent): void => {
      if (event.type === "answer_submitted") setAnswers((m) => new Map(m).set(event.exercise.id, event));
      record(event);
      if (event.type === "session_completed") routing.ended(event.summary.completed);
    };
    return {
      session,
      script: storyScript(course, story, seededRng(seed)),
      known: knownWords(course, state, new Date(), facetsOff),
      readings: readingsShown(course, state, storedTradition(course.orthography)),
      onEvent: storyRecorder({ course, bundle: manifest.id, device, node, seed, record: keep, session }),
    };
  });
  // Its end (P9): what it changed, from the log with it against without it, and where to go next.
  const end = useSessionEnd({ store, config: gameConfig, course, session: setup?.session, ended: routing.over, state, game, placement: false, facetsOff, t });
  const next = useNextStep(course, state, routing.over, routing.to, facetsOff, practises("story"), { game, gameConfig });
  const grader = useMemo(() => createGrader(course), [course]);
  // Nothing plays by itself with sound off or listening put off (P6).
  const sound = playsUnasked(new URLSearchParams(window.location.search).get("sound") !== "off" && storedSound());
  if (setup === undefined) {
    return (
      <main className={styles.page}>
        <p data-empty-session="">{t.format("app.practice.empty")}</p>
        <a className={styles.back} href={back} onClick={leaving(back)}>
          {t.format("app.practice.back")}
        </a>
      </main>
    );
  }
  return (
    <main className={styles.player}>
      <ScreenHeading>{t.format("app.path.story")}</ScreenHeading>
      <StoryReader
        course={course}
        glossLink={DEBUG ? glossLinkFor(course) : undefined}
        script={setup.script}
        grader={grader}
        imageUrl={imageUrl}
        language={courseName(t, course)}
        onEvent={setup.onEvent}
        sound={sound}
        onSoundChange={storeSound}
        listening={!isOff("listening")}
        xpEarned={end.xp}
        progress={end.progress}
        next={next}
        reading={storedReading(course.orthography)}
        onReadingChange={(scheme) => storeReading(course.orthography, scheme)}
        display={storedDisplay(course.id, course.orthography)}
        onDisplayChange={(choice) => storeDisplay(course.id, course.orthography, choice)}
        known={setup.known}
        readingsShown={setup.readings}
        replay={state.completedNodes.includes(node)}
        quitRequest={routing.quitRequest}
        onExit={routing.exit}
        lineAction={(line) => <LineReport course={course} bundle={manifest.id} device={device} record={record} item={setup.script.id} step={line.step} corrections={corrections} />}
        feedbackExtra={(ex, _outcome, response, revise) => {
          const answer = answers.get(ex.id);
          return <AnswerHelp key={`help:${answer?.id ?? ex.id}`} answer={answer} ex={ex} response={response} status={ai} account={account} store={store} record={record} revise={revise} />;
        }}
      />
    </main>
  );
};

/**
 * The sync server: ?api= (tests, trying a server), else the build's VITE_NABU_API, else none
 * (local-only). "/" is this origin: a self-hosted instance serves the app and the API together
 * (deploy/compose.yaml), so one build works under any domain.
 */
const apiBase = (): string | undefined => {
  const value = new URLSearchParams(window.location.search).get("api") ?? import.meta.env.VITE_NABU_API;
  if (value === undefined || value === "") return undefined;
  return value === "/" ? window.location.origin : value.replace(/\/+$/u, "");
};

/** The open store and sync, for tests and debugging (import history, read the log). */
declare global {
  interface Window {
    nabu?: EventStore;
    nabuSync?: Sync;
  }
}
/** The deployment's game rules, loaded once. */
const gameRules = loadGameConfig(import.meta.env.BASE_URL);
/**
 * The device's log opened and what must come first (ADR 0165): the screen says where the start is
 * waiting (a database another tab holds, one that does not answer) or that it failed, never an
 * endless loading screen; and that a newer version in another tab took the database over.
 */
const startup = startUp({
  open: openStore,
  then: async (store: EventStore) => {
    // A log of before the lexical model is rewritten in the new shape before anything reads it or
    // sends it (upgrade-log.ts): once, and again only for a course that waited for its alias table.
    await upgradeDeviceLog(store, bundleAliases(BUNDLES)).catch(() => undefined);
    const sync = await createSync(store, apiBase(), { gameConfig: () => gameRules });
    window.nabu = store;
    window.nabuSync = sync;
    // Where a report goes depends on the server and the account (ADR 0115).
    reportsThrough(sync);
    return { store, sync };
  },
});
const ready = startup.ready;

/** The start waiting on the database, or stopped (ADR 0165): what it waits for, or a reload. */
const StartupNotice = ({ status }: { status: Exclude<StartupStatus, "opening" | "ready"> }): JSX.Element => {
  const t = useTranslator();
  const message = { blocked: "app.storage.blocked", slow: "app.storage.slow", replaced: "app.storage.replaced", failed: "app.storage.failed" } as const;
  const stopped = status === "replaced" || status === "failed";
  return (
    <main className={styles.page}>
      <p role={stopped ? "alert" : "status"} data-startup={status}>
        {t.format(message[status])}
      </p>
      {stopped && (
        <p className={styles.links}>
          <button type="button" className={styles.link} onClick={() => window.location.reload()} data-action="reload">
            {t.format("app.storage.reload")}
          </button>
        </p>
      )}
    </main>
  );
};

const noSync = { subscribe: () => () => undefined, get: () => undefined };

/**
 * The recorded events after which the game state is worked out again (R1 in the 2026-11 review). It
 * reads the whole log, so not after each answer: a session's answers show in it only on the end
 * screen, which reads it after session_completed, and the gate is decided as a session opens.
 */
const GAME_EVENTS: ReadonlySet<LearnerEvent["type"]> = new Set<LearnerEvent["type"]>(["session_completed", "goal_set", "progress_reset", "answer_reported", "outcome_revised"]);

/** One course's event log and the state it projects to. */
interface Log {
  readonly course: string;
  readonly state: LearnerState;
}

export const App = (): JSX.Element => {
  const t = useTranslator();
  const { route, visit } = useRoute();
  const [index, setIndex] = useState<readonly CourseIndexEntry[] | null>(null);
  const [indexFailed, setIndexFailed] = useState(false);
  // Loads that failed are tried again when the connection comes back, or when the learner asks.
  const [retry, setRetry] = useState(0);
  const started = useSyncExternalStore(startup.subscribe, startup.get);
  const [{ store, sync }, setDevice] = useState<{ store: EventStore | null; sync: Sync | null }>({ store: null, sync: null });
  // Events pulled from another device: replay the open course.
  const pulled = useSyncExternalStore(sync?.subscribe ?? noSync.subscribe, () => sync?.get().pulled ?? 0);
  // A second check revised an answer: replay in place (an open session stays open).
  const revised = useSyncExternalStore(sync?.subscribe ?? noSync.subscribe, () => sync?.get().revised ?? 0);
  const account = useAccount(sync);
  const [log, setLog] = useState<Log | null>(null);
  const [gameConfig, setGameConfig] = useState<GameConfig | null>(null);
  // Bumped by the recorded events that change the game state beyond a session's answers (GAME_EVENTS).
  const [played, setPlayed] = useState(0);
  // Bumped by a recorded correction: this device's corrections are read again then, not after every event.
  const [corrected, setCorrected] = useState(0);
  const version = `${played}:${pulled}:${revised}:${href(route)}`;
  const game = useGame(store, gameConfig, version);
  // A failed load remembers the retry it was, so it is tried again only on the next one (never in a loop).
  const [loaded, setLoaded] = useState<{ key: string; value: LoadedCourse } | { key: string; error: string; attempt: number; outdated?: true } | null>(null);
  // The route's course, if it has one (home and preferences have none).
  const inCourse = route.tag === "home" || route.tag === "preferences" || route.tag === "review" || route.tag === "lexicon-rules" ? null : route;
  const courseId = inCourse === null ? null : inCourse.course;
  // Where the learner left off (S1): each course's latest start, read on Home, and the course Home continues.
  const onHome = route.tag === "home";
  const studied = useStudied(onHome ? store : null, version);
  const resumeAt = useMemo(() => (onHome && studied !== undefined && index !== null ? resumeOf(studied, index) : undefined), [onHome, studied, index]);
  // The course the app holds, loaded with the learner's state in it: the route's, or on Home the one
  // Home continues, so that Continue (and the course page after it) opens with nothing more to load.
  const held = useMemo(() => inCourse ?? (resumeAt === undefined ? null : { course: resumeAt.entry.id, orthography: resumeAt.orthography }), [inCourse, resumeAt]);
  const courseKey = held === null ? null : `${held.course}:${held.orthography}`;
  const heldId = held === null ? null : held.course;
  const ai = useAiStatus(account, courseId ?? "", inCourse === null ? "" : inCourse.orthography);
  const speechTiers = useSpeechTiers(account, courseId ?? "", inCourse === null ? "" : inCourse.orthography);
  const online = useOnline();
  const [downloads, setDownloads] = useState(0);
  const root = courseId === null ? undefined : `${BUNDLES}${courseId}/`;
  // Re-read after a course loads (the worker keeps what the app fetched) and after a download.
  const stored = useStored(OFFLINE ? root : undefined, `${downloads}:${loaded?.key ?? ""}:${online}`);
  const corrections = useCorrections(store, courseId, `${corrected}:${pulled}`);
  // Each screen's title; a new route starts at the top, with focus on its heading.
  // Named from the index, so a title names a course before it loads.
  const named = (id: string): Named => index?.find((c) => c.id === id) ?? { id };
  const names = { course: (id: string) => courseName(t, named(id)), orthography: (id: string, orthography: string) => orthographyName(t, named(id), orthography) };
  useScreen(href(route), titleOf(t, route, names, loaded !== null && loaded.key === courseKey && "value" in loaded ? loaded.value.course : undefined));

  // Only a connection that comes back: on mount the first loads are still on their way, and a
  // second try of each would race them (a failed first load tried again by itself).
  const wasOnline = useRef(online);
  useEffect(() => {
    if (online && !wasOnline.current) setRetry((n) => n + 1);
    wasOnline.current = online;
  }, [online]);
  useEffect(() => {
    if (index !== null) return;
    setIndexFailed(false);
    fetchCourseIndex(BUNDLES).then(setIndex, () => setIndexFailed(true));
  }, [index, retry]);
  useEffect(() => {
    void gameRules.then(setGameConfig);
    void ready.then(setDevice);
    // The UI catalogs this page reads, noted first: a new worker keeps them with the shell, and no other locale's (ADR 0119).
    if (OFFLINE)
      void ready
        .then(({ store: s }) => s.setMeta(UI_CATALOGS, t.catalogs))
        .catch(() => undefined)
        .then(() => registerWorker(import.meta.env.BASE_URL));
    // The native app: sync when it comes back to the foreground; reminders open where they point.
    void ready.then(({ sync: s }) => startNative(() => void s.syncNow()));
    // A reminder tapped while the app is open in a browser: the worker hands over where it points (S1).
    const fromWorker = (e: MessageEvent<unknown>): void => {
      if (isOpenMessage(e.data)) openAddress(e.data.url);
    };
    navigator.serviceWorker?.addEventListener("message", fromWorker);
    return () => navigator.serviceWorker?.removeEventListener("message", fromWorker);
  }, []);
  useEffect(() => {
    if (pulled > 0) setLog(null);
  }, [pulled]);
  // The course held, once loaded, in whichever orthography: a log is read as the course cuts its words now (ADR 0167).
  const heldCourse = loaded !== null && "value" in loaded && loaded.value.course.id === heldId ? loaded.value.course : undefined;
  const heldNow = useRef(heldCourse);
  useEffect(() => {
    heldNow.current = heldCourse;
  }, [heldCourse]);
  useEffect(() => {
    if (revised === 0 || store === null || heldId === null) return;
    void store.eventsOf(heldId).then((events) => {
      const course = heldNow.current;
      if (course?.id === heldId) setLog({ course: heldId, state: replayFor(course, events) });
    });
  }, [revised, store, heldId]);
  useEffect(() => {
    if (held === null || courseKey === null) return;
    if (loaded?.key === courseKey && !("error" in loaded && loaded.attempt < retry)) return;
    const attempt = retry;
    fetchCourse(BUNDLES, held.course, held.orthography).then(
      (value) => setLoaded({ key: courseKey, value }),
      (e: unknown) => {
        // A course newer than this build (a deploy while it was open, or a cached shell): update and reload, once;
        // until then the page waits as for any course loading.
        const needed = newerFormatNeeded(e);
        if (needed === undefined) setLoaded({ key: courseKey, error: String(e), attempt });
        else void updateFor(needed).then((reloading) => (reloading ? undefined : setLoaded({ key: courseKey, error: String(e), attempt, outdated: true })));
      },
    );
  }, [held, courseKey, loaded, retry]);
  useEffect(() => {
    if (store === null || heldId === null || heldCourse === undefined || log?.course === heldId) return;
    void store.eventsOf(heldId).then((events) => setLog({ course: heldId, state: replayFor(heldCourse, events) }));
  }, [store, heldId, heldCourse, log]);

  // Live events are the newest in the log, so folding them onto the state equals a replay. A
  // revision rewrites an earlier answer (§8.3): the server issued it, and the log is replayed.
  const record = useCallback(
    (event: LearnerEvent): void => {
      // Corrections and claims go to the deployment's report intake too (ADR 0055), if it has one.
      if (event.type === "sentence_reported" || event.type === "answer_reported") void reportIntake().then((intake) => intake?.submit(event));
      // A revision (the judge's, or the learner's own claim, ADR 0052) rewrites an earlier answer: replay.
      // The server issued a judge's revision, so it is already synced; a learner's report still uploads.
      if (event.type === "outcome_revised" || event.type === "answer_reported") {
        const fromServer = event.type === "outcome_revised";
        void store
          ?.append([event], fromServer ? { synced: true } : undefined)
          .then(() => store.eventsOf(event.course))
          .then((events) => {
            const course = heldNow.current;
            setLog((prev) => (prev === null || prev.course !== event.course || course?.id !== event.course ? prev : { course: prev.course, state: replayFor(course, events) }));
            if (!fromServer) sync?.schedule();
            setPlayed((n) => n + 1);
          });
        return;
      }
      // The weekly goal is the account's, no course's (ADR 0107, D12): kept and synced, read from the game state.
      // An event that changes nothing the state holds (an exercise shown) leaves it as it is, uncopied.
      if (event.type !== "goal_set")
        setLog((prev) => {
          if (prev === null || prev.course !== event.course) return prev;
          const state = applyEvents(prev.state, [event]);
          return state === prev.state ? prev : { course: prev.course, state };
        });
      void store?.append([event]).then(() => {
        sync?.schedule();
        if (GAME_EVENTS.has(event.type)) setPlayed((n) => n + 1);
        if (event.type === "sentence_reported") setCorrected((n) => n + 1);
      });
    },
    [store, sync],
  );

  // The weekly goal is the account's (ADR 0107, D12): choosing it records a goal_set, which syncs.
  const setGoal = useCallback(
    (days: number): void => {
      if (store !== null) record(goalEvent(days, store.device));
    },
    [store, record],
  );
  // A goal this device kept before goals were the account's goes into the log once, if the log has
  // none from any device; the device's own copy is forgotten either way.
  useEffect(() => {
    if (game === null || store === null) return;
    const kept = deviceGoal();
    if (kept === undefined) return;
    forgetDeviceGoal();
    const days = goalToMigrate(kept, game);
    if (days !== undefined) setGoal(days);
  }, [game, store, setGoal]);

  // Offline, a session uses only the media on this device: no listening without the clip. One
  // object per load and download state, so a session's grader keeps its course across renders.
  const current = loaded !== null && "value" in loaded ? loaded.value : undefined;
  const playable = useMemo(
    (): LoadedCourse | undefined => (current === undefined || online || stored === undefined ? current : { ...current, course: restrictMedia(current.course, (path) => stored.has(path)) }),
    [current, online, stored],
  );
  // The words typed answers are looked up in, built while the learner looks at the course, so the
  // first Check of a session never waits for them (R5); and what a wrong word means is looked up
  // in, so the first wrong answer's feedback never does either (P3).
  useEffect(() => {
    if (playable === undefined) return;
    const course = playable.course;
    const prepare = (): void => {
      prepareGrading(course);
      prepareMeanings(course);
    };
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(prepare, { timeout: 2000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(prepare, 200);
    return () => clearTimeout(id);
  }, [playable]);

  if (started !== "opening" && started !== "ready") return <StartupNotice status={started} />;
  if (route.tag === "preferences") {
    // Back where it was opened from (S8); a sample of the text size in the course last open, if any.
    const back = preferencesBack(cameFrom());
    const sample = current === undefined ? undefined : sampleOf(current.course, courseName(t, current.course));
    return <PreferencesPage back={back.to} backLabel={back.label} onBack={leaving(back.to)} account={account} sample={sample} />;
  }
  if (route.tag === "review") {
    return index === null || sync === null ? (
      <Loading />
    ) : (
      <ReviewHome courses={index} sync={sync} names={names} back={href({ tag: "home" })} hrefOf={(course, orthography) => href({ tag: "review-course", course, orthography })} />
    );
  }
  if (route.tag === "home") {
    if (index === null && indexFailed) return <LoadFailed message={online ? "app.error.index" : "app.offline.unavailable"} home={false} onRetry={() => setRetry((n) => n + 1)} />;
    if (index === null || store === null || sync === null || studied === undefined) return <Loading />;
    // The course Home continues, with the course and the learner's state in it once loaded (an error leaves Continue on its page).
    const leftOff =
      resumeAt === undefined
        ? undefined
        : {
            ...resumeAt,
            // On the learner's track (ADR 0162), as the course page's Continue is.
            course: loaded !== null && loaded.key === courseKey && "value" in loaded ? (log?.course === resumeAt.entry.id ? onLearnersTrack(loaded.value, log.state.track) : loaded.value).course : undefined,
            state: log?.course === resumeAt.entry.id ? log.state : undefined,
          };
    return <Home courses={index} store={store} sync={sync} game={game} gameConfig={gameConfig} version={version} online={online} onGoal={setGoal} studied={studied} leftOff={leftOff} />;
  }
  if (route.tag === "lexicon-rules") {
    return (
      <Suspense fallback={<Loading />}>
        <RulesPage
          lexicon={route.lexicon}
          back={href({ tag: "home" })}
          key={route.view ?? "rules"}
            view={route.view ?? "rules"}
          encoded={route.request}
          base={import.meta.env.BASE_URL}
          at={(view, request) => href({ tag: "lexicon-rules", lexicon: route.lexicon, view, request })}
        />
      </Suspense>
    );
  }
  if (loaded?.key === courseKey && "error" in loaded)
    return loaded.outdated === true ? (
      <LoadFailed message="app.error.outdated" home onRetry={() => window.location.reload()} />
    ) : (
      <LoadFailed message={online ? "app.error.load" : "app.offline.unavailable"} home onRetry={() => setRetry((n) => n + 1)} />
    );
  if (loaded === null || loaded.key !== courseKey || "error" in loaded || store === null || log === null || log.course !== route.course) {
    return <Loading />;
  }
  if (route.tag === "offline") {
    // Until it is known what this device keeps of the course, where this build keeps courses offline.
    if (OFFLINE && stored === undefined) return <Loading />;
    const { course } = loaded.value;
    const back = href({ tag: "course", course: course.id, orthography: course.orthography });
    return (
      <CourseUiProvider course={course}>
        <OfflinePage loaded={loaded.value} root={root ?? BUNDLES} stored={OFFLINE ? stored : undefined} onChange={() => setDownloads((n) => n + 1)} back={back} />
      </CourseUiProvider>
    );
  }
  if (route.tag === "course") {
    const offline: OfflineProps = { online, synced: account !== undefined };
    // The path on the learner's track (ADR 0162).
    const value = onLearnersTrack(loaded.value, log.state.track);
    const onReset = (): void => record(resetEvent(value.course, value.manifest.id, store.device));
    // The path's words and titles take the course's profiles (fonts, target text size), as its pages do.
    const reports = <ReportsLink loaded={value} store={store} version={version} href={href({ tag: "reports", course: value.course.id, orthography: value.course.orthography })} />;
    return (
      <CourseUiProvider course={value.course}>
        <CoursePath
          loaded={value}
          state={log.state}
          persistent={store.persistent}
          ai={ai}
          offline={offline}
          speechTiers={speechTiers}
          game={game}
          onReset={onReset}
          onTrack={(track) => record(trackEvent(value.course, track, store.device))}
          reports={reports}
        />
      </CourseUiProvider>
    );
  }
  if (route.tag === "cards") {
    const { course } = loaded.value;
    return (
      <CourseUiProvider course={course}>
        <CardsPage loaded={loaded.value} language={courseName(t, course)} back={href({ tag: "course", course: course.id, orthography: course.orthography })} cardLink={cardLinkFor(course)} glossLink={glossLinkFor(course)} />
      </CourseUiProvider>
    );
  }
  if (route.tag === "card") {
    const { course } = loaded.value;
    return (
      <CourseUiProvider course={course}>
        <CardPage loaded={loaded.value} language={courseName(t, course)} code={route.code} back={href({ tag: "course", course: course.id, orthography: course.orthography })} cardLink={cardLinkFor(course)} glossLink={glossLinkFor(course)} />
      </CourseUiProvider>
    );
  }
  if (route.tag === "audio") {
    const { course } = loaded.value;
    return (
      <CourseUiProvider course={course}>
        <AudioCheckPage loaded={loaded.value} base={import.meta.env.BASE_URL} back={href({ tag: "course", course: course.id, orthography: course.orthography })} />
      </CourseUiProvider>
    );
  }
  if (route.tag === "data") {
    const { course } = loaded.value;
    return (
      <CourseUiProvider course={course}>
        <DataPage
          loaded={loaded.value}
          back={href({ tag: "course", course: course.id, orthography: course.orthography })}
          view={route.view}
          entry={route.entry}
          base={import.meta.env.BASE_URL}
          aliases={DATA_ALIASES}
          at={(view, entry) => href({ tag: "data", course: course.id, orthography: course.orthography, view, entry })}
        />
      </CourseUiProvider>
    );
  }
  if (route.tag === "rules") {
    const { course } = loaded.value;
    return (
      <CourseUiProvider course={course}>
        <Suspense fallback={<Loading />}>
          <RulesPage
            loaded={loaded.value}
            back={href({ tag: "course", course: course.id, orthography: course.orthography })}
            key={route.view ?? "rules"}
            view={route.view ?? "rules"}
            encoded={route.request}
            base={import.meta.env.BASE_URL}
            at={(view, request) => href({ tag: "rules", course: course.id, orthography: course.orthography, view, request })}
          />
        </Suspense>
      </CourseUiProvider>
    );
  }
  if (route.tag === "review-course") {
    const { course, manifest } = loaded.value;
    return sync === null ? (
      <Loading />
    ) : (
      <CourseUiProvider course={course}>
        <ReviewPage loaded={loaded.value} sync={sync} course={course} bundle={manifest.id} device={store.device} record={record} corrections={corrections} back={href({ tag: "review" })} />
      </CourseUiProvider>
    );
  }
  if (route.tag === "words") {
    const { course } = loaded.value;
    return (
      <CourseUiProvider course={course}>
        <WordsPage loaded={onLearnersTrack(loaded.value, log.state.track)} state={log.state} back={href({ tag: "course", course: course.id, orthography: course.orthography })} />
      </CourseUiProvider>
    );
  }
  if (route.tag === "grammar") {
    const { course } = loaded.value;
    return (
      <CourseUiProvider course={course}>
        <GrammarPage loaded={onLearnersTrack(loaded.value, log.state.track)} state={log.state} back={href({ tag: "course", course: course.id, orthography: course.orthography })} />
      </CourseUiProvider>
    );
  }
  if (route.tag === "reports") {
    const { course } = loaded.value;
    return (
      <CourseUiProvider course={course}>
        <ReportsPage loaded={loaded.value} store={store} version={version} back={href({ tag: "course", course: course.id, orthography: course.orthography })} />
      </CourseUiProvider>
    );
  }
  if (route.tag === "sentences") {
    const { course, manifest } = loaded.value;
    const back = href({ tag: "course", course: course.id, orthography: course.orthography });
    return (
      <CourseUiProvider course={course}>
        <SentencesPage course={course} bundle={manifest.id} device={store.device} record={record} corrections={corrections} back={back} review={DEBUG} />
      </CourseUiProvider>
    );
  }
  // Sessions plan on the learner's track (ADR 0162): its lessons, and review and distractors from its units. A
  // lesson or story of another track (a link, a reminder, a session left open before a switch) plans on its own.
  const sessionNode = route.tag === "story" ? route.node : route.tag === "session" && route.request.mode === "lesson" ? route.request.node : undefined;
  const sessionBase = playable ?? loaded.value;
  const sessionCourse = onLearnersTrack(sessionBase, (sessionNode === undefined ? undefined : trackOfNode(sessionBase.course, sessionNode)) ?? log.state.track);
  if (route.tag === "roleplay") {
    const back = href({ tag: "course", course: route.course, orthography: route.orthography });
    return (
      <CourseUiProvider course={loaded.value.course}>
        <RoleplayPage key={href(route)} course={loaded.value.course} scenario={route.scenario} account={account} status={ai} back={back} />
      </CourseUiProvider>
    );
  }
  if (game === null && gameConfig?.gate.policy !== "none") return <Loading />;
  if (route.tag === "story")
    return (
      <StorySession
        key={`${href(route)}@${String(visit)}`}
        loaded={sessionCourse}
        node={route.node}
        state={log.state}
        device={store.device}
        record={record}
        game={game}
        gameConfig={gameConfig}
        corrections={corrections}
        store={store}
        account={account}
        ai={ai}
      />
    );
  return (
    <Session
      key={`${href(route)}@${String(visit)}`}
      loaded={sessionCourse}
      request={route.request}
      state={log.state}
      device={store.device}
      record={record}
      store={store}
      account={account}
      ai={ai}
      speechTiers={speechTiers}
      game={game}
      gameConfig={gameConfig}
      corrections={corrections}
    />
  );
};
