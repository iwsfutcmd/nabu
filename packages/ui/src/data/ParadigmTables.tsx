/**
 * Paradigm tables (debug mode, beside the rules explorer): several lexemes of one part of speech side by side over
 * every word the rules make of them, one column each. A row is a word made of the base and lexemes merged into it
 * (a cell, in a language that does not merge), named by the language's label for its cell, with those lexemes as
 * code; each place shows its spelling in every orthography and its lexical form with its boundaries, marked where
 * the course writes that word (agreeing with the rules or not) and where the rules give nothing. A place opens in
 * the rules explorer. Rows can be narrowed by the values of their cells; only the rows shown are realised.
 *
 * Everything shown is laid out in core (`paradigmCategories`, `defaultColumns`, `paradigmTable`, `rowFacets`,
 * `rowFilter`, `realiseRow`); ids and features are code, left to right; every text goes through <T>. Nothing here is
 * recorded.
 */
import {
  defaultColumns,
  NO_VALUE,
  paradigmCategories,
  paradigmTable,
  realiseRow,
  rowFacets,
  rowFilter,
  rulesExplorer,
  type CourseView,
  type ExploreRequest,
  type LexiconSource,
  type ParadigmPlace,
  type ParadigmRequest,
  type ParadigmTableRow,
  type RulesExplorer as Explorer,
} from "@nabu/core/lesson";
import { useMemo, useState, type JSX } from "react";
import { Button, Checkbox, Label, Radio, RadioGroup } from "react-aria-components";
import { useTranslator } from "../context.tsx";
import { CheckIcon } from "../icons.tsx";
import { T } from "../T.tsx";
import list from "../words/Words.module.css";
import data from "./Data.module.css";
import styles from "./ParadigmTables.module.css";
import { Code, ERROR_MESSAGES, LexemeLine, LexemePicker, type Translator } from "./RulesExplorer.tsx";
import explorerStyles from "./RulesExplorer.module.css";

export interface ParadigmTablesProps {
  readonly course: CourseView;
  /** The lexicon's own files with the course's profiles; null: not beside the app; undefined: still being read. */
  readonly source: LexiconSource | null | undefined;
  /** What is shown: none until a part of speech is picked. */
  readonly request: ParadigmRequest | undefined;
  /** Told each change: the page keeps it in its address. */
  readonly onRequest: (request: ParadigmRequest | undefined) => void;
  /** Opens a place in the rules explorer. */
  readonly onExplore: (request: ExploreRequest) => void;
  /** Reads the files again (after an edit to the rules), where the page can. */
  readonly onReload?: (() => void) | undefined;
}

/** Rows realised at first, and added by each "Show more". */
const ROWS = 60;

const OPTIONS = { blocking: "rules.option.blocking", pinned: "rules.option.pinned" } as const;

const Chip = ({ selected, onChange, children, ...marks }: { selected: boolean; onChange: (on: boolean) => void; children: JSX.Element | string; "data-value"?: string; "data-option"?: string }): JSX.Element => (
  <Checkbox className={data.chip} isSelected={selected} onChange={onChange} {...marks}>
    {({ isSelected }) => (
      <>
        <span className={data.box} aria-hidden="true">
          {isSelected && <CheckIcon size={14} />}
        </span>
        {children}
      </>
    )}
  </Checkbox>
);

/** A place: its spellings, its lexical form, and whether the course writes it; a button that opens it in the explorer. */
const Place = ({ t, place, onExplore }: { t: Translator; place: ParadigmPlace; onExplore: () => void }): JSX.Element => {
  const { result, attested } = place;
  const mark = attested === undefined ? undefined : attested.agrees ? "agrees" : "differs";
  return (
    <td className={styles.place} data-ok={result.ok ? "" : undefined} data-attested={mark}>
      <Button className={styles.placeButton} onPress={onExplore} data-action="paradigm-explore">
        {result.ok ? (
          <span className={styles.forms}>
            {result.spellings.map((s, i) =>
              s.spelling === undefined ? null : <T key={i} className={i === 0 ? styles.first : styles.other} text={s.spelling} />,
            )}
            <T className={styles.lexical} text={result.form} />
          </span>
        ) : (
          <span className={styles.error}>{t.format(ERROR_MESSAGES[result.error.kind])}</span>
        )}
        {mark !== undefined && (
          <span className={styles.attested} data-mark={mark}>
            {t.format(mark === "agrees" ? "rules.paradigms.attested" : "rules.paradigms.attested.differs", { items: attested?.items.length ?? 0 })}
          </span>
        )}
      </Button>
    </td>
  );
};

const Row = ({ t, explorer, table, row, options, onExplore }: { t: Translator; explorer: Explorer; table: ReturnType<typeof paradigmTable>; row: ParadigmTableRow; options: Pick<ParadigmRequest, "blocking" | "pinned">; onExplore: (r: ExploreRequest) => void }): JSX.Element => {
  const places = useMemo(() => realiseRow(explorer, table, row, options), [explorer, table, row, options.blocking, options.pinned]);
  return (
    <tr data-row={row.key}>
      <th scope="row" className={styles.rowHead}>
        {row.labels.map((label, i) => (
          <div key={i}>
            <T text={label} />
          </div>
        ))}
        {/* Ids and values are code: left to right whatever the chrome's direction. */}
        {row.unnamed.length > 0 && (
          <div>
            <span className={styles.lexemes} dir="ltr" data-unnamed="">
              {row.unnamed.map((v) => (
                <Code key={v} value={v} />
              ))}
            </span>
          </div>
        )}
        <div>
          <span className={styles.lexemes} dir="ltr">
            {[...row.before, ...row.after].map((l) => (
              <Code key={l} value={l.replace(/^lexeme:/u, "")} />
            ))}
          </span>
        </div>
      </th>
      {places.map((p, i) => (
        <Place key={i} t={t} place={p} onExplore={() => onExplore(p.request)} />
      ))}
    </tr>
  );
};

export const ParadigmTables = ({ course, source, request, onRequest, onExplore, onReload }: ParadigmTablesProps): JSX.Element => {
  const t = useTranslator();
  const explorer = useMemo(() => (source === undefined || source === null ? undefined : rulesExplorer(course, source)), [course, source]);
  const categories = useMemo(() => (explorer === undefined ? [] : paradigmCategories(explorer)), [explorer]);
  const [shown, setShown] = useState(ROWS);
  const table = useMemo(() => (explorer === undefined || request === undefined ? undefined : paradigmTable(explorer, request.pos, request.lexemes)), [explorer, request?.pos, request?.lexemes]);
  const facets = useMemo(() => (explorer === undefined || table === undefined ? [] : rowFacets(explorer, table)), [explorer, table]);
  const rows = useMemo(() => (table === undefined || request === undefined ? [] : table.rows.filter(rowFilter(request.filters))), [table, request?.filters]);
  const change = (patch: Partial<ParadigmRequest>): void => {
    if (request !== undefined) onRequest({ ...request, ...patch });
  };
  const pick = (pos: string): void => {
    if (explorer === undefined) return;
    setShown(ROWS);
    onRequest({ pos, lexemes: defaultColumns(explorer, pos), filters: {}, blocking: request?.blocking ?? true, pinned: request?.pinned ?? true });
  };
  const options = { blocking: request?.blocking ?? true, pinned: request?.pinned ?? true };

  return (
    <div className={explorerStyles.explorer} data-paradigm-tables={course.id}>
      <p className={list.muted}>{t.format("rules.paradigms.intro")}</p>
      {onReload !== undefined && (
        <p>
          <Button className={list.partsToggle} onPress={onReload} data-action="rules-reload">
            {t.format("rules.reload")}
          </Button>
        </p>
      )}
      {source === undefined && (
        <p className={list.muted} role="status">
          {t.format("rules.loading")}
        </p>
      )}
      {source === null && (
        <p className={data.notice} role="note" data-rules-missing="">
          {t.format("rules.source.missing")}
        </p>
      )}
      {explorer !== undefined && (
        <>
          <section className={explorerStyles.part} aria-labelledby="paradigms-pos">
            <h2 className={data.partTitle} id="paradigms-pos">
              {t.format("rules.paradigms.pos")}
            </h2>
            {categories.length === 0 ? (
              <p className={list.muted}>{t.format("rules.paradigms.pos.none")}</p>
            ) : (
              <RadioGroup className={explorerStyles.feature} value={request?.pos ?? null} onChange={pick} orientation="horizontal" aria-labelledby="paradigms-pos">
                <div className={list.radios}>
                  {categories.map((c) => (
                    <Radio key={c.pos} className={list.radio} value={c.pos} data-pos={c.pos}>
                      <Code value={c.pos} />
                    </Radio>
                  ))}
                </div>
              </RadioGroup>
            )}
          </section>
          {request !== undefined && table !== undefined && (
            <>
              <section className={explorerStyles.part} aria-labelledby="paradigms-columns">
                <h2 className={data.partTitle} id="paradigms-columns">
                  {t.format("rules.paradigms.columns")}
                </h2>
                <ul className={explorerStyles.around}>
                  {table.columns.map((c) => (
                    <li key={c.row.id.id} className={explorerStyles.attached} data-column={c.row.id.id}>
                      <LexemeLine lexeme={c} />
                      <Button className={list.partsToggle} onPress={() => change({ lexemes: request.lexemes.filter((l) => l !== c.row.id.id) })} data-action="paradigm-remove">
                        {t.format("rules.remove")}
                      </Button>
                    </li>
                  ))}
                </ul>
                <LexemePicker
                  t={t}
                  explorer={explorer}
                  label={t.format("rules.paradigms.add")}
                  field="paradigms-add"
                  browse={false}
                  among={explorer.lexemes.filter((l) => l.pos === request.pos && !request.lexemes.includes(l.row.id.id))}
                  onPick={(l) => change({ lexemes: [...request.lexemes, l.row.id.id] })}
                />
              </section>
              {facets.length > 0 && (
                <section className={explorerStyles.part} aria-labelledby="paradigms-filters">
                  <h2 className={data.partTitle} id="paradigms-filters">
                    {t.format("rules.paradigms.filters")}
                  </h2>
                  {facets.map((f) => {
                    const kept = request.filters[f.feature] ?? [];
                    return (
                      <div key={f.feature} className={styles.facet} role="group" aria-label={f.feature} data-feature={f.feature}>
                        <Label className={list.label}>
                          <Code value={f.feature} />
                        </Label>
                        <div className={data.chips}>
                          {f.values.map((v) => (
                            <Chip
                              key={v}
                              selected={kept.includes(v)}
                              onChange={(on) => {
                                setShown(ROWS);
                                change({ filters: { ...request.filters, [f.feature]: on ? [...kept, v] : kept.filter((x) => x !== v) } });
                              }}
                              data-value={v}
                            >
                              {v === NO_VALUE ? <span>{t.format("rules.paradigms.none")}</span> : <Code value={v} />}
                            </Chip>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </section>
              )}
              <section className={explorerStyles.part} aria-labelledby="paradigms-options">
                <h2 className={data.partTitle} id="paradigms-options">
                  {t.format("rules.options")}
                </h2>
                <div className={data.chips}>
                  {(["blocking", "pinned"] as const).map((o) => (
                    <Chip key={o} selected={request[o]} onChange={(on) => change({ [o]: on })} data-option={o}>
                      <span>{t.format(OPTIONS[o])}</span>
                    </Chip>
                  ))}
                </div>
              </section>
              <section className={explorerStyles.part} aria-labelledby="paradigms-table">
                <h2 className={data.partTitle} id="paradigms-table">
                  {t.format("rules.paradigms.table")}
                </h2>
                <p className={list.muted} role="status" data-rows={rows.length}>
                  {t.format(table.truncated ? "rules.paradigms.count.truncated" : "rules.paradigms.count", { shown: Math.min(shown, rows.length), rows: rows.length })}
                </p>
                {table.columns.length === 0 || rows.length === 0 ? (
                  <p className={list.muted}>{t.format("rules.paradigms.empty")}</p>
                ) : (
                  <div className={styles.scroll} tabIndex={0} role="region" aria-labelledby="paradigms-table">
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th scope="col" className={styles.rowHead}>
                            {t.format("rules.paradigms.word")}
                          </th>
                          {table.columns.map((c) => (
                            <th key={c.row.id.id} scope="col" className={styles.columnHead}>
                              {c.row.form === undefined ? <Code value={c.row.id.id} /> : <T className={styles.first} text={c.row.form} />}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.slice(0, shown).map((row) => (
                          <Row key={row.key} t={t} explorer={explorer} table={table} row={row} options={options} onExplore={onExplore} />
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {shown < rows.length && (
                  <p>
                    <Button className={list.partsToggle} onPress={() => setShown((n) => n + ROWS)} data-action="paradigm-more">
                      {t.format("rules.paradigms.more")}
                    </Button>
                  </p>
                )}
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
};
