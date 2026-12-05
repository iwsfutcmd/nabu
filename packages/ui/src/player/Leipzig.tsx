/**
 * A word's Leipzig line (ADR 0164; core `leipzigLine`): each piece its lexemes write, in the word's own direction, with
 * its gloss under it, a bound lexeme's label in small capitals (each abbreviation named on hover and to a screen reader,
 * `gloss.abbr.*`), any other lexeme by what it means; one that writes nothing with the piece that says it. Pieces join with - (= for a clitic) on both lines, as
 * Leipzig writes them. A word the compiler could not part stands whole over its glosses joined by ".".
 */
import { labelParts, type LeipzigCell, type LeipzigLine as Line } from "@nabu/core/lesson";
import { directionOf } from "@nabu/i18n";
import type { SchemeId } from "@nabu/schema";
import { Fragment, type JSX } from "react";
import { useTranslator } from "../context.tsx";
import type { Marks } from "../marks.tsx";
import { T } from "../T.tsx";
import styles from "./Gloss.module.css";

/** An abbreviation, with its name where the catalog has one. */
const Abbr = ({ abbr, name }: { readonly abbr: string; readonly name: string | undefined }): JSX.Element => (
  <abbr title={name} aria-label={name}>
    {abbr}
  </abbr>
);

/** A bound lexeme's gloss label (3SG, PRS) as its abbreviations in small capitals, each named. */
export const GlossLabel = ({ label, className }: { readonly label: string; readonly className?: string | undefined }): JSX.Element => {
  const t = useTranslator();
  return (
    <span className={className === undefined ? styles.lineLabel : `${styles.lineLabel} ${className}`} dir="ltr" data-gloss-label={label}>
      {labelParts(label).map((p, k) =>
        "sign" in p ? (
          <Fragment key={k}>{p.sign}</Fragment>
        ) : (
          <Abbr key={k} abbr={p.abbr} name={t.has(p.key) ? t.format(p.key) : undefined} />
        ),
      )}
    </span>
  );
};

/** The direction a cell's glosses run: their meanings' language's, else left to right (labels are Latin abbreviations). */
const glossDirection = (cell: LeipzigCell): "ltr" | "rtl" => {
  const meaning = cell.gloss.find((g) => "meaning" in g);
  return meaning !== undefined && "meaning" in meaning ? directionOf(meaning.meaning.lang) : "ltr";
};

const Cell = ({ cell, first, ruby, marks }: { readonly cell: LeipzigCell; readonly first: boolean; readonly ruby: SchemeId | false; readonly marks: Marks }): JSX.Element => {
  const t = useTranslator();
  const join = first ? undefined : cell.clitic === true ? "=" : "-";
  return (
    <li className={styles.lineCell} data-line-cell={cell.lexemes.join(" ")} data-line-zero={cell.text === undefined ? "" : undefined}>
      <span className={styles.linePiece}>
        {join !== undefined && (
          <span className={styles.lineJoin} aria-hidden="true">
            {join}
          </span>
        )}
        {cell.text !== undefined ? <T text={cell.text} ruby={ruby} marks={marks} /> : <span data-part-zero="">{t.format("player.parts.zero")}</span>}
      </span>
      <span className={styles.lineGloss}>
        {join !== undefined && (
          <span className={styles.lineJoin} aria-hidden="true">
            {join}
          </span>
        )}
        {/* The glosses in the support language's direction, set apart from the word's: an English gloss under a Hebrew
            piece reads middle.CONS.SG, never CONS.SG.middle. The join stays in the word's direction, beside the piece it joins. */}
        <span className={styles.lineGlossText} dir={glossDirection(cell)} data-line-gloss="">
          {cell.gloss.map((g, k) => (
            <Fragment key={k}>
              {k > 0 && "."}
              {"label" in g ? <GlossLabel label={g.label} /> : <T text={g.meaning} />}
            </Fragment>
          ))}
        </span>
      </span>
    </li>
  );
};

/** The line, in the word's language's direction whatever the chrome's. */
export const LeipzigLine = ({ line, lang, label, ruby, marks }: { readonly line: Line; readonly lang: string; readonly label: string; readonly ruby: SchemeId | false; readonly marks: Marks }): JSX.Element => (
  <ol className={styles.line} dir={directionOf(lang)} aria-label={label} data-leipzig="" data-leipzig-whole={line.whole === true ? "" : undefined}>
    {line.cells.map((cell, k) => (
      <Cell key={k} cell={cell} first={k === 0} ruby={ruby} marks={marks} />
    ))}
  </ol>
);
