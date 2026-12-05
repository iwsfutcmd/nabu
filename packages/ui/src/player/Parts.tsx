/**
 * A word's parts as text (ADR 0152): a word as the course writes it, with what it means; a form by
 * its glossary entry. The card that builds a word lists them; the card that takes a word apart puts
 * each on a tile, and its feedback and the end of a session list the right ones.
 */
import { cardGloss, type WordPart } from "@nabu/core/lesson";
import { directionOf } from "@nabu/i18n";
import type { SchemeId } from "@nabu/schema";
import type { JSX } from "react";
import { useTranslator } from "../context.tsx";
import type { Marks } from "../marks.tsx";
import { T } from "../T.tsx";
import { GlossLabel } from "./Leipzig.tsx";
import styles from "./Player.module.css";

interface PartLabelProps {
  readonly part: WordPart;
  readonly ruby: SchemeId | false;
  readonly marks: Marks;
  /**
   * Show a bound lexeme as the piece it writes, over its gloss label (a whole-parts tile: -וֹ over 3SG.M), the shape
   * of a word's tile. Never where a word is built from its parts: the piece would hand the word over.
   */
  readonly pieces?: boolean | undefined;
}

/** A bound lexeme's piece with its join (- an affix, = a clitic) on the side it joins its base, in its own direction. */
const Piece = ({ part, ruby, marks }: Omit<PartLabelProps, "pieces">): JSX.Element | null => {
  if (part.piece === undefined) return null;
  const join = (
    <span className={styles.partJoin} aria-hidden="true">
      {part.clitic === true ? "=" : "-"}
    </span>
  );
  return (
    <span className={styles.partWord} dir={directionOf(part.piece.lang)} data-part-piece="">
      {part.before !== true && join}
      <T text={part.piece} ruby={ruby} marks={marks} />
      {part.before === true && join}
    </span>
  );
};

/**
 * A part as a card shows it: a word as the course writes it, with what it means; a form by its name; a zero as ∅, then
 * its meaning. With `pieces`, a bound lexeme as a word is shown: what it writes, then its label (or its first sense).
 */
export const PartLabel = ({ part, ruby, marks, pieces = false }: PartLabelProps): JSX.Element => {
  const t = useTranslator();
  if (pieces && part.text === undefined && part.piece !== undefined)
    return (
      <>
        <Piece part={part} ruby={ruby} marks={marks} />
        {part.label !== undefined ? <GlossLabel label={part.label} className={styles.partGloss} /> : <T text={cardGloss(part.gloss)} className={styles.partGloss} />}
      </>
    );
  return (
    <>
      {part.text !== undefined && <T text={part.text} ruby={ruby} marks={marks} className={styles.partWord} />}
      {part.text === undefined && part.zero === true && (
        <span className={styles.partWord} data-part-zero="">
          {t.format("player.parts.zero")}
        </span>
      )}
      <T text={part.gloss} className={part.text === undefined && part.zero !== true ? styles.partName : styles.partGloss} />
    </>
  );
};

interface PartsListProps {
  readonly parts: readonly WordPart[];
  /** The language the word is in: its script gives the list its direction. */
  readonly lang: string;
  readonly label: string;
  readonly ruby: SchemeId | false;
  readonly marks: Marks;
  readonly id?: string | undefined;
  /** A form the word has of itself (the Data page): marked, and said with `note`. */
  readonly ofItself?: string | undefined;
  readonly note?: string | undefined;
}

/**
 * A word's parts as a sum, one a line in the order they join (the word's own order), each after the
 * first marked +; the lines in the word's language's direction whatever the chrome's.
 */
export const PartsList = ({ parts, lang, label, ruby, marks, id, ofItself, note }: PartsListProps): JSX.Element => (
  <ul className={styles.parts} dir={directionOf(lang)} aria-label={label} id={id} data-parts="">
    {parts.map((part) => (
      <li
        key={part.id}
        className={styles.part}
        data-part={part.id}
        data-part-own={part.base === true ? "" : undefined}
        data-of-itself={part.id === ofItself ? "" : undefined}
      >
        <span className={styles.partBody}>
          <PartLabel part={part} ruby={ruby} marks={marks} />
          {part.id === ofItself && note !== undefined && <span className={styles.partNote}>{note}</span>}
        </span>
      </li>
    ))}
  </ul>
);
