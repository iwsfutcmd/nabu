/**
 * #/<course>/<orthography>/grammar: how far the learner is through the course's closed classes (ADR 0162
 * amendment), the grammar words a closed-first track teaches first: a finite list with a real end. Core
 * `closedProgress` says each one's status from the device's log, grouped by part of speech in the course's
 * order, and how many of the closed phase's lessons are done. Nothing here is recorded.
 */
import { closedProgress, type ClosedItem, type ClosedStatus, type LearnerState } from "@nabu/core/learner";
import type { MessageId } from "@nabu/i18n";
import { T, useTranslator } from "@nabu/ui";
import type { LoadedCourse } from "@nabu/ui/player";
import { useMemo, type CSSProperties, type JSX } from "react";
import styles from "./App.module.css";
import { facetsOffOf, offNow } from "./breaks.ts";

const STATUS_MESSAGE: Readonly<Record<ClosedStatus, MessageId>> = {
  known: "grammar.status.known",
  learning: "grammar.status.learning",
  new: "grammar.status.new",
  zero: "grammar.status.zero",
};

/** A group's heading: a part of speech's (UD) or the bound lexemes'; any other, "other grammar words". */
const GROUPS = ["PRON", "DET", "ADP", "AUX", "CCONJ", "SCONJ", "PART", "NUM", "ADV", "ADJ", "VERB", "INTJ", "NOUN", "PROPN", "bound"] as const;
const groupMessage = (group: string): MessageId => ((GROUPS as readonly string[]).includes(group) ? (`grammar.group.${group}` as MessageId) : "grammar.group.other");

const Item = ({ item }: { readonly item: ClosedItem }): JSX.Element => {
  const t = useTranslator();
  return (
    <li className={styles.grammarItem} data-grammar-item={item.lexeme} data-status={item.status}>
      {item.form !== undefined && <T className={styles.grammarForm} text={item.form} />}
      {item.gloss !== undefined && <T className={styles.grammarGloss} text={item.gloss} />}
      <span className={styles.grammarStatus}>{t.format(STATUS_MESSAGE[item.status])}</span>
    </li>
  );
};

export const GrammarPage = ({ loaded, state, back }: { readonly loaded: LoadedCourse; readonly state: LearnerState; readonly back: string }): JSX.Element => {
  const t = useTranslator();
  const { course } = loaded;
  // Listening turned off for good is asked of no word (D41): a word is known by the skills still asked.
  const facetsOff = facetsOffOf(offNow());
  const progress = useMemo(() => closedProgress(course, state, facetsOff), [course, state, facetsOff]);
  const share = progress.total === 0 ? 0 : progress.known / progress.total;
  const lessons = progress.units.reduce((sum, u) => sum + u.lessons, 0);
  const done = progress.units.reduce((sum, u) => sum + u.done, 0);
  return (
    <main className={styles.page} data-grammar-page={course.id}>
      <p>
        <a className={styles.back} href={back}>
          {t.format("corrections.page.back")}
        </a>
      </p>
      <h1 className={styles.heading}>{t.format("grammar.title")}</h1>
      <p>{t.format("grammar.intro")}</p>
      <section className={styles.grammarSummary} data-known={progress.known} data-total={progress.total}>
        <p className={styles.grammarTotal}>{t.format("grammar.known", { known: progress.known, total: progress.total })}</p>
        <span
          className={styles.track}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={progress.total}
          aria-valuenow={progress.known}
          aria-label={t.format("grammar.title")}
          style={{ "--nabu-progress": `${Math.round(share * 100)}%` } as CSSProperties}
        >
          <span className={styles.fill} />
        </span>
        <p className={styles.count}>
          {t.format("grammar.learning", { count: progress.learning })} · {t.format("grammar.new", { count: progress.new })}
        </p>
      </section>
      {progress.units.length > 0 && (
        <section data-grammar-units="">
          <h2>{t.format("grammar.units", { done, lessons })}</h2>
          <ol className={styles.grammarUnits}>
            {progress.units.map((u, i) => (
              <li key={u.unit} data-grammar-unit={u.unit} data-done={u.done === u.lessons}>
                {u.title === undefined ? t.format("corrections.page.unit", { number: i + 1 }) : <T text={u.title} />}
                <span className={styles.count}> {t.format("grammar.unit.lessons", { done: u.done, lessons: u.lessons })}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
      {progress.groups.map((g) => (
        <section key={g.group} data-grammar-group={g.group}>
          <h2>
            {t.format(groupMessage(g.group))}
            <span className={styles.count}>
              {" "}
              {t.format("grammar.group.known", { known: g.items.filter((i) => i.status === "known").length, count: g.items.filter((i) => i.status !== "zero").length })}
            </span>
          </h2>
          <ul className={styles.grammarList}>
            {g.items.map((item) => (
              <Item key={item.lexeme} item={item} />
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
};
