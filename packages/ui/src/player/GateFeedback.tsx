/**
 * What a gate says once answered (ADR 0173 §3, §3a): passed or not, and what it tested, never the answer. A
 * miss of what it tests names the rule; a miss elsewhere says the rule held and the other words come back to
 * practise; a pass names the atom (the rule and where it acts). Names come from core `gateNames`, worded here
 * through the catalogs: a bound lexeme by its gloss label's abbreviations (`gloss.abbr.*`), a word as itself.
 */
import { gateMissOf } from "@nabu/core/learner";
import { gateNames, isCorrect, labelParts, type CourseView, type GateCondition, type GateName, type GateProduce, type GateUnderstand, type Outcome } from "@nabu/core/lesson";
import { orthographyName } from "@nabu/i18n";
import { Fragment, type JSX, type ReactNode } from "react";
import { useTranslator } from "../context.tsx";
import { CorrectIcon } from "../icons.tsx";
import { T } from "../T.tsx";
import { WithSlots } from "../WithWords.tsx";
import styles from "./Player.module.css";
import { schemeName } from "./Readings.tsx";
import type { SchemeId } from "@nabu/schema";

type Translator = ReturnType<typeof useTranslator>;

/** Nodes joined as a list in the UI's locale ("a, b and c"), each node where its placeholder stands. */
const ListOf = ({ items, type }: { readonly items: readonly ReactNode[]; readonly type: "conjunction" | "unit" }): JSX.Element => {
  const t = useTranslator();
  const marks = items.map((_, i) => `\uE000${i}\uE000`);
  const parts = new Intl.ListFormat(t.formattingLocale, { type, style: type === "unit" ? "narrow" : "long" }).formatToParts(marks);
  return (
    <>
      {parts.map((p, k) => (
        <Fragment key={k}>{p.type === "element" ? items[marks.indexOf(p.value)] : p.value}</Fragment>
      ))}
    </>
  );
};

/** A bound lexeme's label in words: dative; copula, third person, singular. */
const labelWords = (t: Translator, label: string): readonly string[] =>
  labelParts(label).flatMap((p) => ("abbr" in p ? [t.has(p.key) ? t.format(p.key) : p.abbr] : []));

/** A rule's name, or what a condition names, as a node of the message it goes into. */
const NameOf = ({ name, course }: { readonly name: GateName; readonly course: CourseView }): JSX.Element => {
  const t = useTranslator();
  switch (name.kind) {
    case "label":
      return <WithSlots id="player.gate.name.label" slots={{ label: <ListOf type="unit" items={labelWords(t, name.label)} /> }} />;
    case "word":
      return <WithSlots id="player.gate.name.word" slots={{ word: <T text={name.word} /> }} />;
    case "text":
      return <T text={name.text} />;
    case "writing":
      return <>{t.format("player.gate.name.writing", { orthography: name.scheme === undefined ? orthographyName(t, course, name.orthography) : schemeName(t, name.scheme) })}</>;
    case "reading":
      return <>{t.format("player.gate.name.reading", { scheme: schemeName(t, name.scheme as SchemeId) })}</>;
    case "unnamed":
      return <>{t.format("player.gate.name.unnamed")}</>;
  }
};

const ConditionOf = ({ condition, course }: { readonly condition: GateCondition; readonly course: CourseView }): JSX.Element => {
  const t = useTranslator();
  switch (condition.kind) {
    case "after":
    case "before":
      return <WithSlots id={condition.kind === "after" ? "player.gate.where.after" : "player.gate.where.before"} slots={{ what: <NameOf name={condition.what} course={course} /> }} />;
    case "elsewhere":
      return <>{t.format("player.gate.where.elsewhere")}</>;
    case "branch":
      return <T text={condition.text} />;
  }
};

export interface GateFeedbackProps {
  readonly ex: GateProduce | GateUnderstand;
  readonly outcome: Outcome;
  readonly course: CourseView;
}

export const GateFeedback = ({ ex, outcome, course }: GateFeedbackProps): JSX.Element => {
  const t = useTranslator();
  const names = gateNames(course, ex.gate.target);
  const rule = <NameOf name={names.rule} course={course} />;
  const passed = isCorrect(outcome.verdict);
  const miss = gateMissOf(ex, outcome, course.profiles);
  return (
    <div className={styles.gateFeedback} data-gate-feedback={passed ? "passed" : miss?.tested === false ? "missed-other" : "missed"} data-gate-target={ex.gate.target}>
      <p className={styles.feedbackHeadline}>
        {passed && (
          <span className={styles.correctIcon}>
            <CorrectIcon />
          </span>
        )}
        <span>{t.format(passed ? "player.gate.passed" : "player.gate.missed")}</span>
      </p>
      {passed ? (
        <p>
          {names.conditions.length === 0 ? (
            <WithSlots id="player.gate.passed-rule" slots={{ rule }} />
          ) : (
            <WithSlots id="player.gate.passed-atom" slots={{ rule, where: <ListOf type="conjunction" items={names.conditions.map((c, k) => <ConditionOf key={k} condition={c} course={course} />)} /> }} />
          )}
        </p>
      ) : (
        <>
          <p>{miss?.tested === false ? <WithSlots id="player.gate.missed-other" slots={{ rule }} /> : <WithSlots id="player.gate.missed-tested" slots={{ rule }} />}</p>
          <p className={styles.gateAbout}>{t.format("player.gate.comes-back")}</p>
        </>
      )}
    </div>
  );
};
