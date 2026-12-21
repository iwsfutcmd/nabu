/**
 * The phrase explorer (debug mode): words joined by their relations put through the language's one merge across words
 * (ADR 0158 carried to phrases: a word merges onto its head's phrase by its part of speech's `on` in language.yaml's
 * `phrase`). Add words one after another, each its base and any lexemes it is given (the head's article, number, case;
 * a dependent usually only its base), say which word each depends on and by which relation (those its part of speech
 * merges by), and see, as it changes, the phrase spelled whole and each word: the lexemes the merge added, the host it
 * merged by, the values it shares with its head or has on it, what its phrase has from outside it, and its realisation
 * as the rules explorer shows one (a word opens there alone); or where the merge failed.
 *
 * Laid out in core (`explorePhrase`, `phraseRelations`) from the lexicon's own files; ids, features and relations are
 * code, left to right; every text goes through <T>. Nothing here is recorded.
 */
import {
  addable,
  arrange,
  explorePhrase,
  phraseDeclared,
  phraseRelations,
  rulesExplorer,
  type CourseView,
  type ExploredPhrase,
  type ExploredPhraseError,
  type ExploredPhraseValue,
  type ExploredPhraseWord,
  type ExploreRequest,
  type LexiconSource,
  type PhraseRequest,
  type PhraseRequestWord,
  type RulesExplorer as Explorer,
} from "@nabu/core/lesson";
import { useMemo, type JSX } from "react";
import { Button, Checkbox, Label, Radio, RadioGroup } from "react-aria-components";
import { useTranslator } from "../context.tsx";
import { CheckIcon } from "../icons.tsx";
import { T } from "../T.tsx";
import list from "../words/Words.module.css";
import data from "./Data.module.css";
import { Around, Code, ERROR_MESSAGES, LexemeLine, LexemePicker, Problem, Result, type Translator } from "./RulesExplorer.tsx";
import styles from "./RulesExplorer.module.css";

export interface PhraseExplorerProps {
  readonly course: CourseView;
  /** The lexicon's own files with the course's profiles; null: they are not beside the app; undefined: still being read. */
  readonly source: LexiconSource | null | undefined;
  readonly request: PhraseRequest;
  /** Told each change: the page keeps it in its address. */
  readonly onRequest: (request: PhraseRequest) => void;
  /** Opens one word alone in the rules explorer, as the phrase writes it. */
  readonly onExplore: (request: ExploreRequest) => void;
  /** Reads the files again (after an edit to the rules), where the page can. */
  readonly onReload?: (() => void) | undefined;
}

const PHRASE_ERRORS = {
  ...ERROR_MESSAGES,
  head: "rules.phrase.error.head",
  cycle: "rules.phrase.error.cycle",
  incomplete: "rules.phrase.error.incomplete",
  required: "rules.phrase.error.required",
  "no-merge": "rules.phrase.error.no-merge",
} as const;

const BY_MESSAGES = {
  agrees: "rules.phrase.by.agrees",
  as: "rules.phrase.by.as",
  brings: "rules.phrase.by.brings",
  realises: "rules.phrase.by.realises",
  marks: "rules.phrase.by.marks",
} as const;

/** A request's words with one moved from `from` to `to`, each head renumbered to follow its word. */
const moved = (words: readonly PhraseRequestWord[], from: number, to: number): readonly PhraseRequestWord[] => {
  const order = words.map((_, i) => i);
  const [taken] = order.splice(from, 1);
  if (taken !== undefined) order.splice(to, 0, taken);
  const place = new Map(order.map((old, now) => [old + 1, now + 1]));
  return order.map((old) => {
    const w = words[old] as PhraseRequestWord;
    return w.head === undefined ? w : { ...w, head: place.get(w.head) ?? w.head };
  });
};

/** A request's words without the word at `at`: those that depended on it now depend on nothing. */
const without = (words: readonly PhraseRequestWord[], at: number): readonly PhraseRequestWord[] =>
  words
    .filter((_, i) => i !== at)
    .map((w) => {
      if (w.head === undefined) return w;
      if (w.head === at + 1) return { base: w.base, before: w.before, after: w.after };
      return w.head > at + 1 ? { ...w, head: w.head - 1 } : w;
    });

const Value = ({ t, value }: { t: Translator; value: ExploredPhraseValue }): JSX.Element => (
  <li className={styles.step} data-phrase-value={`${value.feature}=${value.value}`} data-by={value.by}>
    <Code value={`${value.feature}=${value.value}`} />
    <span className={data.badge}>{t.format(BY_MESSAGES[value.by])}</span>
    {value.from !== undefined && <span className={list.muted}>{t.format("rules.phrase.from", { n: value.from })}</span>}
    {value.lexeme !== undefined && <Code value={value.lexeme} />}
  </li>
);

/** One word as the merge made it: its host, what it has from its head and its phrase from outside it, its realisation. */
const Made = ({ t, word, onExplore }: { t: Translator; word: ExploredPhraseWord; onExplore: () => void }): JSX.Element => (
  <li className={styles.attachedItem} data-phrase-word={word.n} data-host={word.host}>
    <span className={styles.attached}>
      <strong>{t.format("rules.phrase.word", { n: word.n })}</strong>
      <Button className={list.partsToggle} onPress={onExplore} data-action="phrase-explore-word">
        {t.format("rules.phrase.explore")}
      </Button>
    </span>
    {word.host !== undefined && (
      <div className={styles.pair}>
        <span className={list.muted}>{t.format("rules.phrase.host")}</span>
        <Code value={word.host === 0 ? "on" : `on.or[${String(word.host - 1)}]`} />
      </div>
    )}
    <div className={styles.pair} data-added={word.added.join(" ")}>
      <span className={list.muted}>{t.format("rules.phrase.added")}</span>
      {word.added.length === 0 ? (
        <span className={list.muted}>{t.format("rules.phrase.added.none")}</span>
      ) : (
        <span>
          {word.added.map((id) => (
            <Code key={id} value={id} />
          ))}
        </span>
      )}
    </div>
    {word.removed.length > 0 && (
      <div className={styles.pair} data-removed={word.removed.join(" ")}>
        <span className={list.muted}>{t.format("rules.phrase.removed")}</span>
        <span>
          {word.removed.map((id) => (
            <Code key={id} value={id} />
          ))}
        </span>
      </div>
    )}
    {word.agrees.length > 0 && (
      <div className={styles.pair}>
        <span className={list.muted}>{t.format("rules.phrase.agrees")}</span>
        <ul className={styles.steps}>
          {word.agrees.map((v) => (
            <Value key={`${v.feature}-${v.by}`} t={t} value={v} />
          ))}
        </ul>
      </div>
    )}
    {word.phrase.length > 0 && (
      <div className={styles.pair}>
        <span className={list.muted}>{t.format("rules.phrase.phrase")}</span>
        <ul className={styles.steps}>
          {word.phrase.map((v) => (
            <Value key={`${v.feature}-${v.by}`} t={t} value={v} />
          ))}
        </ul>
      </div>
    )}
    <Result t={t} result={word.result} />
  </li>
);

const Failed = ({ t, error }: { t: Translator; error: ExploredPhraseError }): JSX.Element => (
  <div className={styles.result} data-phrase-result="error" data-error={error.kind} data-word={error.n}>
    {error.n !== undefined && <p className={styles.flat}>{t.format("rules.phrase.error.at", { n: error.n })}</p>}
    <p className={styles.flat}>{t.format(PHRASE_ERRORS[error.kind])}</p>
    {error.details.length > 0 && (
      <p className={data.meta}>
        {error.details.map((d) => (
          <Code key={d.key} value={`${d.key}: ${d.value}`} />
        ))}
      </p>
    )}
  </div>
);

const Phrase = ({ t, result, onExplore }: { t: Translator; result: ExploredPhrase; onExplore: (request: ExploreRequest) => void }): JSX.Element => {
  if (!result.ok) return <Failed t={t} error={result.error} />;
  return (
    <div className={styles.result} data-phrase-result="ok">
      <ul className={styles.spellings} aria-label={t.format("rules.phrase.whole")}>
        {result.spellings.map((s) => (
          <li key={s.layer === undefined ? s.orthography : `${s.orthography}#${s.layer}`} className={styles.spelling} data-spelled={s.orthography} data-layer={s.layer}>
            <Code value={s.layer === undefined ? s.orthography : `${s.orthography}#${s.layer}`} />
            {s.spelling === undefined ? (
              <span className={list.muted}>{t.format("rules.spelling.none.short")}</span>
            ) : (
              <span data-spelling="">
                <T className={styles.spelled} text={s.spelling} />
              </span>
            )}
          </li>
        ))}
      </ul>
      <ol className={styles.around}>
        {result.words.map((w) => (
          <Made key={w.n} t={t} word={w} onExplore={() => onExplore(w.request)} />
        ))}
      </ol>
    </div>
  );
};

/** A word to change: its base, the lexemes it is given, what it depends on and by which relation. */
const Word = ({
  t,
  explorer,
  words,
  at,
  onChange,
}: {
  t: Translator;
  explorer: Explorer;
  words: readonly PhraseRequestWord[];
  at: number;
  onChange: (words: readonly PhraseRequestWord[]) => void;
}): JSX.Element => {
  const word = words[at] as PhraseRequestWord;
  const base = explorer.lexemes.find((l) => l.row.id.id === word.base);
  const relations = phraseRelations(explorer, base);
  const set = (next: PhraseRequestWord): void => onChange(words.map((w, i) => (i === at ? next : w)));
  const asked = { ...word, feats: {} };
  return (
    <li className={styles.result} data-phrase-input={at + 1} data-base={word.base}>
      <span className={styles.attached}>
        <strong>{t.format("rules.phrase.word", { n: at + 1 })}</strong>
        {base === undefined ? <Code value={word.base} /> : <LexemeLine lexeme={base} />}
        <span className={styles.actions}>
          <Button className={list.partsToggle} isDisabled={at === 0} onPress={() => onChange(moved(words, at, at - 1))} data-action="phrase-earlier">
            {t.format("rules.move.earlier")}
          </Button>
          <Button className={list.partsToggle} isDisabled={at === words.length - 1} onPress={() => onChange(moved(words, at, at + 1))} data-action="phrase-later">
            {t.format("rules.move.later")}
          </Button>
          <Button className={list.partsToggle} onPress={() => onChange(without(words, at))} data-action="phrase-remove">
            {t.format("rules.phrase.remove")}
          </Button>
        </span>
      </span>
      <Around t={t} explorer={explorer} items={word.before} side="before" onChange={(before) => set({ ...word, ...arrange(explorer, { ...asked, before }) })} />
      <Around t={t} explorer={explorer} items={word.after} side="after" onChange={(after) => set({ ...word, ...arrange(explorer, { ...asked, after }) })} />
      <LexemePicker
        t={t}
        explorer={explorer}
        label={t.format("rules.phrase.give")}
        field={`phrase-give-${String(at + 1)}`}
        browse={false}
        among={addable(explorer, asked)}
        onPick={(l) => set({ ...word, ...arrange(explorer, asked, l.row.id.id) })}
      />
      {words.length > 1 && (
        <RadioGroup
          className={styles.feature}
          value={word.head === undefined ? "" : String(word.head)}
          onChange={(v) => {
            const { head: _h, rel: _r, ...rest } = word;
            set(v === "" ? rest : { ...word, head: Number(v), ...(word.rel === undefined && relations[0] !== undefined && { rel: relations[0] }) });
          }}
          orientation="horizontal"
          data-phrase-head={word.head ?? ""}
        >
          <Label className={list.label}>{t.format("rules.phrase.head")}</Label>
          <div className={list.radios}>
            <Radio className={list.radio} value="" data-value="">
              {t.format("rules.phrase.head.none")}
            </Radio>
            {words.map((_, i) =>
              i === at ? null : (
                <Radio key={i} className={list.radio} value={String(i + 1)} data-value={i + 1}>
                  {t.format("rules.phrase.word", { n: i + 1 })}
                </Radio>
              ),
            )}
          </div>
        </RadioGroup>
      )}
      {word.head !== undefined &&
        (relations.length === 0 ? (
          <p className={list.muted}>{t.format("rules.phrase.rel.none")}</p>
        ) : (
          <RadioGroup className={styles.feature} value={word.rel ?? ""} onChange={(v) => set({ ...word, rel: v })} orientation="horizontal" data-phrase-rel={word.rel ?? ""}>
            <Label className={list.label}>{t.format("rules.phrase.rel")}</Label>
            <div className={list.radios}>
              {relations.map((r) => (
                <Radio key={r} className={list.radio} value={r} data-value={r}>
                  <span className={data.chipCode}>{r}</span>
                </Radio>
              ))}
            </div>
          </RadioGroup>
        ))}
    </li>
  );
};

export const PhraseExplorer = ({ course, source, request, onRequest, onExplore, onReload }: PhraseExplorerProps): JSX.Element => {
  const t = useTranslator();
  const explorer = useMemo(() => (source === null || source === undefined ? undefined : rulesExplorer(course, source)), [course, source]);
  const result = useMemo(() => (explorer === undefined || request.words.length === 0 ? undefined : explorePhrase(explorer, request)), [explorer, request]);
  const words = (next: readonly PhraseRequestWord[]): void => onRequest({ ...request, words: next });
  return (
    <div className={styles.explorer} data-phrase-explorer={course.id}>
      <p className={list.muted}>{t.format("rules.phrase.intro")}</p>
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
          {explorer.problems.map((p, i) => (
            <Problem key={i} t={t} problem={p} />
          ))}
          {!phraseDeclared(explorer) && (
            <p className={data.notice} role="note" data-phrase-undeclared="">
              {t.format("rules.phrase.none")}
            </p>
          )}
          {result !== undefined && (
            <section className={`${styles.part} ${styles.live}`} aria-labelledby="phrase-result" aria-live="polite" tabIndex={0} data-rules-live="" data-ink-container="phrase-live">
              <h2 className={data.partTitle} id="phrase-result">
                {t.format("rules.phrase.result")}
              </h2>
              <Phrase t={t} result={result} onExplore={onExplore} />
            </section>
          )}
          <section className={styles.part} aria-labelledby="phrase-words">
            <h2 className={data.partTitle} id="phrase-words">
              {t.format("rules.phrase.words")}
            </h2>
            {request.words.length === 0 ? (
              <p className={list.muted}>{t.format("rules.phrase.empty")}</p>
            ) : (
              <ol className={styles.around}>
                {request.words.map((w, i) => (
                  <Word key={`${w.base}-${String(i)}`} t={t} explorer={explorer} words={request.words} at={i} onChange={words} />
                ))}
              </ol>
            )}
            <LexemePicker
              t={t}
              explorer={explorer}
              label={t.format("rules.phrase.add")}
              field="phrase-add"
              browse={request.words.length === 0}
              onPick={(l) => {
                // A word added after the first depends on the first by the first relation its part of speech merges by.
                const rel = phraseRelations(explorer, l)[0];
                const added: PhraseRequestWord = { base: l.row.id.id, before: [], after: [], ...(request.words.length > 0 && rel !== undefined && { head: 1, rel }) };
                words([...request.words, added]);
              }}
            />
          </section>
          <section className={styles.part} aria-labelledby="phrase-options">
            <h2 className={data.partTitle} id="phrase-options">
              {t.format("rules.options")}
            </h2>
            <div className={data.chips}>
              <Checkbox className={data.chip} isSelected={request.blocking} onChange={(on) => onRequest({ ...request, blocking: on })} data-option="blocking">
                {({ isSelected }) => (
                  <>
                    <span className={data.box} aria-hidden="true">
                      {isSelected && <CheckIcon size={14} />}
                    </span>
                    <span>{t.format("rules.option.blocking")}</span>
                  </>
                )}
              </Checkbox>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
