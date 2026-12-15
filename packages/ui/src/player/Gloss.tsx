/**
 * Tap-for-gloss (Phase 6), in stories and lessons (P1). A tapped word runs the course glossary
 * (`glossTokens` through @nabu/core/story's `glossAt`: longest match, exact and folded passes), so a
 * vocalized word finds its unvocalized entry. What it means opens in a dialog (ADR 0157, amending
 * ADR 0043's panel under the text): the word with its reading, each entry, and each entry's forms
 * (core `lexemeForms`: its paradigm's cells, or the forms the course writes), the tapped word's own
 * marked; where each entry is said, and the words said elsewhere for its meaning (ADR 0177: core `whereSaid`,
 * `counterparts`). Matching and forms are core's, never redone here. A meaning's row (GlossEntry) also says,
 * in the feedback on a wrong answer, what a wrong word means (P3).
 */
import { counterparts, formCellAt, leipzigLine, lexemeForms, madeOf, otherReadingsAt, whereSaid, type CourseView, type Counterpart, type LeipzigLine as Line, type LexemeForms, type WhereSaid, type WordPart } from "@nabu/core/lesson";
import { courseGlossary, glossAt, glossLine, type Gloss } from "@nabu/core/story";
import { wordAt } from "@nabu/core/text";
import { directionOf } from "@nabu/i18n";
import type { SchemeId, TaggedText } from "@nabu/schema";
import { useId, useMemo, useState, type JSX, type ReactNode } from "react";
import { Button, Dialog, Heading, Modal } from "react-aria-components";
import { useTranslator } from "../context.tsx";
import { Headword } from "../Headword.tsx";
import { CloseIcon } from "../icons.tsx";
import { FadeReadings, type Marks } from "../marks.tsx";
import { T } from "../T.tsx";
import { LeipzigLine } from "./Leipzig.tsx";
import { PartsList } from "./Parts.tsx";
import { chromeClass, useChrome } from "../UiRoot.tsx";
import { registerName } from "./registers.ts";
import styles from "./Gloss.module.css";
import playerStyles from "./Player.module.css";

/** A tapped word: which text of the card (`key`), the text, and the token. */
export interface WordTap {
  readonly key: string;
  readonly text: TaggedText;
  readonly token: number;
}

/** The tapped word as written, one token of its text (the panel's headword), if it is a word. */
export const wordOf = (tap: Pick<WordTap, "text" | "token"> | undefined): TaggedText | undefined => (tap === undefined ? undefined : wordAt(tap.text, tap.token));

/** What a tapped word means, by the course glossary. */
export const useGlosses = (course: CourseView, tap: Pick<WordTap, "text" | "token"> | undefined): readonly Gloss[] => {
  const glossary = useMemo(() => courseGlossary(course), [course]);
  return useMemo(() => (tap === undefined ? [] : glossAt(course, glossary, glossLine(course, glossary, tap.text), tap.text, tap.token)), [course, glossary, tap]);
};

export interface GlossEntryProps {
  readonly gloss: Gloss;
  /** The reading layer the entry's form shows. */
  readonly ruby: SchemeId | false;
  readonly marks: Marks;
  /** More to say of the entry, after its meaning (feedback: the form a word is pinned as, P3). */
  readonly note?: ReactNode;
}

/** One meaning, in a GlossList: the entry's form, then what it means, and whether it is a phrase the word is in. */
export const GlossEntry = ({ gloss: g, ruby, marks, note }: GlossEntryProps): JSX.Element => {
  const t = useTranslator();
  return (
    <div className={styles.glossEntry} data-gloss-id={g.id}>
      <dt>
        {g.unwritten === true ? (
          <span className={styles.glossNote} data-gloss-unwritten="">
            {t.format("story.gloss.unwritten")}
          </span>
        ) : (
          <Headword text={g.form} parts={g.lemma === undefined ? (g.principalParts ?? []) : []} ruby={ruby} marks={marks} />
        )}
      </dt>
      <dd>
        {g.meaning !== undefined && <T text={g.meaning} />}
        {/* A part of the word needs no note: the dialog's heading is the word, its entries its parts. */}
        {g.span === "phrase" && <span className={styles.glossNote}>{t.format("story.gloss.phrase")}</span>}
        {g.lemma !== undefined && (
          <span className={styles.glossNote} data-gloss-lemma="">
            {t.format("story.gloss.lemma")} <Headword text={g.lemma} parts={g.principalParts ?? []} ruby={ruby} marks={marks} />
          </span>
        )}
        {note}
      </dd>
    </div>
  );
};

/** The list GlossEntry rows go in. */
export const GlossList = ({ children }: { readonly children: ReactNode }): JSX.Element => <dl className={styles.glossList}>{children}</dl>;

/** The form a word is pinned as (ADR 0076), after its meaning: "present tense: you (tú)". */
export const FormNote = ({ id, meaning }: { readonly id: string; readonly meaning: TaggedText }): JSX.Element => (
  <span className={styles.glossNote} data-gloss-form={id}>
    <T text={meaning} />
  </span>
);

/** Another reading of a tapped word's spelling (ADR 0140): the reading as text, and what that word means. */
export interface OtherReading {
  readonly reading: TaggedText;
  readonly meaning: TaggedText | undefined;
}

/**
 * The other readings the course gives a tapped word's spelling in the reading scheme shown (ADR 0140:
 * اوزوم üzüm "grape" is also özüm "myself"). None for a spelling read one way, or without a scheme.
 */
export const useOtherReadings = (course: CourseView, tap: Pick<WordTap, "text" | "token"> | undefined, scheme: SchemeId | false): readonly OtherReading[] =>
  useMemo(() => (tap === undefined || scheme === false ? [] : otherReadingsAt(course, scheme, tap.text, tap.token)), [course, tap, scheme]);

/**
 * Each entry's forms (ADR 0157): an entry for a lexeme the word writes (not a phrase, not a part the
 * script leaves unwritten), with the form the tapped token writes it in; only where it has more than
 * one form, so a word with one form is its entry alone.
 */
export interface EntryForms {
  readonly gloss: Gloss;
  readonly forms: LexemeForms;
  /** The cell the tapped word stands in, among the rows (`formCellAt`). */
  readonly current: string | undefined;
}

/** The forms of what a tapped word writes, by entry (`lexemeForms`), each lexeme once. */
export const useEntryForms = (course: CourseView, tap: Pick<WordTap, "text" | "token"> | undefined, glosses: readonly Gloss[]): readonly EntryForms[] =>
  useMemo(() => {
    if (tap === undefined) return [];
    const seen = new Set<string>();
    return glosses.flatMap((gloss): EntryForms[] => {
      if (gloss.span === "phrase" || gloss.unwritten === true || seen.has(gloss.id)) return [];
      seen.add(gloss.id);
      const forms = lexemeForms(course, gloss.id, tap.text.orthography);
      if (forms === undefined || forms.rows.length < 2) return [];
      return [{ gloss, forms, current: formCellAt(course, tap.text, tap.token, gloss.id) }];
    });
  }, [course, tap, glosses]);

/** One entry's forms, as a table: each form (the ways it is written), and what the language calls it. */
const FormsTable = ({ entry, named, ruby, marks }: { readonly entry: EntryForms; readonly named: boolean; readonly ruby: SchemeId | false; readonly marks: Marks }): JSX.Element => {
  const t = useTranslator();
  const heading = useId();
  const lemma = entry.gloss.lemma ?? entry.gloss.form;
  return (
    <section className={styles.forms} aria-labelledby={heading} data-gloss-forms={entry.gloss.id} data-forms-source={entry.forms.source}>
      <h3 className={styles.formsHeading} id={heading}>
        {t.format("story.gloss.forms")}
        {/* Where the word writes several lexemes with forms, which one's these are. */}
        {named && <T className={styles.formsOf} text={lemma} ruby={ruby} marks={marks} />}
      </h3>
      <table className={styles.formsTable}>
        <tbody>
          {entry.forms.rows.map((row) => {
            const current = row.cell === entry.current;
            return (
              <tr
                key={row.cell}
                className={current ? styles.currentForm : undefined}
                aria-current={current ? "true" : undefined}
                data-form-cell={row.cell}
                data-current={current ? "" : undefined}
                data-attested={row.attested ? "" : undefined}
              >
                <th scope="row" className={styles.form}>
                  {/* The ways a form is written, as one run in the text's own direction (from its script, as
                      Headword sets its parts): each set off by a rule the stylesheet draws between them. */}
                  <span className={styles.formWays} dir={directionOf((row.texts[0] ?? entry.gloss.form).lang)} data-form-ways={row.texts.length}>
                    {row.texts.map((text, i) => (
                      <T key={i} {...(i > 0 && { className: styles.formVariant })} text={text} ruby={ruby} marks={marks} />
                    ))}
                  </span>
                </th>
                <td className={styles.formLabel}>
                  {row.label !== undefined && <T text={row.label} />}
                  {current && (
                    <span className={styles.glossNote} data-form-current="">
                      {t.format("story.gloss.current")}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
};

/** Where each entry is said, and the words said elsewhere for its meaning (ADR 0177), each lexeme once. */
export interface EntryWhere {
  readonly gloss: Gloss;
  readonly where: WhereSaid;
  readonly others: readonly Counterpart[];
}

export const useEntryWhere = (course: CourseView, tap: Pick<WordTap, "text" | "token"> | undefined, glosses: readonly Gloss[]): ReadonlyMap<string, EntryWhere> =>
  useMemo(() => {
    const out = new Map<string, EntryWhere>();
    if (tap === undefined) return out;
    for (const gloss of glosses) {
      if (gloss.span === "phrase" || out.has(gloss.id)) continue;
      const where = whereSaid(course, gloss.id);
      if (where === undefined) continue;
      out.set(gloss.id, { gloss, where, others: counterparts(course, gloss.id, tap.text.orthography) });
    }
    return out;
  }, [course, tap, glosses]);

/** Where a word is said, as its language names it ("krama inggil"), or by its registers and varieties ("said in ngoko lugu and ngoko alus"). */
const WhereNote = ({ where }: { readonly where: WhereSaid }): JSX.Element => {
  const t = useTranslator();
  if (where.kind === "named") {
    return (
      <span className={styles.glossNote} data-gloss-where="named">
        <T text={where.name} />
      </span>
    );
  }
  if (where.kind === "anywhere") {
    return (
      <span className={styles.glossNote} data-gloss-where="anywhere">
        {t.format("story.gloss.where.anywhere")}
      </span>
    );
  }
  const varieties = new Intl.DisplayNames(t.formattingLocale, { type: "language" });
  const places = [...(where.scope.registers ?? []).map((r) => registerName(t, r)), ...(where.scope.varieties ?? []).map((v) => varieties.of(v) ?? v)];
  return (
    <span className={styles.glossNote} data-gloss-where="scope">
      {t.format("story.gloss.where.in", { places: new Intl.ListFormat(t.formattingLocale, { type: "conjunction" }).format(places) })}
    </span>
  );
};

/** Whether an entry says where it is said: where that is limited or named, or beside words said elsewhere (adhi beside rayi). */
const showsWhere = (entry: EntryWhere | undefined): entry is EntryWhere => entry !== undefined && (entry.where.kind !== "anywhere" || entry.others.length > 0);

/** The words said elsewhere for an entry's meaning (ADR 0177): each as the course writes it, where it is said and what it means. */
const Counterparts = ({ entry, named, ruby, marks }: { readonly entry: EntryWhere; readonly named: boolean; readonly ruby: SchemeId | false; readonly marks: Marks }): JSX.Element => {
  const t = useTranslator();
  const heading = useId();
  return (
    <section className={styles.forms} aria-labelledby={heading} data-gloss-counterparts={entry.gloss.id}>
      <h3 className={styles.formsHeading} id={heading}>
        {t.format("story.gloss.counterparts")}
        {named && <T className={styles.formsOf} text={entry.gloss.lemma ?? entry.gloss.form} ruby={ruby} marks={marks} />}
      </h3>
      <GlossList>
        {entry.others.map((other) => (
          <div key={other.id} className={styles.glossEntry} data-gloss-counterpart={other.id}>
            {/* A bound lexeme that writes nothing alone (-ipun) is shown by its meaning, which names it. */}
            <dt>{other.text !== undefined ? <T text={other.text} ruby={ruby} marks={marks} /> : other.meaning !== undefined && <T text={other.meaning} />}</dt>
            <dd>
              {other.text !== undefined && other.meaning !== undefined && <T text={other.meaning} />}
              <WhereNote where={other.where} />
            </dd>
          </div>
        ))}
      </GlossList>
    </section>
  );
};

/** What each entry the tapped word writes is made of, where the lexicon lists it (ADR 0163: core `madeOf`), each lexeme once. */
export const useMadeOf = (course: CourseView, glosses: readonly Gloss[]): readonly { readonly gloss: Gloss; readonly parts: readonly WordPart[] }[] =>
  useMemo(() => {
    const seen = new Set<string>();
    return glosses.flatMap((gloss) => {
      if (gloss.span === "phrase" || gloss.unwritten === true || seen.has(gloss.id)) return [];
      seen.add(gloss.id);
      const parts = madeOf(course, gloss.id);
      return parts === undefined ? [] : [{ gloss, parts }];
    });
  }, [course, glosses]);

/** An entry's parts (ADR 0163), as a sum under a heading; named where the word writes several lexemes that have them. */
const MadeOf = ({ gloss, parts, lang, named, ruby, marks }: { readonly gloss: Gloss; readonly parts: readonly WordPart[]; readonly lang: string; readonly named: boolean; readonly ruby: SchemeId | false; readonly marks: Marks }): JSX.Element => {
  const t = useTranslator();
  const heading = useId();
  return (
    <section className={styles.forms} aria-labelledby={heading} data-gloss-made-of={gloss.id}>
      <h3 className={styles.formsHeading} id={heading}>
        {t.format("story.gloss.made-of")}
        {named && <T className={styles.formsOf} text={gloss.lemma ?? gloss.form} ruby={ruby} marks={marks} />}
      </h3>
      <PartsList parts={parts} lang={lang} label={t.format("story.gloss.made-of")} ruby={ruby} marks={marks} />
    </section>
  );
};

/** The tapped word's Leipzig line (ADR 0164: core `leipzigLine`), where it is made of several lexemes, or none. */
export const useLeipzigLine = (course: CourseView, tap: Pick<WordTap, "text" | "token"> | undefined): Line | undefined =>
  useMemo(() => (tap === undefined ? undefined : leipzigLine(course, tap.text, tap.token)), [course, tap]);

/** The tapped word's pieces, each glossed (ADR 0164), under a heading: in place of ADR 0159's parts list. */
const WordLine = ({ line, lang, ruby, marks }: { readonly line: Line; readonly lang: string; readonly ruby: SchemeId | false; readonly marks: Marks }): JSX.Element => {
  const t = useTranslator();
  const heading = useId();
  return (
    <section className={styles.forms} aria-labelledby={heading} data-gloss-parts="">
      <h3 className={styles.formsHeading} id={heading}>
        {t.format("story.gloss.parts")}
      </h3>
      <LeipzigLine line={line} lang={lang} label={t.format("story.gloss.parts")} ruby={ruby} marks={marks} />
    </section>
  );
};

export interface GlossContentProps {
  readonly course: CourseView;
  /** The word tapped (its text and token), or none: the dialog is closed. */
  readonly tap: Pick<WordTap, "text" | "token"> | undefined;
  readonly glosses: readonly Gloss[];
  /** The reading layer the word and the entries' forms show. */
  readonly ruby: SchemeId | false;
  readonly marks: Marks;
  /** The other readings of the tapped word's spelling (ADR 0140, `useOtherReadings`), each with what it means. */
  readonly also?: readonly OtherReading[] | undefined;
  /** Closing it (its button, Escape, a press outside): the word is no longer tapped. */
  readonly onClose: () => void;
  /**
   * Debug mode: a link to a lexeme's entry on the course's Data page (the app's), given a lexeme id. Each entry
   * then shows its id and a button that copies the link, as a card does (DebugCard).
   */
  readonly entryLink?: ((id: string) => string) | undefined;
}

type Copy = { readonly tag: "idle" } | { readonly tag: "copied" } | { readonly tag: "shown"; readonly url: string };

/**
 * Debug mode: an entry's lexeme id and a button that copies a link to it on the Data page (issue #115). A copy goes
 * to the clipboard; where the clipboard is shut, the link shows in a field to copy.
 */
const EntryLink = ({ id, link }: { readonly id: string; readonly link: (id: string) => string }): JSX.Element => {
  const t = useTranslator();
  const [copy, setCopy] = useState<Copy>({ tag: "idle" });
  const copyLink = async (): Promise<void> => {
    const url = link(id);
    try {
      await navigator.clipboard.writeText(url);
      setCopy({ tag: "copied" });
    } catch {
      setCopy({ tag: "shown", url });
    }
  };
  return (
    <span className={`${playerStyles.muted} ${playerStyles.debugCard} ${styles.glossDebug}`} data-gloss-debug={id}>
      {/* An id is code: left to right, whatever the chrome's direction. */}
      <code className={playerStyles.debugId} dir="ltr">
        <span className={playerStyles.debugIdPart}>{id}</span>
      </code>
      <button type="button" className={playerStyles.textButton} onClick={() => void copyLink()} data-action="copy-entry-link">
        {t.format(copy.tag === "copied" ? "debug.gloss.copied" : "debug.gloss.copy")}
      </button>
      {copy.tag === "shown" && (
        <input
          className={playerStyles.debugLink}
          readOnly
          dir="ltr"
          value={copy.url}
          aria-label={t.format("debug.gloss.link")}
          onFocus={(e) => e.currentTarget.select()}
          data-entry-link=""
        />
      )}
    </span>
  );
};

/**
 * What the dialog says of a tapped word, in the chrome's lang and dir (the dialog is portalled out
 * of the app's root); each text in it takes its own from its tag (<T>). Its title is the word as
 * tapped, with its reading even where readings fade (ADR 0131: this is where a word is looked up);
 * then each entry (with where it is said, ADR 0177), the lexemes the word is made of by merging (ADR 0159), what the
 * entries are made of (ADR 0163), the words said elsewhere for each entry's meaning (ADR 0177), the entries' forms, and
 * the spelling's other readings.
 */
export const GlossContent = ({ course, tap, glosses, ruby, marks, also = [], onClose, entryLink }: GlossContentProps): JSX.Element => {
  const t = useTranslator();
  const chrome = useChrome();
  const word = wordOf(tap);
  const forms = useEntryForms(course, tap, glosses);
  const made = useMadeOf(course, glosses);
  const line = useLeipzigLine(course, tap);
  const where = useEntryWhere(course, tap, glosses);
  const others = [...where.values()].filter((e) => e.others.length > 0);
  return (
    <div className={styles.dialogBody} lang={chrome.lang} dir={chrome.dir}>
      <div className={styles.dialogHeader}>
        <Heading slot="title" className={styles.glossWord} data-gloss-word="">
          {word === undefined ? (
            t.format("story.gloss.label")
          ) : (
            <FadeReadings on={false}>
              <T text={word} ruby={ruby} marks={marks} />
            </FadeReadings>
          )}
        </Heading>
        <Button className={playerStyles.iconButton} onPress={onClose} aria-label={t.format("story.gloss.close")} data-action="close-gloss">
          <CloseIcon />
        </Button>
      </div>
      {glosses.length === 0 ? (
        <p className={styles.glossHint}>{t.format("story.gloss.none")}</p>
      ) : (
        // A tapped word's readings show here even where readings fade (ADR 0131): this is where it is looked up.
        <FadeReadings on={false}>
          <GlossList>
            {glosses.map((g, i) => {
              const at = g.span === "phrase" ? undefined : where.get(g.id);
              const note = (
                <>
                  {showsWhere(at) && <WhereNote where={at.where} />}
                  {entryLink !== undefined && <EntryLink id={g.id} link={entryLink} />}
                </>
              );
              return <GlossEntry key={i} gloss={g} ruby={ruby} marks={marks} note={note} />;
            })}
          </GlossList>
          {line !== undefined && tap !== undefined && <WordLine line={line} lang={tap.text.lang} ruby={ruby} marks={marks} />}
          {made.map((m) => (
            <MadeOf key={m.gloss.id} gloss={m.gloss} parts={m.parts} lang={tap?.text.lang ?? m.gloss.form.lang} named={made.length > 1} ruby={ruby} marks={marks} />
          ))}
          {others.map((entry) => (
            <Counterparts key={entry.gloss.id} entry={entry} named={others.length > 1} ruby={ruby} marks={marks} />
          ))}
          {forms.map((entry) => (
            <FormsTable key={entry.gloss.id} entry={entry} named={forms.length > 1} ruby={ruby} marks={marks} />
          ))}
        </FadeReadings>
      )}
      {also.length > 0 && (
        // The same spelling read otherwise elsewhere in the course (ADR 0140).
        <div className={styles.glossAlso} data-gloss-also="">
          <p className={styles.glossNote}>{t.format("story.gloss.also")}</p>
          <GlossList>
            {also.map((r, i) => (
              <div key={i} className={styles.glossEntry} data-gloss-reading="">
                <dt>
                  <T text={r.reading} />
                </dt>
                <dd>{r.meaning !== undefined && <T text={r.meaning} />}</dd>
              </div>
            ))}
          </GlossList>
        </div>
      )}
    </div>
  );
};

/**
 * What a tapped word means, in a modal dialog (ADR 0157, amending ADR 0043's panel under the text):
 * open while a word is tapped; closing it (its button, Escape, a press outside) gives the focus back
 * to the word. It is chrome, horizontal whatever the text's writing mode.
 */
export const GlossDialog = (props: GlossContentProps): JSX.Element => {
  const chrome = useChrome();
  return (
    <Modal
      className={playerStyles.modal}
      isOpen={props.tap !== undefined}
      isDismissable
      onOpenChange={(isOpen) => {
        if (!isOpen) props.onClose();
      }}
    >
      <Dialog className={`${styles.dialog} ${chromeClass}`} style={chrome.style} data-gloss-panel="" data-gloss-open="">
        <GlossContent {...props} />
      </Dialog>
    </Modal>
  );
};

/** A story says its words can be tapped (ADR 0043), where its panel used to wait for one. */
export const GlossHint = (): JSX.Element => {
  const t = useTranslator();
  return (
    <p className={styles.glossHint} data-gloss-hint="">
      {t.format("story.gloss.hint")}
    </p>
  );
};
