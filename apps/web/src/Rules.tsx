/**
 * #/<course>/<orthography>/rules[/<request>] (debug mode): the rules explorer (@nabu/ui/data
 * RulesExplorer; @nabu/core/lesson rulesExplorer). It reads the lexicon's own files and the course's
 * profiles from lexicon-source/<course>.json beside the app (lexicon-source.ts), the dev server's
 * straight from packages/katantra/languages/ (with profiles/), so an edited rule shows once the files are read again. What
 * is explored is kept in the address (encodeExplore), so it can be linked to. A debug tool: the page is
 * its own chunk, and nothing a learner does realises or spells on the device. Nothing here is recorded.
 *
 * #/<course>/<orthography>/paradigms[/<request>] is the paradigm tables (@nabu/ui/data ParadigmTables; @nabu/core/lesson
 * paradigmTable) over the same files: several lexemes of one part of speech over every word the rules make of
 * them; a place opens in the explorer. The two pages link to each other.
 *
 * #/<course>/<orthography>/phrases[/<request>] is the phrase explorer (@nabu/ui/data PhraseExplorer; @nabu/core/lesson
 * explorePhrase): words joined by their relations, merged across words by language.yaml's `phrase`; a word opens in the
 * explorer. The three pages link to each other.
 *
 * #/lexicon/<lang>/rules[/<request>] (and /paradigms, /phrases) opens a lexicon no course uses (packages/katantra/languages/arb, ADR 0158) the same
 * way: lexicon-source/<lang>.json carries its files and profiles, and core `lexiconCourse` makes a
 * course view of them with no units, so nothing of a course loads.
 */
import numberingSystems from "@nabu/i18n/generated/numbering-systems.json" with { type: "json" };
import {
  decodeExplore,
  decodeParadigms,
  decodePhrase,
  encodeExplore,
  encodeParadigms,
  encodePhrase,
  isLexiconSource,
  lexiconCourse,
  type CourseView,
  type ExploreRequest,
  type LexiconSource,
  type ParadigmRequest,
  type PhraseRequest,
} from "@nabu/core/lesson";
import { CourseUiProvider, useTranslator } from "@nabu/ui";
import { ParadigmTables, PhraseExplorer, RulesExplorer } from "@nabu/ui/data";
import type { LoadedCourse } from "@nabu/ui/player";
import { useCallback, useEffect, useMemo, useState, type JSX } from "react";
import styles from "./App.module.css";

export interface RulesPageProps {
  /** The course whose lexicon is explored; or, with `lexicon`, none. */
  readonly loaded?: LoadedCourse | undefined;
  /** A lexicon no course uses (arb): its files and profiles make the page's course view. */
  readonly lexicon?: string | undefined;
  readonly back: string;
  /** The explorer, the paradigm tables or the phrase explorer. */
  readonly view: RulesView;
  /** The request the address names, encoded, if any (an explorer's or a table's, by `view`). */
  readonly encoded?: string | undefined;
  /** Where the app is served from: lexicon-source/ sits beside it. */
  readonly base: string;
  /** The address of a view with a request (none: the page with nothing picked). */
  readonly at: (view: RulesView, encoded: string | undefined) => string;
}

type RulesView = "rules" | "paradigms" | "phrases";

const TITLES = { rules: "rules.title", paradigms: "rules.paradigms.title", phrases: "rules.phrase.title" } as const;
const OPEN = { rules: "rules.open", paradigms: "rules.paradigms.open", phrases: "rules.phrase.open" } as const;
const VIEWS: readonly RulesView[] = ["rules", "paradigms", "phrases"];

/** The support orthography a lexicon's page glosses in. */
const SUPPORT = "en-Latn/standard";

const RulesPage = ({
  loaded,
  lexicon,
  back,
  view,
  encoded,
  base,
  at,
}: RulesPageProps): JSX.Element => {
  const t = useTranslator();
  const [source, setSource] = useState<LexiconSource | null | undefined>(
    undefined,
  );
  const id = loaded?.course.id ?? lexicon ?? "";
  // A lexicon's course view, made from its source once read; a course's own, loaded.
  const course = useMemo((): CourseView | null | undefined => {
    if (loaded !== undefined) return loaded.course;
    if (source === undefined) return undefined;
    if (source === null || lexicon === undefined) return null;
    const made = lexiconCourse(source, {
      language: lexicon,
      support: SUPPORT,
      numberingSystems,
    });
    return made.ok ? made.value : null;
  }, [loaded, lexicon, source]);
  const [request, setRequest] = useState<ExploreRequest | undefined>(() =>
    encoded === undefined || view !== "rules" ? undefined : decodeExplore(encoded),
  );
  const [tables, setTables] = useState<ParadigmRequest | undefined>(() =>
    encoded === undefined || view !== "paradigms" ? undefined : decodeParadigms(encoded),
  );
  const [phrase, setPhrase] = useState<PhraseRequest>(() => decodePhrase(encoded === undefined || view !== "phrases" ? "" : encoded));
  const read = useCallback(async (): Promise<void> => {
    try {
      const response = await fetch(`${base}lexicon-source/${id}.json`, {
        cache: "no-store",
      });
      const value = response.ok ? ((await response.json()) as unknown) : null;
      setSource(isLexiconSource(value) ? value : null);
    } catch {
      setSource(null);
    }
  }, [base, id]);
  useEffect(() => {
    void read();
  }, [read]);
  // The address follows what is explored, without a new history entry.
  const change = useCallback(
    (next: ExploreRequest | undefined): void => {
      setRequest(next);
      history.replaceState(
        history.state,
        "",
        at("rules", next === undefined ? undefined : encodeExplore(next)),
      );
    },
    [at],
  );
  const changeTables = useCallback(
    (next: ParadigmRequest | undefined): void => {
      setTables(next);
      history.replaceState(
        history.state,
        "",
        at("paradigms", next === undefined ? undefined : encodeParadigms(next)),
      );
    },
    [at],
  );
  const changePhrase = useCallback(
    (next: PhraseRequest): void => {
      setPhrase(next);
      const encodedPhrase = encodePhrase(next);
      history.replaceState(history.state, "", at("phrases", encodedPhrase === "" ? undefined : encodedPhrase));
    },
    [at],
  );
  const reload = (): void => {
    setSource(undefined);
    void read();
  };
  const page = (
    <main className={view === "paradigms" ? `${styles.page} ${styles.widePage}` : styles.page} data-rules-page={id} data-rules-view={view}>
      <p>
        <a className={styles.back} href={back}>
          {t.format(
            loaded === undefined ? "app.lessons.back" : "corrections.page.back",
          )}
        </a>
      </p>
      <h1 className={styles.heading}>{t.format(TITLES[view])}</h1>
      {VIEWS.filter((v) => v !== view).map((v) => (
        <p key={v}>
          <a className={styles.link} href={at(v, undefined)} data-rules-other={v}>
            {t.format(OPEN[v])}
          </a>
        </p>
      ))}
      {course === undefined ? (
        <p role="status">{t.format("player.loading")}</p>
      ) : course === null ? (
        <p role="alert">{t.format("rules.lexicon.unavailable")}</p>
      ) : view === "phrases" ? (
        <PhraseExplorer
          course={course}
          source={source}
          request={phrase}
          onRequest={changePhrase}
          onExplore={(r) => {
            location.hash = at("rules", encodeExplore(r));
          }}
          onReload={reload}
        />
      ) : view === "paradigms" ? (
        <ParadigmTables
          course={course}
          source={source}
          request={tables}
          onRequest={changeTables}
          onExplore={(r) => {
            location.hash = at("rules", encodeExplore(r));
          }}
          onReload={reload}
        />
      ) : (
        <RulesExplorer
          course={course}
          source={source}
          request={request}
          onRequest={change}
          onReload={reload}
        />
      )}
    </main>
  );
  // A course's page is wrapped in its course's UI where the app renders it; a lexicon's, here.
  return loaded === undefined && course !== undefined && course !== null ? (
    <CourseUiProvider course={course}>{page}</CourseUiProvider>
  ) : (
    page
  );
};

export default RulesPage;
