/**
 * One view per template family (gameplan §8.2). Views render the exercise and
 * the current draft and dispatch PlayerEvents; grading and moving on belong to
 * the state machine. Target-language regions take the target script's
 * direction; everything a learner taps is language data rendered through <T>.
 */
import { readingScheme, typedByProfile } from "@nabu/core";
import type {
  AudioRef,
  ChooseTranslation,
  CharRead,
  Transcribe,
  Vocalize,
  VocalizeBuild,
  CompleteTranslation,
  ComposeGloss,
  LevelChange,
  GapFill,
  GateProduce,
  GateUnderstand,
  ListenSelect,
  ListenSpeak,
  ListenTap,
  ListenType,
  MatchPairs,
  MinimalPair,
  Outcome,
  PartsWhole,
  TellApart,
  WordBuild,
  ReadingDisambiguation,
  SelectImage,
  SelfRating,
  Speak,
  SpeakScored,
  StoryArrange,
  StoryChoose,
  StoryComplete,
  ToneIdentify,
  TranslateTap,
  Transform,
  TranslateType,
  WholeParts,
} from "@nabu/core/lesson";
import { answerReadingHidden, isCorrect } from "@nabu/core/lesson";
import {
  hearOnDevice,
  toneSystemById,
  toneSystemOf,
  type SpeechResult,
  type ToneScore,
  type ToneSystem,
} from "@nabu/core/speech";
import { surfaceOf, textOfSurface, wordAt, wordIndexes } from "@nabu/core/text";
import {
  directionOf,
  orthographyName,
  toneName,
  type MessageId,
} from "@nabu/i18n";
import type { Persons, SchemeId, TaggedText } from "@nabu/schema";
import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type JSX,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Radio, RadioGroup } from "react-aria-components";
import { useIsTarget, useOrthography, useTranslator } from "../context.tsx";
import { ChoiceWords } from "../marks.tsx";
import { WithWords } from "../WithWords.tsx";
import { alwaysVertical, T, type TProps } from "../T.tsx";
import { AnswerInput } from "./AnswerInput.tsx";
import {
  AudioButtons,
  useClipElements,
  useClipPlayer,
  type ClipPlayer,
} from "./Audio.tsx";
import styles from "./Player.module.css";
import { schemeName } from "./Readings.tsx";
import { GlossLabel } from "./Leipzig.tsx";
import { MetWords, PartLabel, PartsList } from "./Parts.tsx";
import { FEEDBACK_SOUND_MS, playFeedbackSound } from "./sound.ts";
import { registerName } from "./registers.ts";
import {
  toPcm16k,
  useRecorder,
  useRecording,
  useSpeech,
  type Decoded,
} from "./speech.tsx";
import {
  describedBy,
  effectiveWritingMode,
  focusCheck,
  partId,
  tileKeys,
  type ViewProps,
} from "./shared.ts";
import {
  dropZone,
  HOLD_MS,
  insertionIndex,
  moveTile,
  pressStep,
  previewOrderOf,
  reorderStep,
  type DragSource,
} from "./wordbank-drag.ts";

export interface ViewExtras {
  readonly outcome: Outcome | undefined;
  /** The course name, for "Write this in {$language}". */
  readonly language: string;
}

type Props<E extends ViewProps["ex"]> = ViewProps<E> & ViewExtras;

// ------------------------------------------------------------------------------------ choices

interface OptionsProps {
  readonly options: readonly ReactNode[];
  readonly selected: number | null;
  readonly answer: number;
  readonly outcome: Outcome | undefined;
  readonly locked: boolean;
  readonly grid?: boolean;
  readonly onSelect: (index: number) => void;
  /** The instruction and prompt, read as focus lands on the first option (P10). */
  readonly describedBy?: string | undefined;
  /**
   * The options' text, where they are text: their words are shown alike (`ChoiceWords`), so no option
   * stands out by a homograph's underline or by the reading or marks a new word keeps (ADR 0132).
   */
  readonly texts?: readonly TaggedText[] | undefined;
  /**
   * The card is answered and its options' words are tappable for their meanings (`useOptionTaps`): the
   * options are a list, no longer radios (a word's button may not sit inside a radio's label).
   */
  readonly lookUp?: boolean;
}

/** Radio choices (arrow keys follow the chrome direction), with number-key shortcuts. */
const Options = ({
  options,
  selected,
  answer,
  outcome,
  locked,
  grid = false,
  onSelect,
  describedBy: description,
  texts,
  lookUp = false,
}: OptionsProps): JSX.Element => {
  const t = useTranslator();
  const number = new Intl.NumberFormat(t.formattingLocale);
  const wrap = (items: readonly JSX.Element[]): ReactNode => (texts === undefined ? items : <ChoiceWords texts={texts}>{items}</ChoiceWords>);
  if (lookUp) {
    // Answered: the same options, marked right and wrong, each word a tap for its gloss.
    return (
      <div className={grid ? styles.optionGrid : styles.options} role="list" aria-label={t.format("player.options.label")} data-options="" data-look-up="">
        {wrap(
          options.map((content, i) => (
            <div
              key={i}
              role="listitem"
              className={styles.option}
              data-option={i}
              data-selected={i === selected || undefined}
              data-correct={(outcome !== undefined && i === answer) || undefined}
              data-wrong={(outcome !== undefined && i === selected && i !== answer) || undefined}
            >
              <span className={styles.optionNumber} aria-hidden="true">
                {number.format(i + 1)}
              </span>
              {content}
            </div>
          )),
        )}
      </div>
    );
  }
  const items = options.map((content, i) => (
  <Radio
    key={i}
    value={String(i)}
    autoFocus={i === 0}
    className={styles.option}
    data-option={i}
    data-correct={(outcome !== undefined && i === answer) || undefined}
    data-wrong={
      (outcome !== undefined && i === selected && i !== answer) ||
      undefined
    }
  >
    <span className={styles.optionNumber} aria-hidden="true">
      {number.format(i + 1)}
    </span>
    {content}
  </Radio>
));
  return (
    <RadioGroup
      className={grid ? styles.optionGrid : styles.options}
      aria-label={t.format("player.options.label")}
      {...(description === undefined
        ? {}
        : { "aria-describedby": description })}
      value={selected === null ? null : String(selected)}
      onChange={(v) => onSelect(Number(v))}
      isDisabled={locked}
      orientation={grid ? "horizontal" : "vertical"}
      data-options=""
    >
      {texts === undefined ? items : <ChoiceWords texts={texts}>{items}</ChoiceWords>}
    </RadioGroup>
  );
};

/** Registers this view's number-key and Backspace shortcuts with the player (§11.3). */
const useShortcuts = (
  props: ViewProps,
  digit: ((i: number) => void) | undefined,
  backspace?: () => void,
): void => {
  const { shortcuts, locked } = props;
  useEffect(() => {
    shortcuts.current = locked
      ? null
      : {
          ...(digit === undefined ? {} : { digit }),
          ...(backspace === undefined ? {} : { backspace }),
        };
    return () => {
      shortcuts.current = null;
    };
  });
};

const choose = (props: ViewProps, index: number): void => {
  if (!props.locked)
    props.dispatch({ tag: "input", draft: { tag: "choice", index } });
};

/** A number key chooses an option and moves focus to it, so focus and selection agree. */
const chooseByKey = (props: ViewProps, index: number, count: number): void => {
  if (index >= count) return;
  choose(props, index);
  document
    .querySelector<HTMLElement>(
      `[data-lesson-player] [data-option="${index}"] input`,
    )
    ?.focus();
};

const selectedOf = (props: ViewProps): number | null =>
  props.draft.tag === "choice" ? props.draft.index : null;

/**
 * When a card's target text may be tapped for its words' meanings (P1): `always` where they give
 * nothing away (a gap sentence's other words, a sentence to say, whose translation is shown), or
 * once `answered` where they would be the answer (what a sentence means, how a word is read or
 * vocalized, what was heard). Options and tiles are the answer: tappable only once answered (`useOptionTaps`,
 * WordBank); pairs never.
 */
export type GlossWhen = "always" | "answered";

/** <T>'s tap props for a text of the card, where the lesson glosses it now. */
const tapsOn = (
  props: ViewProps & Partial<ViewExtras>,
  key: string,
  text: TaggedText,
  when: GlossWhen | undefined,
): Pick<TProps, "onTokenPress" | "pressed"> => {
  const glossing = props.glossing;
  if (
    glossing === undefined ||
    when === undefined ||
    (when === "answered" && props.outcome === undefined)
  )
    return {};
  return {
    onTokenPress: (token) => glossing.onTap({ key, text, token }),
    pressed: glossing.tapped?.key === key ? glossing.tapped.token : undefined,
  };
};

/**
 * An answered choice's words (P1): once the card is answered, each option's words are tappable for their
 * meanings, where its options are text in a language the course teaches. Before the answer an option is a
 * choice, and its meaning would give the answer away; English options and readings have nothing to look up.
 */
const useOptionTaps = (
  props: ViewProps & Partial<ViewExtras>,
  texts: readonly TaggedText[],
): { readonly lookUp: boolean; readonly taps: (text: TaggedText, i: number) => Pick<TProps, "onTokenPress" | "pressed"> } => {
  const target = useIsTarget(texts[0]?.orthography ?? "");
  const lookUp = target && props.outcome !== undefined && props.glossing !== undefined;
  return { lookUp, taps: (text, i) => (lookUp ? tapsOn(props, `option:${String(i)}`, text, "answered") : {}) };
};

/**
 * How long after an answer its clip is said: once the feedback sound is over, so the two never
 * overlap (the clip's first word was lost under it).
 */
const SAY_AFTER_ANSWER_MS = FEEDBACK_SOUND_MS + 60;

/** Once the card is answered, its clip is said (once), if sound is on: whatever the card asked. */
const useSayWhenAnswered = (
  player: ClipPlayer,
  props: ViewProps & ViewExtras,
  audio: AudioRef | undefined,
): void => {
  const answered = props.outcome !== undefined;
  const said = useRef(false);
  const { play } = player;
  useEffect(() => {
    if (
      !answered ||
      said.current ||
      audio === undefined ||
      props.sound === false
    )
      return;
    const timer = setTimeout(() => {
      said.current = true;
      play();
    }, SAY_AFTER_ANSWER_MS);
    return () => clearTimeout(timer);
  }, [answered, audio, play, props.sound]);
};

/**
 * For a card whose prompt is not the target text (it is the answer): once answered, the target
 * text is said, with buttons to hear it again, normal or slow. The buttons' room is kept from the
 * start, hidden until the answer, so nothing on the card moves when they appear (P15).
 */
const AnswerAudio = ({
  props,
}: {
  props: ViewProps & ViewExtras;
}): JSX.Element | null => {
  const audio = props.course.audio[props.ex.item];
  const player = useClipPlayer(audio, props.imageUrl, { preload: true });
  useSayWhenAnswered(player, props, audio);
  if (audio === undefined) return null;
  const answered = props.outcome !== undefined;
  return (
    <div
      className={styles.answerAudio}
      data-answer-audio=""
      data-hidden={answered ? undefined : ""}
    >
      <AudioButtons player={player} audio={audio} />
    </div>
  );
};

export const SelectImageView = (props: Props<SelectImage>): JSX.Element => {
  const { ex, imageUrl } = props;
  const t = useTranslator();
  const optionTexts = useMemo(() => ex.options.map((o) => o.text), [ex.options]);
  useShortcuts(props, (i) => chooseByKey(props, i, ex.options.length));
  const optionTaps = useOptionTaps(props, optionTexts);
  return (
    <div className={styles.body}>
      <div
        className={styles.prompt}
        role="group"
        aria-label={t.format("player.prompt.meaning")}
        id={partId(props.ids, "prompt")}
      >
        <T as="p" text={ex.prompt} />
      </div>
      <AnswerAudio props={props} />
      <Options
        texts={optionTexts}
        lookUp={optionTaps.lookUp}
        grid
        describedBy={describedBy(props.ids, ["prompt"])}
        options={ex.options.map((o, i) => (
          <span key={i} className={styles.picture}>
            <img
              src={imageUrl(o.image)}
              alt=""
              className={styles.pictureImage}
            />
            <T text={o.text} {...optionTaps.taps(o.text, i)} ruby={props.ruby} marks={props.marks} />
          </span>
        ))}
        selected={selectedOf(props)}
        answer={ex.answer}
        outcome={props.outcome}
        locked={props.locked}
        onSelect={(i) => choose(props, i)}
      />
    </div>
  );
};

/**
 * A target sentence in its own direction (and vertical where allowed); with its clip, a play button and karaoke.
 * A card that asks how the text is read keeps the clip until it is answered (`clipWhenAnswered`, W9): hearing it
 * would answer the question, turning a reading card into a listening one. Its buttons' room is kept meanwhile.
 */
const TargetPrompt = ({
  text,
  props,
  focus,
  ruby,
  clipWhenAnswered = false,
  labelId = "exercise.prompt.label",
  gloss,
  sayOnOpen = false,
}: {
  text: TaggedText;
  props: ViewProps & ViewExtras;
  focus?: ReadingDisambiguation["focus"];
  ruby?: false;
  clipWhenAnswered?: boolean;
  /** What the prompt is to the learner (P10): a sentence to translate, to say, a text to read. */
  labelId?: MessageId;
  /** When its words may be tapped for their meanings (P1); never without. */
  gloss?: GlossWhen;
  /**
   * Say the clip as the card opens, if sound is on: the sentence whose meaning the card asks (choose-translation,
   * the l2-l1 word bank), as a listening card says its own, or the model a speaking card asks the learner to imitate
   * (P5). Never where hearing it is the answer: a reading card keeps its clip until answered (`clipWhenAnswered`), a
   * gap-fill or an l1-l2 card has none before, and a scored speaking card would become listen-and-repeat.
   */
  sayOnOpen?: boolean;
}): JSX.Element => {
  const t = useTranslator();
  const profile = useOrthography(text.orthography);
  const mode = effectiveWritingMode(profile, props.writingMode, "prompt");
  const audio = props.course.audio[props.ex.item];
  const player = useClipPlayer(audio, props.imageUrl, { preload: true });
  const { play } = player;
  // Said as the card opens, unless nothing may play by itself (sound off, or can't listen: P6).
  const { sound } = props;
  useEffect(() => {
    if (sayOnOpen && audio !== undefined && sound !== false) play("normal");
  }, [sayOnOpen, play, audio, sound]);
  useSayWhenAnswered(player, props, audio);
  const withheld = clipWhenAnswered && props.outcome === undefined;
  return (
    <div
      className={styles.prompt}
      role="group"
      aria-label={t.format(labelId)}
      id={partId(props.ids, "prompt")}
      data-writing-mode={mode}
      data-ink-container="prompt"
    >
      {audio !== undefined && (
        <div
          className={styles.answerAudio}
          data-prompt-audio=""
          data-hidden={withheld ? "" : undefined}
        >
          <AudioButtons player={player} audio={audio} />
        </div>
      )}
      <T
        as="p"
        text={text}
        ruby={ruby ?? props.ruby}
        marks={props.marks}
        {...(focus === undefined ? {} : { focus })}
        current={player.token}
        {...tapsOn(props, "prompt", text, gloss)}
      />
    </div>
  );
};

export const ChooseTranslationView = (
  props: Props<ChooseTranslation>,
): JSX.Element => {
  const { ex } = props;
  useShortcuts(props, (i) => chooseByKey(props, i, ex.options.length));
  const optionTaps = useOptionTaps(props, ex.options);
  return (
    <div className={styles.body}>
      {/* Its sentence is said as the card opens, if sound is on: the question is what it means. */}
      <TargetPrompt text={ex.prompt} props={props} gloss="answered" sayOnOpen />
      <Options
        texts={ex.options}
        lookUp={optionTaps.lookUp}
        describedBy={describedBy(props.ids, ["prompt"])}
        options={ex.options.map((o, i) => (
          <T key={i} text={o} {...optionTaps.taps(o, i)} />
        ))}
        selected={selectedOf(props)}
        answer={ex.answer}
        outcome={props.outcome}
        locked={props.locked}
        onSelect={(i) => choose(props, i)}
      />
    </div>
  );
};

/**
 * How is this read? A word in its sentence, a character in its word, a letter or a word of a script
 * track: choose its reading. The clip is said only once answered (W9): before, it would be the answer.
 */
export const CharReadView = (
  props: Props<CharRead | ReadingDisambiguation>,
): JSX.Element => {
  const { ex } = props;
  useShortcuts(props, (i) => chooseByKey(props, i, ex.options.length));
  const inSentence = (ex.template === "char-read" || ex.template === "reading-feature") && ex.word !== undefined;
  const optionTaps = useOptionTaps(props, ex.options);
  return (
    <div className={styles.body}>
      {(ex.template === "char-read" || ex.template === "reading-feature") && ex.word !== undefined ? (
        // A word in its sentence (ADR 0098): the sentence decides the reading.
        <>
          <WordInSentence
            sentence={props.outcome === undefined ? answerReadingHidden(ex.prompt, ex.word) : ex.prompt}
            word={ex.word}
            translation={ex.translation ?? ex.prompt}
            persons={ex.persons}
            notes={ex.notes}
            ruby={props.ruby}
            ids={props.ids}
            taps={tapsOn(props, "sentence", ex.prompt, "answered")}
          />
          <AnswerAudio props={props} />
        </>
      ) : (
        <div className={styles.bigPrompt}>
          {ex.template === "reading-disambiguation" ? (
            <TargetPrompt
              text={ex.context}
              props={props}
              ruby={false}
              focus={ex.focus}
              clipWhenAnswered
              labelId="player.prompt.read"
              gloss="answered"
            />
          ) : (
            <TargetPrompt
              text={ex.prompt}
              props={props}
              ruby={false}
              clipWhenAnswered
              labelId="player.prompt.read"
              gloss="answered"
            />
          )}
        </div>
      )}
      <Options
        texts={ex.options}
        lookUp={optionTaps.lookUp}
        grid
        describedBy={describedBy(
          props.ids,
          inSentence ? ["prompt", "hint"] : ["prompt"],
        )}
        options={ex.options.map((o, i) => (
          <T key={i} text={o} {...optionTaps.taps(o, i)} />
        ))}
        selected={selectedOf(props)}
        answer={ex.answer}
        outcome={props.outcome}
        locked={props.locked}
        onSelect={(i) => choose(props, i)}
      />
    </div>
  );
};

/**
 * before ▢ after, in the target direction; the gap shows what is chosen or typed. The words around
 * the gap may be tapped for their meanings (`gloss`, P1): the gap's own word is not among them.
 */
const GapSentence = ({
  before,
  after,
  fill,
  options,
  props,
  gloss,
}: {
  before: TaggedText;
  after: TaggedText;
  fill: TaggedText | undefined;
  /** Where the fill is a chosen option: the options, whose words it is shown alike with (`ChoiceWords`). */
  options?: readonly TaggedText[] | undefined;
  props: ViewProps & Partial<ViewExtras>;
  gloss?: GlossWhen;
}): JSX.Element => {
  const t = useTranslator();
  return (
    <p
      className={styles.gapSentence}
      dir={directionOf(before.lang)}
      id={partId(props.ids, "gap")}
      data-gap-sentence=""
      data-ink-container="prompt"
    >
      <T
        text={before}
        ruby={props.ruby}
        marks={props.marks}
        {...tapsOn(props, "before", before, gloss)}
      />
      {/* Empty, the gap is a picture of a missing word; filled, it is the word: an img's content is
          presentational, and the filled word is read in its sentence (and, answered, is a tap for its gloss). */}
      <span
        className={styles.gap}
        role={fill === undefined ? "img" : undefined}
        aria-label={fill === undefined ? t.format("player.blank.label") : undefined}
        data-gap=""
      >
        {fill === undefined ? null : options === undefined ? (
          <T text={fill} ruby={props.ruby} marks={props.marks} {...tapsOn(props, "fill", fill, "answered")} />
        ) : (
          <ChoiceWords texts={options}>
            <T text={fill} ruby={props.ruby} marks={props.marks} {...tapsOn(props, "fill", fill, "answered")} />
          </ChoiceWords>
        )}
      </span>
      <T
        text={after}
        ruby={props.ruby}
        marks={props.marks}
        {...tapsOn(props, "after", after, gloss)}
      />
    </p>
  );
};

export const GapFillView = (props: Props<GapFill>): JSX.Element => {
  const { ex } = props;
  const t = useTranslator();
  const selected = selectedOf(props);
  useShortcuts(props, (i) => chooseByKey(props, i, ex.options.length));
  const optionTaps = useOptionTaps(props, ex.options);
  return (
    <div className={styles.body}>
      <div
        className={styles.hint}
        role="group"
        aria-label={t.format("player.prompt.hint")}
        id={partId(props.ids, "hint")}
      >
        <T as="p" text={ex.hint} />
        <PersonsNote persons={ex.persons} notes={ex.notes} registers={ex.registers} situation={ex.situation} answered={props.outcome !== undefined} prompt={ex.hint} />
        {/* A spelling choice gives the word's sound (ADR 0142): which of its spellings is the word's. */}
        {ex.reading !== undefined && (
          <p data-spelling-reading="">
            <T text={ex.reading} />
          </p>
        )}
      </div>
      <AnswerAudio props={props} />
      <GapSentence
        before={ex.before}
        after={ex.after}
        fill={selected === null ? undefined : ex.options[selected]}
        options={ex.options}
        props={props}
        gloss="always"
      />
      <Options
        texts={ex.options}
        lookUp={optionTaps.lookUp}
        grid
        describedBy={describedBy(props.ids, ["hint", "gap"])}
        options={ex.options.map((o, i) => (
          <T key={i} text={o} {...optionTaps.taps(o, i)} ruby={props.ruby} marks={props.marks} />
        ))}
        selected={selected}
        answer={ex.answer}
        outcome={props.outcome}
        locked={props.locked}
        onSelect={(i) => choose(props, i)}
      />
    </div>
  );
};

// ------------------------------------------------------------------------------------ word bank

/**
 * Word bank (§11.6): tap a tile to place it, tap a placed tile to take it back;
 * number keys place tiles (each keeps its number: `tileKeys`) and Backspace takes the last one
 * back; tiles can also be dragged into the answer row, reordered by dragging (or Shift+Arrow
 * while focused), and dragged back to the bank. The answer row and bank run in the answer
 * language's direction, and become columns in vertical text.
 */
/** Where focus goes once the tiles change under it (P10), so it never falls back to the page. */
type FocusNext =
  | { readonly kind: "bank"; readonly tile: number }
  | { readonly kind: "placed"; readonly position: number }
  | { readonly kind: "spelled" }
  | { readonly kind: "check" };

interface ActiveDrag {
  readonly tile: number;
  readonly source: DragSource;
  /** Preview insertion index among non-dragged tiles, or null when outside / over the bank. */
  readonly targetIndex: number | null;
  /** Placed tile hovering over the bank to be returned. */
  readonly returning: boolean;
  /** Dragged tile is over the answer row drop target. */
  readonly overAnswer: boolean;
}

interface DragSession {
  readonly pointerId: number;
  readonly pointerType: string;
  readonly tile: number;
  readonly source: DragSource;
  readonly startX: number;
  readonly startY: number;
  readonly grabFracX: number;
  readonly grabFracY: number;
  x: number;
  y: number;
  /** A finger has rested on the tile for `HOLD_MS` (touch only): it may drag. */
  held: boolean;
  holdTimer: ReturnType<typeof setTimeout> | undefined;
  active: boolean;
  targetIndex: number | null;
  returning: boolean;
  overAnswer: boolean;
}

/**
 * The answer row and the bank of tiles (translate-tap, listen-tap, story-arrange, word-write).
 * Keyboard and screen readers (P10): a tile that is placed or taken back from under the focus hands
 * it on (to the next tile in the bank, the tile that takes its place, or Check once the bank is
 * empty), so the next Enter never submits half an answer; the bank is described by the instruction
 * and prompt (`parts`), and a placed tile says that pressing it takes it back. Number keys place the
 * bank's tiles, each keeping its number as others are placed (`tileKeys`), and the numbers show where a keyboard is likely.
 *
 * Letters building a word (word-write) show as the word they spell, one run of text, so a script
 * whose letters join shows them joined (ت و ز placed read توز), and syllables and marks form as
 * they would in writing; pressing the word, or Backspace, takes back its last letter.
 */
const WordBank = ({
  props,
  ex,
  parts,
}: {
  props: Props<TranslateTap | ListenTap | StoryArrange>;
  ex: TranslateTap | ListenTap | StoryArrange;
  parts: readonly ("prompt" | "gap" | "hint")[];
}): JSX.Element => {
  const { locked, dispatch } = props;
  const t = useTranslator();
  const number = new Intl.NumberFormat(t.formattingLocale);
  const removeHint = useId();
  const reorderHint = useId();
  const region = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const focusNext = useRef<FocusNext | null>(null);
  const dragSession = useRef<DragSession | null>(null);
  const dragCleanup = useRef<(() => void) | null>(null);
  const suppressClick = useRef(false);
  const [drag, setDrag] = useState<ActiveDrag | null>(null);
  // A tile moved by Shift+Arrow, said by the status line (a screen reader hears the move).
  const [moved, setMoved] = useState<{ readonly n: number; readonly position: number } | null>(null);
  const order = props.draft.tag === "tiles" ? props.draft.order : [];
  const placed = new Set(order);
  const answerProfile = useOrthography(ex.canonical.orthography);
  const intoTarget = ex.template !== "translate-tap.l2-l1";
  const targetDir = directionOf(ex.canonical.lang);
  // A script that is only ever vertical (Manchu) sets each tile upright on its own (<T>'s
  // `data-vertical`), in rows read left to right as its columns are: a vertical region that wraps
  // its tiles into columns is sized unreliably by browsers, and its tiles overlapped.
  const mode = intoTarget && alwaysVertical(answerProfile, ex.canonical) === undefined
    ? effectiveWritingMode(answerProfile, props.writingMode, "wordbank")
    : "horizontal-tb";
  const remaining = ex.tiles.map((_, i) => i).filter((i) => !placed.has(i));
  const keys = tileKeys(ex.tiles.length, placed);
  const spelling = ex.template === "word-write";
  const set = (next: readonly number[]): void => {
    if (!locked)
      dispatch({ tag: "input", draft: { tag: "tiles", order: next } });
  };
  // Latest values for window-level pointer listeners attached during a drag.
  const latest = useRef({ order, locked, spelling, targetDir, mode, set });
  latest.current = { order, locked, spelling, targetDir, mode, set };
  const has = (selector: string): boolean =>
    document.activeElement !== null &&
    document.activeElement === region.current?.querySelector(selector);
  /**
   * Places bank tile `i`; `handOn`: it has the focus, which goes on to the next tile (or Check);
   * "check": placed by its number key, so the focus goes to Check, where Enter checks, never left on
   * a tile Enter would place.
   */
  const add = (i: number, handOn: boolean | "check"): void => {
    if (placed.has(i) || locked) return;
    if (handOn === "check") focusNext.current = { kind: "check" };
    else if (handOn) {
      const next =
        remaining.find((j) => j > i) ?? remaining.findLast((j) => j < i);
      focusNext.current =
        next === undefined ? { kind: "check" } : { kind: "bank", tile: next };
    }
    set([...order, i]);
  };
  /** Takes back the placed tile at `position`; `handOn`: it has the focus, which goes to the tile taking its place. */
  const remove = (position: number, handOn: boolean): void => {
    const tile = order[position];
    if (tile === undefined || locked) return;
    if (handOn)
      focusNext.current =
        order.length > 1
          ? spelling
            ? { kind: "spelled" }
            : { kind: "placed", position: Math.min(position, order.length - 2) }
          : { kind: "bank", tile };
    set(order.filter((_, p) => p !== position));
  };
  const positionGhost = (x: number, y: number, session: DragSession): void => {
    const overlay = overlayRef.current;
    const ghost = ghostRef.current;
    if (overlay === null || ghost === null) return;
    const overlayRect = overlay.getBoundingClientRect();
    const ghostRect = ghost.getBoundingClientRect();
    const tx = x - session.grabFracX * ghostRect.width - overlayRect.left;
    const ty = y - session.grabFracY * ghostRect.height - overlayRect.top;
    ghost.style.setProperty("--nabu-drag-x", `${String(tx)}px`);
    ghost.style.setProperty("--nabu-drag-y", `${String(ty)}px`);
  };
  const cancelDrag = (): void => {
    clearTimeout(dragSession.current?.holdTimer);
    dragCleanup.current?.();
    dragCleanup.current = null;
    dragSession.current = null;
    setDrag(null);
  };
  // A finger resting on a tile would open the context menu (Android) where it lifts the tile.
  const holdMenu = (e: { preventDefault: () => void }): void => {
    if (dragSession.current !== null) e.preventDefault();
  };
  // A lifted tile follows the finger, not the page: once a drag is under way its touchmoves never
  // scroll. Registered up front and not passive, so the browser waits for it before it pans.
  useEffect(() => {
    const root = region.current;
    if (root === null) return;
    const onTouchMove = (e: TouchEvent): void => {
      if (dragSession.current?.active === true) e.preventDefault();
    };
    root.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => root.removeEventListener("touchmove", onTouchMove);
  }, []);
  // Cancel any in-progress drag if the card locks, changes, or unmounts.
  useEffect(() => {
    cancelDrag();
  }, [ex.id]);
  useEffect(() => {
    if (locked) cancelDrag();
  }, [locked]);
  useEffect(() => () => {
    clearTimeout(dragSession.current?.holdTimer);
    dragCleanup.current?.();
    dragCleanup.current = null;
    dragSession.current = null;
  }, []);
  // Position the floating ghost immediately on the frame it mounts, before paint.
  useLayoutEffect(() => {
    const session = dragSession.current;
    if (drag !== null && session !== null) positionGhost(session.x, session.y, session);
  }, [drag]);
  const startDrag = (
    e: ReactPointerEvent<HTMLButtonElement>,
    tile: number,
    source: DragSource,
    position: number,
  ): void => {
    if (locked || !e.isPrimary || e.button !== 0 || dragSession.current !== null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
    const session: DragSession = {
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      tile,
      source,
      startX: e.clientX,
      startY: e.clientY,
      grabFracX: rect.width > 0 ? clamp01((e.clientX - rect.left) / rect.width) : 0.5,
      grabFracY: rect.height > 0 ? clamp01((e.clientY - rect.top) / rect.height) : 0.5,
      x: e.clientX,
      y: e.clientY,
      held: false,
      holdTimer: undefined,
      active: false,
      targetIndex: source === "placed" ? position : null,
      returning: false,
      overAnswer: source === "placed",
    };
    dragSession.current = session;

    const updateTarget = (clientX: number, clientY: number, forceSync: boolean): void => {
      const root = region.current;
      const answerEl = root?.querySelector<HTMLElement>("[data-answer-row]");
      const bankEl = root?.querySelector<HTMLElement>("[data-word-bank]");
      if (answerEl === null || answerEl === undefined || bankEl === null || bankEl === undefined) return;
      const cur = latest.current;
      const zone = dropZone(
        { x: clientX, y: clientY },
        answerEl.getBoundingClientRect(),
        bankEl.getBoundingClientRect(),
        session.source,
        cur.targetDir,
        cur.mode,
      );
      let nextTarget: number | null = null;
      let nextReturning = false;
      let nextOver = false;
      if (cur.spelling) {
        nextOver = zone === "answer";
      } else if (zone === "answer") {
        const items = [...answerEl.querySelectorAll<HTMLElement>("[data-placed-tile], [data-drag-placeholder]")];
        const placeholderIdx = items.findIndex(
          (el) =>
            el.hasAttribute("data-drag-placeholder") ||
            (session.source === "placed" && el.getAttribute("data-placed-tile") === String(session.tile)),
        );
        const rects = items.map((el) => el.getBoundingClientRect());
        nextTarget = insertionIndex(
          rects,
          { x: clientX, y: clientY },
          cur.targetDir,
          cur.mode,
          placeholderIdx >= 0 ? placeholderIdx : undefined,
        );
        nextOver = true;
      } else if (zone === "bank") {
        nextReturning = true;
      }
      if (
        forceSync ||
        session.targetIndex !== nextTarget ||
        session.returning !== nextReturning ||
        session.overAnswer !== nextOver
      ) {
        session.targetIndex = nextTarget;
        session.returning = nextReturning;
        session.overAnswer = nextOver;
        setDrag({
          tile: session.tile,
          source: session.source,
          targetIndex: nextTarget,
          returning: nextReturning,
          overAnswer: nextOver,
        });
      }
    };

    const detach = (): void => {
      clearTimeout(session.holdTimer);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKeyDown, true);
    };

    const armSuppressClick = (): void => {
      suppressClick.current = true;
      setTimeout(() => {
        suppressClick.current = false;
      }, 0);
    };

    const onMove = (ev: PointerEvent): void => {
      const s = dragSession.current;
      if (s === null || ev.pointerId !== s.pointerId) return;
      s.x = ev.clientX;
      s.y = ev.clientY;
      let justActivated = false;
      if (!s.active) {
        const step = pressStep(s.pointerType, s.held, Math.hypot(ev.clientX - s.startX, ev.clientY - s.startY));
        if (step === "wait") return;
        if (step === "abandon") {
          // A swipe that started on a tile: the page scrolls, and the tile was never dragged.
          detach();
          dragCleanup.current = null;
          dragSession.current = null;
          return;
        }
        s.active = true;
        justActivated = true;
      }
      positionGhost(ev.clientX, ev.clientY, s);
      updateTarget(ev.clientX, ev.clientY, justActivated);
    };

    const onUp = (ev: PointerEvent): void => {
      const s = dragSession.current;
      if (s === null || ev.pointerId !== s.pointerId) return;
      detach();
      dragCleanup.current = null;
      dragSession.current = null;
      if (!s.active) return;
      armSuppressClick();
      setDrag(null);
      const cur = latest.current;
      if (cur.locked) return;
      if (cur.spelling) {
        if (s.overAnswer && !cur.order.includes(s.tile)) cur.set([...cur.order, s.tile]);
        return;
      }
      const next = previewOrderOf(cur.order, s.tile, s.targetIndex);
      if (next !== cur.order) cur.set(next);
    };

    const onCancel = (ev: PointerEvent): void => {
      const s = dragSession.current;
      if (s === null || ev.pointerId !== s.pointerId) return;
      detach();
      dragCleanup.current = null;
      dragSession.current = null;
      if (s.active) armSuppressClick();
      setDrag(null);
    };

    const onKeyDown = (ev: globalThis.KeyboardEvent): void => {
      const s = dragSession.current;
      if (ev.key !== "Escape" || s === null || !s.active) return;
      ev.preventDefault();
      ev.stopPropagation();
      detach();
      dragCleanup.current = null;
      dragSession.current = null;
      setDrag(null);
    };

    if (session.pointerType === "touch")
      session.holdTimer = setTimeout(() => {
        if (dragSession.current !== session) return;
        // Held: the tile lifts where the finger rests, before it moves.
        session.held = true;
        session.active = true;
        updateTarget(session.x, session.y, true);
      }, HOLD_MS);
    dragCleanup.current = detach;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKeyDown, true);
  };
  useLayoutEffect(() => {
    const next = focusNext.current;
    focusNext.current = null;
    const root = region.current;
    if (next === null || root === null) return;
    if (next.kind === "check") {
      focusCheck(root);
      return;
    }
    const el =
      next.kind === "bank"
          ? root.querySelector<HTMLElement>(`[data-tile="${next.tile}"]`)
          : next.kind === "spelled"
            ? root.querySelector<HTMLElement>("[data-spelled-word]")
            : root.querySelectorAll<HTMLElement>("[data-placed-tile]")[
                next.position
              ];
    el?.focus({ preventScroll: true });
  });
  // The answer row is kept as large as the bank (`--nabu-bank-size`), so it holds the bank's tiles
  // without growing as they are placed: the bank never moves down the card under the learner's
  // hand. In the bank's own block direction, so vertical banks keep their columns alike.
  useLayoutEffect(() => {
    const root = region.current;
    const bank = root?.querySelector<HTMLElement>("[data-word-bank]");
    if (root === null || bank === null || bank === undefined || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const size = entry?.borderBoxSize[0]?.blockSize;
      if (size !== undefined) root.style.setProperty("--nabu-bank-size", `${String(Math.ceil(size))}px`);
    });
    observer.observe(bank);
    return () => observer.disconnect();
  }, []);
  useShortcuts(
    props,
    (k) => {
      // A number key or Backspace mid-drag would change the order under the drag: ignored.
      if (dragSession.current !== null) return;
      const tile = keys.indexOf(k);
      if (tile >= 0) add(tile, "check");
    },
    () => {
      if (dragSession.current !== null) return;
      remove(
        order.length - 1,
        has(
          spelling
            ? "[data-spelled-word]"
            : `[data-placed-tile="${order.at(-1) ?? -1}"]`,
        ),
      );
    },
  );
  const tileRuby = intoTarget ? props.ruby : false;
  // Once answered, a tile of the language being learned is a word to look up (P1): a tap opens its
  // gloss, placed or not. Tiles in the learner's own language, and letters spelling a word, stay put.
  const glossing = props.glossing;
  const glossable = props.outcome !== undefined && intoTarget && !spelling && glossing !== undefined;
  const tileKey = (i: number): string => `tile:${String(i)}`;
  const lookUp = (i: number): void => {
    const text = ex.tiles[i];
    const token = text === undefined ? undefined : wordIndexes(text)[0];
    if (text !== undefined && token !== undefined) glossing?.onTap({ key: tileKey(i), text, token });
  };
  const looked = (i: number): boolean | undefined => (glossable ? glossing?.tapped?.key === tileKey(i) : undefined);
  const displayOrder = drag !== null && !spelling ? previewOrderOf(order, drag.tile, drag.targetIndex) : order;
  // Every tile alike (ADR 0132): a new word's tile would stand out from the rest by its reading.
  return (
    <ChoiceWords texts={ex.tiles}>
      <div
        ref={region}
        className={styles.target}
        dir={targetDir}
        data-target-region=""
        data-writing-mode={mode}
        data-dragging={drag !== null ? "" : undefined}
      >
        <div
          className={styles.answerRow}
          role="group"
          aria-label={t.format("player.wordbank.answer-label")}
          data-answer-row=""
          data-drop-active={drag !== null && drag.overAnswer ? "" : undefined}
        >
          <span id={removeHint} hidden>
            {t.format(
              spelling ? "player.wordbank.remove-last" : "player.wordbank.remove",
            )}
          </span>
          <span id={reorderHint} hidden>
            {t.format("player.wordbank.reorder")}
          </span>
          {spelling && order.length > 0 && (
            <button
              type="button"
              className={`${styles.tile} ${styles.spelled}`}
              disabled={locked}
              aria-describedby={removeHint}
              data-ink-container="tile"
              data-spelled-word={order.join(" ")}
              onClick={() => remove(order.length - 1, true)}
            >
              <T
                text={textOfSurface(
                  ex.canonical,
                  order
                    .map((i) => surfaceOf(ex.tiles[i] as TaggedText))
                    .join(ex.joiner)
                    .normalize("NFC"),
                )}
                marks={props.marks}
              />
            </button>
          )}
          {!spelling &&
            displayOrder.map((tileIndex, position) =>
              drag !== null && tileIndex === drag.tile ? (
                <span
                  key={`${tileIndex}`}
                  className={`${styles.tile} ${styles.tilePlaceholder}`}
                  aria-hidden="true"
                  data-drag-placeholder={tileIndex}
                >
                  <span className={styles.tilePlaceholderInner}>
                    <T
                      text={ex.tiles[tileIndex] as TaggedText}
                      ruby={tileRuby}
                      marks={props.marks}
                    />
                  </span>
                </span>
              ) : (
                <button
                  key={`${tileIndex}`}
                  type="button"
                  className={styles.tile}
                  disabled={locked && !glossable}
                  aria-describedby={locked ? undefined : `${removeHint} ${reorderHint}`}
                  aria-pressed={looked(tileIndex)}
                  data-ink-container="tile"
                  data-placed-tile={tileIndex}
                  data-draggable={!locked ? "" : undefined}
                  onPointerDown={(e) => startDrag(e, tileIndex, "placed", position)}
                  onContextMenu={holdMenu}
                  onKeyDown={(e) => {
                    if (locked || !e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
                    const delta = reorderStep(e.key, targetDir, mode);
                    if (delta === 0) return;
                    const dest = position + delta;
                    if (dest < 0 || dest >= order.length) return;
                    e.preventDefault();
                    focusNext.current = { kind: "placed", position: dest };
                    set(moveTile(order, position, dest));
                    setMoved((m) => ({ n: (m?.n ?? 0) + 1, position: dest }));
                  }}
                  onClick={() => {
                    if (suppressClick.current) {
                      suppressClick.current = false;
                      return;
                    }
                    if (glossable) lookUp(tileIndex);
                    else remove(position, true);
                  }}
                >
                  <T
                    text={ex.tiles[tileIndex] as TaggedText}
                    ruby={tileRuby}
                    marks={props.marks}
                  />
                </button>
              ),
            )}
        </div>
        <div
          className={styles.bank}
          role="group"
          aria-label={t.format("exercise.wordbank.label")}
          aria-describedby={describedBy(props.ids, parts)}
          data-word-bank=""
        >
          {ex.tiles.map((tile, i) => {
            const key = keys[i];
            // Every tile and slot keeps room for a number, shown or not, so no tile moves as numbers
            // come and go: a placed tile's slot keeps the width its number gave it.
            const tileNumber = (
              <span
                className={styles.tileNumber}
                aria-hidden="true"
                data-tile-key={key === undefined ? undefined : key + 1}
                data-unkeyed={key === undefined || undefined}
              >
                {number.format((key ?? Math.min(i, 8)) + 1)}
              </span>
            );
            // A placed tile stays as the same button, hidden (`tileSlot`: unseen, unfocusable, out of
            // the accessibility tree, disabled), so the bank keeps its exact shape and never reflows.
            const out = placed.has(i) || (drag?.source === "bank" && drag.tile === i);
            const returning = drag?.source === "placed" && drag.returning && drag.tile === i;
            return (
              <button
                key={i}
                type="button"
                className={out ? `${styles.tile} ${styles.tileSlot}` : styles.tile}
                disabled={out || (locked && !glossable)}
                autoFocus={i === remaining[0] && order.length === 0}
                aria-pressed={out ? undefined : looked(i)}
                data-ink-container={out ? undefined : "tile"}
                data-tile={out ? undefined : i}
                data-draggable={!out && !locked ? "" : undefined}
                data-return-slot={returning ? "" : undefined}
                onPointerDown={(e) => {
                  if (!out) startDrag(e, i, "bank", -1);
                }}
                onContextMenu={holdMenu}
                onClick={() => {
                  if (suppressClick.current) {
                    suppressClick.current = false;
                    return;
                  }
                  if (glossable) lookUp(i);
                  else add(i, true);
                }}
              >
                {tileNumber}
                <T text={tile} ruby={tileRuby} marks={props.marks} />
              </button>
            );
          })}
        </div>
        {drag !== null && (
          <div ref={overlayRef} className={styles.dragOverlay} dir="ltr" aria-hidden="true">
            <div ref={ghostRef} className={styles.dragGhost} data-drag-ghost={drag.tile}>
              <div
                className={`${styles.tile} ${styles.dragGhostTile}`}
                dir={targetDir}
                data-writing-mode={mode}
              >
                <T text={ex.tiles[drag.tile] as TaggedText} ruby={tileRuby} marks={props.marks} />
              </div>
            </div>
          </div>
        )}
        <p className={styles.spokenName} role="status" data-wordbank-moved="">
          {moved !== null && (
            <span key={moved.n}>
              {t.format("player.wordbank.moved", {
                position: moved.position + 1,
                count: order.length,
              })}
            </span>
          )}
        </p>
      </div>
    </ChoiceWords>
  );
};

const SPEAKER: Readonly<Record<NonNullable<Persons["speaker"]>, MessageId>> = {
  m: "player.persons.speaker.m",
  f: "player.persons.speaker.f",
};
const ADDRESS: Readonly<Record<NonNullable<Persons["address"]>, MessageId>> = {
  familiar: "player.persons.address.familiar",
  polite: "player.persons.address.polite",
};
const ADDRESSEE: Readonly<
  Record<NonNullable<Persons["addressee"]>, MessageId>
> = {
  m: "player.persons.addressee.m",
  f: "player.persons.addressee.f",
  sg: "player.persons.addressee.sg",
  du: "player.persons.addressee.du",
  pl: "player.persons.addressee.pl",
};

/** A situation that calls for a speech level (ADR 0175), named in its place by a unit whose prompts name situations. */
const SITUATION: Readonly<Record<string, MessageId>> = {
  friend: "player.situation.friend",
  "younger-sibling": "player.situation.younger-sibling",
  "older-sibling": "player.situation.older-sibling",
  "older-friend": "player.situation.older-friend",
  stranger: "player.situation.stranger",
  seller: "player.situation.seller",
  teacher: "player.situation.teacher",
  grandparent: "player.situation.grandparent",
};

/**
 * Who speaks and who is spoken to, under a prompt in the support language, where the target
 * language marks it and the prompt cannot (a feminine or plural "you" in Arabic, a singular one
 * in Cantonese, a familiar or polite one in Persian): the accept set holds only the forms that fit.
 * And the speech levels the answer is in, where its course teaches several (Javanese ngoko lugu,
 * krama alus: ADR 0175), one tag naming them all ("ngoko lugu or ngoko alus"); or a situation that calls for one of
 * them ("to your teacher"), and once the card is answered the levels beside it, so the learner sees which fits.
 * And what the sentence's author wrote where no closed set has it ("of someone you respect", ADR 0147): course data in
 * the support language, so shown through <T>, never from the catalog.
 */
const PersonsNote = ({
  persons,
  notes = [],
  registers,
  situation,
  answered = false,
  prompt,
}: {
  readonly persons: Persons | undefined;
  readonly notes?: readonly TaggedText[] | undefined;
  readonly registers?: readonly string[] | undefined;
  readonly situation?: string | undefined;
  readonly answered?: boolean;
  readonly prompt: TaggedText;
}): JSX.Element | null => {
  const t = useTranslator();
  const levels = registers ?? [];
  if (persons === undefined && notes.length === 0 && levels.length === 0) return null;
  // A level or a situation no message names is shown by its id: a course's registers and situations are data.
  const levelText = (): string =>
    new Intl.ListFormat(t.formattingLocale, { type: "disjunction" }).format(
      levels.map((r) => registerName(t, r)),
    );
  const situationId = situation === undefined ? undefined : SITUATION[situation];
  const situationText = situation === undefined ? undefined : situationId === undefined ? situation : t.format(situationId);
  const levelTag =
    situationText === undefined
      ? levelText()
      : answered
        ? t.format("player.situation.level", { situation: situationText, level: levelText() })
        : situationText;
  const tags = [
    ...(persons?.speaker === undefined ? [] : [{ key: "speaker", text: t.format(SPEAKER[persons.speaker]) }]),
    ...(persons?.addressee === undefined ? [] : [{ key: "addressee", text: t.format(ADDRESSEE[persons.addressee]) }]),
    ...(persons?.address === undefined ? [] : [{ key: "address", text: t.format(ADDRESS[persons.address]) }]),
    ...(levels.length === 0
      ? []
      : [
          { key: "registers", text: levelTag },
        ]),
  ];
  const data = [
    persons?.speaker === undefined ? [] : [`speaker:${persons.speaker}`],
    persons?.addressee === undefined ? [] : [`addressee:${persons.addressee}`],
    persons?.address === undefined ? [] : [`address:${persons.address}`],
  ]
    .flat()
    .join(" ");
  return (
    // Lined up under the prompt (its direction), each tag in the UI's language and direction.
    <p
      className={styles.persons}
      dir={directionOf(prompt.lang)}
      {...(persons !== undefined && { "data-persons": data })}
      {...(levels.length > 0 && { "data-registers": levels.join(" ") })}
      {...(situation !== undefined && { "data-situation": situation })}
    >
      {tags.map(({ key, text }) => (
        <span key={key} className={styles.personTag} lang={t.locale} dir={t.dir}>
          {text}
        </span>
      ))}
      {notes.map((note, i) => (
        <span key={`note:${String(i)}`} className={styles.personTag} data-note="">
          <T text={note} />
        </span>
      ))}
    </p>
  );
};

export const TilesView = (props: Props<TranslateTap>): JSX.Element => {
  const { ex } = props;
  const t = useTranslator();
  return (
    <div className={styles.body}>
      {ex.template === "translate-tap.l2-l1" ? (
        <TargetPrompt text={ex.prompt} props={props} gloss="answered" sayOnOpen />
      ) : (
        <div
          className={styles.prompt}
          role="group"
          aria-label={t.format(
            ex.template === "word-write"
              ? "player.prompt.spell"
              : "exercise.prompt.label",
          )}
          id={partId(props.ids, "prompt")}
          data-ink-container="prompt"
        >
          <T as="p" text={ex.prompt} />
          <PersonsNote persons={ex.persons} notes={ex.notes} registers={ex.registers} situation={ex.situation} answered={props.outcome !== undefined} prompt={ex.prompt} />
        </div>
      )}
      {ex.template !== "translate-tap.l2-l1" && <AnswerAudio props={props} />}
      <WordBank props={props} ex={ex} parts={["prompt"]} />
    </div>
  );
};

// ------------------------------------------------------------------------------------ typing

const TypedAnswer = ({
  props,
  label,
  answer,
  keys,
  parts,
}: {
  props: ViewProps & ViewExtras;
  label: string;
  answer: TaggedText;
  /** The character bar's letters; by default the answer orthography's profile's extra keys. */
  keys?: readonly string[] | undefined;
  /** The parts of the prompt the field is described by, after the instruction (P10). */
  parts: readonly ("prompt" | "gap" | "hint")[];
}): JSX.Element => {
  const { course, dispatch, locked, ex } = props;
  const profile = course.profiles.get(ex.orthography)?.source;
  const text = props.draft.tag === "text" ? props.draft.text : "";
  return (
    <AnswerInput
      value={text}
      base={answer}
      dir={directionOf(answer.lang)}
      label={label}
      describedBy={describedBy(props.ids, parts)}
      disabled={locked}
      extraKeys={keys ?? profile?.input?.extraKeys ?? []}
      onInput={(value) =>
        dispatch({ tag: "input", draft: { tag: "text", text: value } })
      }
      onCompositionStart={() => dispatch({ tag: "compositionstart" })}
      onCompositionEnd={(value) =>
        dispatch({ tag: "compositionend", text: value })
      }
      onSubmit={() => dispatch({ tag: "submit" })}
    />
  );
};

/**
 * A gate (ADR 0173 §2): a sentence the learner has never seen, produced from its meaning or understood into
 * it, with no help: no word taps, no clip, no new words, and nothing of the answer before or after. On the
 * retry after a miss of what it tests, a production gate says which word its word works like (the hint).
 */
export const GateView = (props: Props<GateProduce | GateUnderstand>): JSX.Element => {
  const { ex } = props;
  const t = useTranslator();
  const produce = ex.template === "gate-produce";
  return (
    <div className={styles.body} data-gate={ex.gate.direction}>
      <div className={styles.prompt} role="group" aria-label={t.format("exercise.prompt.label")} id={partId(props.ids, "prompt")} data-ink-container="prompt">
        <T as="p" text={ex.prompt} />
        {produce && <PersonsNote persons={ex.persons} notes={ex.notes} registers={ex.registers} situation={ex.situation} answered={props.outcome !== undefined} prompt={ex.prompt} />}
      </div>
      {produce && ex.hint !== undefined && (
        <p className={styles.hint} id={partId(props.ids, "hint")} data-gate-hint="">
          <WithWords id="player.gate.hint" words={{ word: ex.hint.word, like: ex.hint.like }} />
        </p>
      )}
      <TypedAnswer
        props={props}
        label={produce ? t.format("exercise.answer.input-label", { language: props.language }) : t.format("player.gate.meaning-label")}
        answer={ex.canonical}
        parts={produce && ex.hint !== undefined ? ["prompt", "hint"] : ["prompt"]}
      />
    </div>
  );
};

export const TranslateTypeView = (props: Props<TranslateType>): JSX.Element => {
  const { ex } = props;
  const t = useTranslator();
  return (
    <div className={styles.body}>
      <div
        className={styles.prompt}
        role="group"
        aria-label={t.format("exercise.prompt.label")}
        id={partId(props.ids, "prompt")}
        data-ink-container="prompt"
      >
        <T as="p" text={ex.prompt} />
        <PersonsNote persons={ex.persons} notes={ex.notes} registers={ex.registers} situation={ex.situation} answered={props.outcome !== undefined} prompt={ex.prompt} />
      </div>
      <AnswerAudio props={props} />
      <TypedAnswer
        props={props}
        label={t.format("exercise.answer.input-label", {
          language: props.language,
        })}
        answer={ex.canonical}
        parts={["prompt"]}
      />
    </div>
  );
};

/**
 * What a typed gap shows: what is typed, until the answer is accepted as the sentence's own word
 * (exactly, or with a typo, its marks or a variant spelling). Then the sentence's word itself, so its
 * reading shows as ruby as the rest of the sentence's does. Another accepted word (CORRECT_ALT) stays
 * as typed: the course pins no reading for it, and the feedback shows the sentence's word.
 */
export const gapFillOf = (
  ex: CompleteTranslation,
  draft: ViewProps["draft"],
  outcome: Outcome | undefined,
): TaggedText | undefined => {
  if (
    outcome !== undefined &&
    isCorrect(outcome.verdict) &&
    outcome.verdict !== "CORRECT_ALT" &&
    outcome.verdict !== "CORRECT_PROVISIONAL"
  )
    return ex.blank;
  return draft.tag === "text" && draft.text !== ""
    ? textOfSurface(ex.blank, draft.text)
    : undefined;
};

export const CompleteTranslationView = (
  props: Props<CompleteTranslation>,
): JSX.Element => {
  const { ex } = props;
  const t = useTranslator();
  return (
    <div className={styles.body}>
      <div
        className={styles.hint}
        role="group"
        aria-label={t.format("player.prompt.hint")}
        id={partId(props.ids, "hint")}
      >
        <T as="p" text={ex.prompt} />
        <PersonsNote persons={ex.persons} notes={ex.notes} registers={ex.registers} situation={ex.situation} answered={props.outcome !== undefined} prompt={ex.prompt} />
      </div>
      <AnswerAudio props={props} />
      <GapSentence
        before={ex.before}
        after={ex.after}
        fill={gapFillOf(ex, props.draft, props.outcome)}
        props={props}
        gloss="always"
      />
      <TypedAnswer
        props={props}
        label={t.format("player.blank.label")}
        answer={ex.blank}
        parts={["hint", "gap"]}
      />
    </div>
  );
};

// ------------------------------------------------------------------------------------ a word and its parts (ADR 0152)

/**
 * What the gap of a word being built shows (as `gapFillOf`): what is typed, then the sentence's word
 * itself once the answer is accepted as it, so its reading shows as the rest of the sentence's does.
 */
const builtFill = (
  ex: PartsWhole,
  draft: ViewProps["draft"],
  outcome: Outcome | undefined,
): TaggedText | undefined => {
  if (
    outcome !== undefined &&
    isCorrect(outcome.verdict) &&
    outcome.verdict !== "CORRECT_ALT" &&
    outcome.verdict !== "CORRECT_PROVISIONAL"
  )
    return ex.whole;
  return draft.tag === "text" && draft.text !== ""
    ? textOfSurface(ex.whole, draft.text)
    : undefined;
};

/**
 * Parts to whole (ADR 0152): what the sentence means, the sentence with one word left out, that
 * word's parts as a sum in its own order (in the target's direction), and a field to type the word
 * in. The field is described by all three, so a screen reader hears the parts as focus lands on it.
 */
export const PartsWholeView = (props: Props<PartsWhole>): JSX.Element => {
  const { ex } = props;
  const t = useTranslator();
  return (
    <div className={styles.body}>
      <div
        className={styles.hint}
        role="group"
        aria-label={t.format("player.prompt.hint")}
        id={partId(props.ids, "hint")}
      >
        <T as="p" text={ex.hint} />
        <PersonsNote persons={ex.persons} notes={ex.notes} prompt={ex.hint} />
      </div>
      <GapSentence
        before={ex.before}
        after={ex.after}
        fill={builtFill(ex, props.draft, props.outcome)}
        props={props}
        gloss="always"
      />
      <PartsList
        parts={ex.wordParts}
        lang={ex.whole.lang}
        label={t.format("player.parts.label")}
        ruby={props.ruby}
        marks={props.marks}
        id={partId(props.ids, "prompt")}
      />
      <TypedAnswer
        props={props}
        label={t.format("player.blank.label")}
        answer={ex.whole}
        parts={["hint", "gap", "prompt"]}
      />
      {/* Last, where the room kept for it (P15) leaves the sentence, its parts and the field together. */}
      <AnswerAudio props={props} />
    </div>
  );
};

/**
 * A word built that the course never writes (ADR 0172 §4): its parts as a sum, as `PartsWholeView` shows
 * them, and the field, with no sentence around them.
 */
export const WordBuildView = (props: Props<WordBuild>): JSX.Element => {
  const { ex } = props;
  const t = useTranslator();
  return (
    <div className={styles.body}>
      <PartsList
        parts={ex.wordParts}
        lang={ex.whole.lang}
        label={t.format("player.parts.label")}
        ruby={props.ruby}
        marks={props.marks}
        id={partId(props.ids, "prompt")}
      />
      <TypedAnswer
        props={props}
        label={t.format("player.word-build.label")}
        answer={ex.whole}
        parts={["prompt"]}
      />
    </div>
  );
};

/**
 * A word told apart from what it is not (ADR 0172 §4): its parts as a sum, and the ways to write it that
 * differ only where one rule comes out, under words met before that show how it does. No option is looked up: all but one are no word, and the parts say what it is.
 */
export const TellApartView = (props: Props<TellApart>): JSX.Element => {
  const { ex } = props;
  const t = useTranslator();
  useShortcuts(props, (i) => chooseByKey(props, i, ex.options.length));
  return (
    <div className={styles.body}>
      {ex.meet !== undefined && <MetWords like={ex.meet.like} unlike={ex.meet.unlike} ruby={props.ruby} marks={props.marks} />}
      <PartsList
        parts={ex.wordParts}
        lang={ex.options[ex.answer]?.lang ?? ex.orthography}
        label={t.format("player.parts.label")}
        ruby={props.ruby}
        marks={props.marks}
        id={partId(props.ids, "prompt")}
      />
      <Options
        texts={ex.options}
        grid
        describedBy={describedBy(props.ids, ["prompt"])}
        options={ex.options.map((o, i) => (
          <T key={i} text={o} ruby={props.ruby} marks={props.marks} />
        ))}
        selected={selectedOf(props)}
        answer={ex.answer}
        outcome={props.outcome}
        locked={props.locked}
        onSelect={(i) => choose(props, i)}
      />
    </div>
  );
};

/**
 * Whole to parts (ADR 0152): the sentence with one word marked, and parts to pick that word's from:
 * toggle tiles, in any order; a number key toggles a tile and Backspace takes the last pick back.
 * What the sentence means would name the parts, so it shows once the card is answered, in room kept
 * for it (P15); so do the words' meanings on a tap. Once answered, the word's parts are marked, and
 * any other the learner picked.
 */
export const WholePartsView = (props: Props<WholeParts>): JSX.Element => {
  const { ex, dispatch, locked } = props;
  const t = useTranslator();
  const picked = props.draft.tag === "tiles" ? props.draft.order : [];
  const answered = props.outcome !== undefined;
  // The parts' words alike (ADR 0132): the word's own lexeme, often new, would keep a reading the others lose.
  const partTexts = useMemo(() => ex.options.flatMap((part) => (part.text === undefined ? [] : [part.text])), [ex.options]);
  const pick = (order: readonly number[]): void =>
    dispatch({ tag: "input", draft: { tag: "tiles", order } });
  const toggle = (i: number): void => {
    if (locked || i >= ex.options.length) return;
    pick(picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i]);
  };
  // A part picked by its number key sends the focus to Check, so Enter checks rather than pressing
  // the part the focus was left on.
  const region = useRef<HTMLDivElement>(null);
  const byKey = useRef(false);
  useLayoutEffect(() => {
    if (!byKey.current) return;
    byKey.current = false;
    if (region.current !== null) focusCheck(region.current);
  });
  useShortcuts(props, (i) => {
    if (locked || i >= ex.options.length) return;
    byKey.current = true;
    toggle(i);
  }, () => {
    if (picked.length > 0) pick(picked.slice(0, -1));
  });
  const described = describedBy(props.ids, ["prompt"]);
  return (
    <div className={styles.body} ref={region}>
      <div
        className={styles.prompt}
        role="group"
        aria-label={t.format("player.word-in-sentence.label")}
        id={partId(props.ids, "prompt")}
        data-ink-container="prompt"
        data-parts-word=""
      >
        <T
          as="p"
          text={ex.prompt}
          emphasis={[ex.word]}
          ruby={props.ruby}
          marks={props.marks}
          {...tapsOn(props, "sentence", ex.prompt, "answered")}
        />
      </div>
      <div
        className={`${styles.hint} ${styles.afterAnswer}`}
        role="group"
        aria-label={t.format("player.meaning.label")}
        data-hidden={answered ? undefined : ""}
        data-parts-meaning=""
      >
        <T as="p" text={ex.translation} />
      </div>
      <AnswerAudio props={props} />
      <ChoiceWords texts={partTexts}>
        <div
          className={styles.bank}
          role="group"
          aria-label={t.format("player.parts.options")}
          data-parts-options=""
        >
          {ex.options.map((part, i) => {
            const own = ex.solution.includes(i);
            const chosen = picked.includes(i);
            return (
              <button
                key={part.id}
                type="button"
                className={`${styles.tile} ${styles.partTile}`}
                aria-pressed={chosen}
                disabled={locked}
                autoFocus={i === 0}
                {...(i === 0 && described !== undefined
                  ? { "aria-describedby": described }
                  : {})}
                data-part-option={i}
                data-correct={(answered && own) || undefined}
                data-wrong={(answered && !own && chosen) || undefined}
                onClick={() => toggle(i)}
              >
                <PartLabel part={part} ruby={props.ruby} marks={props.marks} />
              </button>
            );
          })}
        </div>
      </ChoiceWords>
    </div>
  );
};

// ------------------------------------------------------------------------------------ pronunciation (ADR 0054)

/** The sentence with the word asked about marked, and what the sentence means (ADR 0095). */
const WordInSentence = ({
  sentence,
  word,
  translation,
  persons,
  notes,
  registers,
  ruby,
  ids,
  taps,
  labelId = "player.word-in-sentence.label",
}: {
  sentence: TaggedText;
  word: number;
  translation: TaggedText;
  /** Who speaks and who is spoken to: a word's marks or reading can be its person (كيفَك, كيفِك). */
  persons: Persons | undefined;
  /** What else its author says of the sentence, in the support language (ADR 0147). */
  notes?: readonly TaggedText[] | undefined;
  /** The speech levels the sentence is in, where a card asks the learner to write it (transform, ADR 0175). */
  registers?: readonly string[] | undefined;
  /** The reading layer shown (the learner's choice), or none: cards that ask a word's marks show the sentence bare. */
  ruby: SchemeId | false;
  ids: ViewProps["ids"];
  /** Tap-for-gloss on the sentence, once answered (P1): a gloss shows the word's marks and reading. */
  taps: Pick<TProps, "onTokenPress" | "pressed">;
  /** What the sentence is to the learner (P10). */
  labelId?: MessageId;
}): JSX.Element => {
  const t = useTranslator();
  return (
    <>
      <div
        className={styles.prompt}
        role="group"
        aria-label={t.format(labelId)}
        id={partId(ids, "prompt")}
        data-ink-container="prompt"
        data-pronounce-word=""
      >
        <T
          as="p"
          text={sentence}
          emphasis={[word]}
          marks="show"
          ruby={ruby}
          {...taps}
        />
      </div>
      <div
        className={styles.hint}
        role="group"
        aria-label={t.format("player.meaning.label")}
        id={partId(ids, "hint")}
        data-pronounce-meaning=""
      >
        <T as="p" text={translation} />
        <PersonsNote persons={persons} notes={notes} registers={registers} prompt={translation} />
      </div>
    </>
  );
};

/**
 * Vowel marks (ADR 0098): the word with its marks, chosen among other vocalizations of its letters.
 * Where an orthography of the course writes the vowels (Arabizi), the learner may type the word in it
 * instead; the number keys then type, not choose.
 */
export const VocalizeView = (props: Props<Vocalize>): JSX.Element => {
  const { ex, dispatch, locked } = props;
  const t = useTranslator();
  const [spelling, setSpelling] = useState(false);
  const spelled = ex.spelled;
  const typing = spelling && spelled !== undefined;
  useShortcuts(
    props,
    typing ? undefined : (i) => chooseByKey(props, i, ex.options.length),
  );
  const name =
    spelled === undefined
      ? ""
      : orthographyName(t, props.course, spelled.orthography);
  const switchTo = (on: boolean): void => {
    setSpelling(on);
    dispatch({
      tag: "input",
      draft: on ? { tag: "text", text: "" } : { tag: "choice", index: null },
    });
  };
  const optionTaps = useOptionTaps(props, ex.options);
  return (
    <div className={styles.body}>
      <WordInSentence
        sentence={ex.prompt}
        word={ex.word}
        translation={ex.translation}
        persons={ex.persons}
        notes={ex.notes}
        ruby={false}
        ids={props.ids}
        taps={tapsOn(props, "sentence", ex.prompt, "answered")}
      />
      <AnswerAudio props={props} />
      {typing ? (
        <TypedAnswer
          props={props}
          label={t.format("player.vocalize.spelled-label", {
            orthography: name,
          })}
          answer={spelled}
          keys={[]}
          parts={["prompt", "hint"]}
        />
      ) : (
        <Options
          texts={ex.options}
          lookUp={optionTaps.lookUp}
          grid
          describedBy={describedBy(props.ids, ["prompt", "hint"])}
          options={ex.options.map((o, i) => (
            <T key={i} text={o} {...optionTaps.taps(o, i)} marks="show" />
          ))}
          selected={selectedOf(props)}
          answer={ex.answer}
          outcome={props.outcome}
          locked={locked}
          onSelect={(i) => choose(props, i)}
        />
      )}
      {spelled !== undefined && !locked && (
        <button
          type="button"
          className={styles.secondary}
          onClick={() => switchTo(!spelling)}
          aria-pressed={spelling}
          data-action="vocalize-spelled"
        >
          {spelling
            ? t.format("player.vocalize.use-options")
            : t.format("player.vocalize.use-spelled", { orthography: name })}
        </button>
      )}
    </div>
  );
};

/**
 * Vowel marks put on a word's letters (ADR 0137): the sentence with the word marked; the word as it is
 * being marked, one run of text, so joined letters stay joined and marks sit on their letters; its
 * letters, the one being marked pressed; and the profile's marks on buttons, each on a dotted circle.
 * A mark goes on the chosen letter (pressed again, it comes off). The letter stays chosen while the
 * course's words ever give it more marks (a dagesh, then its vowel); otherwise the next one is chosen.
 * Backspace, or Take back, removes the last mark put on.
 */
export const VocalizeBuildView = (props: Props<VocalizeBuild>): JSX.Element => {
  const { ex, dispatch, locked } = props;
  const t = useTranslator();
  const [marks, setMarks] = useState<readonly (readonly string[])[]>(() =>
    ex.letters.map(() => []),
  );
  const [at, setAt] = useState(0);
  const [put, setPut] = useState<readonly number[]>([]);
  const counted = (ms: readonly string[]): readonly string[] =>
    ms.filter((m) => !ex.optional.includes(m));
  const letterWith = (i: number, ms: readonly string[]): string =>
    `${ex.letters[i] ?? ""}${ms.join("")}`.normalize("NFC");
  const built = (all: readonly (readonly string[])[]): string =>
    ex.letters
      .map((_, i) => letterWith(i, all[i] ?? []))
      .join("")
      .normalize("NFC");
  /** Whether the course's words give letter `i` more marks than `ms`, with them. */
  const more = (i: number, ms: readonly string[]): boolean =>
    (ex.combos[i] ?? []).some((c) => {
      const want = new Set(Array.from(c));
      const have = counted(ms);
      return want.size > have.length && have.every((m) => want.has(m));
    });
  const commit = (
    next: readonly (readonly string[])[],
    order: readonly number[],
  ): void => {
    setMarks(next);
    setPut(order);
    dispatch({
      tag: "input",
      draft: { tag: "text", text: order.length === 0 ? "" : built(next) },
    });
  };
  const toggle = (mark: string): void => {
    if (locked) return;
    const now = marks[at] ?? [];
    const on = now.includes(mark);
    const mine = on ? now.filter((m) => m !== mark) : [...now, mark];
    const next = marks.map((m, i) => (i === at ? mine : m));
    const last = put.lastIndexOf(at);
    commit(next, on ? put.filter((_, k) => k !== last) : [...put, at]);
    if (!on && !more(at, mine) && at < ex.letters.length - 1) setAt(at + 1);
  };
  const undo = (): void => {
    const i = put.at(-1);
    if (locked || i === undefined) return;
    commit(
      marks.map((m, k) => (k === i ? m.slice(0, -1) : m)),
      put.slice(0, -1),
    );
    setAt(i);
  };
  useShortcuts(props, undefined, undo);
  return (
    <div className={styles.body}>
      <WordInSentence
        sentence={ex.prompt}
        word={ex.word}
        translation={ex.translation}
        persons={ex.persons}
        notes={ex.notes}
        ruby={false}
        ids={props.ids}
        taps={tapsOn(props, "sentence", ex.prompt, "answered")}
      />
      <AnswerAudio props={props} />
      <div
        className={styles.target}
        dir={directionOf(ex.vocalized.lang)}
        data-target-region=""
      >
        <div
          className={styles.answerRow}
          role="group"
          aria-label={t.format("player.vocalize-build.word")}
        >
          <span
            className={`${styles.tile} ${styles.spelled}`}
            data-spelled-word={put.join(" ")}
            data-ink-container="tile"
          >
            <T
              text={textOfSurface(ex.vocalized, built(marks))}
              marks="show"
              ruby={false}
            />
          </span>
        </div>
        <div
          className={styles.bank}
          role="group"
          aria-label={t.format("player.vocalize-build.letters")}
        >
          {ex.letters.map((_, i) => (
            <button
              key={i}
              type="button"
              className={`${styles.tile} ${styles.markKey}`}
              aria-pressed={i === at}
              aria-describedby={describedBy(props.ids, ["prompt", "hint"])}
              disabled={locked}
              data-letter={i}
              onClick={() => setAt(i)}
            >
              <T
                text={textOfSurface(
                  ex.vocalized,
                  letterWith(i, marks[i] ?? []),
                )}
                marks="show"
                ruby={false}
              />
            </button>
          ))}
        </div>
        <div
          className={styles.bank}
          role="group"
          aria-label={t.format("player.vocalize-build.marks")}
        >
          {ex.marks.map((m) => (
            <button
              key={m}
              type="button"
              className={`${styles.tile} ${styles.markKey}`}
              aria-pressed={(marks[at] ?? []).includes(m)}
              disabled={locked}
              data-mark={m}
              onClick={() => toggle(m)}
            >
              <T
                text={textOfSurface(ex.vocalized, `\u25CC${m}`)}
                marks="show"
                ruby={false}
              />
            </button>
          ))}
          <button
            type="button"
            className={styles.secondary}
            disabled={locked || put.length === 0}
            onClick={undo}
            data-action="undo-mark"
          >
            {t.format("player.vocalize-build.undo")}
          </button>
        </div>
      </div>
    </div>
  );
};

/** A reading: the sentence without ruby (the word's ruby is the answer), typed in the scheme's letters. */
export const TranscribeView = (props: Props<Transcribe>): JSX.Element => {
  const { ex } = props;
  const t = useTranslator();
  const scheme = `player.transcribe.label.${ex.scheme}`;
  // Where the orthography is read in several traditions, the label names the one asked (ADR 0138).
  const label =
    ex.tradition !== undefined
      ? t.format("player.transcribe.label.tradition", { scheme: schemeName(t, ex.tradition) })
      : t.format(t.has(scheme) ? scheme : "player.transcribe.label");
  return (
    <div className={styles.body}>
      <WordInSentence
        sentence={props.outcome === undefined ? answerReadingHidden(ex.prompt, ex.word) : ex.prompt}
        word={ex.word}
        translation={ex.translation}
        persons={ex.persons}
        notes={ex.notes}
        ruby={props.ruby}
        ids={props.ids}
        taps={tapsOn(props, "sentence", ex.prompt, "answered")}
      />
      <AnswerAudio props={props} />
      {/* Typed as text of its answer orthography (Schluessel, ADR 0131): that profile's letters on the bar (ä, ŋ, ḫ…). */}
      <TypedAnswer
        props={props}
        label={label}
        answer={ex.reading}
        keys={typedByProfile(ex.scheme) ? undefined : []}
        parts={["prompt", "hint"]}
      />
    </div>
  );
};

// ------------------------------------------------------------------------------------ composed sentences (ADR 0171)

/**
 * A transformation: the sentence the course writes, what it means and its word to change marked, then what the
 * sentence is now about (the word put in, by its meaning); the learner types the whole sentence again, every
 * word that agrees with the new one changed. The composed sentence has no clip of its own, and the sentence
 * shown is not the answer: nothing is said, before or after.
 */
export const TransformView = (props: Props<Transform>): JSX.Element => {
  const { ex } = props;
  const t = useTranslator();
  return (
    <div className={styles.body}>
      <WordInSentence
        sentence={ex.prompt}
        word={ex.word}
        translation={ex.translation}
        persons={ex.persons}
        registers={ex.registers}
        ruby={props.ruby}
        ids={props.ids}
        taps={tapsOn(props, "sentence", ex.prompt, "always")}
        labelId="player.transform.sentence.label"
      />
      <div
        className={styles.hint}
        role="group"
        aria-label={t.format("player.transform.about.label")}
        id={partId(props.ids, "gap")}
        data-transform-about=""
      >
        <p className={styles.aboutLabel}>{t.format("player.transform.about.label")}</p>
        <T as="p" text={ex.about} />
      </div>
      <TypedAnswer
        props={props}
        label={t.format("exercise.answer.input-label", { language: props.language })}
        answer={ex.canonical}
        parts={["prompt", "hint", "gap"]}
      />
    </div>
  );
};

/**
 * A sentence said again in another speech level (ADR 0175): the sentence in its level, what it means, and the level
 * or situation it is now to be said in; the learner types it there. The levels are named, never the words to change.
 */
export const LevelChangeView = (props: Props<LevelChange>): JSX.Element => {
  const { ex } = props;
  const t = useTranslator();
  const answered = props.outcome !== undefined;
  return (
    <div className={styles.body}>
      <div
        className={styles.prompt}
        role="group"
        aria-label={t.format("player.level-change.sentence.label")}
        id={partId(props.ids, "prompt")}
        data-ink-container="prompt"
        data-level-change-from=""
      >
        <T as="p" text={ex.prompt} ruby={props.ruby} {...tapsOn(props, "sentence", ex.prompt, "always")} />
        <PersonsNote persons={undefined} registers={ex.fromRegisters} prompt={ex.prompt} />
      </div>
      <div className={styles.hint} role="group" aria-label={t.format("player.meaning.label")} id={partId(props.ids, "hint")}>
        <T as="p" text={ex.translation} />
      </div>
      <div
        className={styles.hint}
        role="group"
        aria-label={t.format("player.level-change.to.label")}
        id={partId(props.ids, "gap")}
        data-level-change-to=""
      >
        <p className={styles.aboutLabel}>{t.format("player.level-change.to.label")}</p>
        <PersonsNote persons={ex.persons} notes={ex.notes} registers={ex.registers} situation={ex.situation} answered={answered} prompt={ex.prompt} />
      </div>
      <TypedAnswer
        props={props}
        label={t.format("exercise.answer.input-label", { language: props.language })}
        answer={ex.canonical}
        parts={["prompt", "hint", "gap"]}
      />
    </div>
  );
};

/** One word's glosses, as the Leipzig line writes them: a piece's glosses joined by ".", pieces by - (= a clitic). */
const GlossLine = ({ word, dir }: { readonly word: ComposeGloss["glosses"][number]; readonly dir: "ltr" | "rtl" }): JSX.Element => (
  <span className={styles.glossLine} dir={dir}>
    {word.pieces.map((piece, k) => (
      <Fragment key={k}>
        {k > 0 && (
          <span className={styles.glossJoin} aria-hidden="true">
            {piece.clitic === true ? "=" : "-"}
          </span>
        )}
        {piece.gloss.map((g, j) => (
          <Fragment key={j}>
            {j > 0 && "."}
            {"label" in g ? <GlossLabel label={g.label} /> : <T text={g.meaning} />}
          </Fragment>
        ))}
      </Fragment>
    ))}
  </span>
);

/**
 * The direction the glosses are written in: their support language's, from the first meaning (a word of labels
 * alone is Leipzig's abbreviations, written left to right).
 */
const glossDirection = (glosses: ComposeGloss["glosses"]): "ltr" | "rtl" => {
  for (const word of glosses) {
    for (const piece of word.pieces) {
      for (const g of piece.gloss) if (!("label" in g)) return directionOf(g.meaning.lang);
    }
  }
  return "ltr";
};

/**
 * A composed sentence asked by its glosses (glosses stand in for a translation, ADR 0171): its words in its own
 * order and direction, as interlinear slots: a box a word, in the sentence's direction, with that word's glosses
 * under it in theirs. The boxes say where the sentence starts and how many words it has, which the glosses alone
 * cannot when their direction differs from the sentence's (Latin glosses under Arabic). Once answered, each box
 * shows its word, tappable for its meaning (P1): a tap looks the word up in the whole sentence, so a phrase or a
 * word glossed by its neighbours is found as it is in a sentence card. The learner types the sentence. No clip.
 */
export const ComposeGlossView = (props: Props<ComposeGloss>): JSX.Element => {
  const { ex } = props;
  const t = useTranslator();
  const dir = glossDirection(ex.glosses);
  const at = wordIndexes(ex.canonical);
  const answered = props.outcome !== undefined;
  // Each word shown is one token of the sentence itself, so a tap on it names the sentence's own token.
  const taps = tapsOn(props, "answer", ex.canonical, "answered");
  return (
    <div className={styles.body}>
      <ol
        className={styles.glossedWords}
        dir={directionOf(ex.canonical.lang)}
        aria-label={t.format("player.compose-gloss.label")}
        id={partId(props.ids, "prompt")}
        data-compose-gloss=""
      >
        {ex.glosses.map((word, k) => {
          const shown = answered ? wordAt(ex.canonical, at[k] ?? -1) : undefined;
          return (
            <li key={k} className={styles.glossedWord}>
              <span className={styles.glossSlot} data-gloss-slot={shown === undefined ? "" : "filled"} aria-hidden={shown === undefined || undefined}>
                {shown !== undefined && <T text={shown} {...taps} />}
              </span>
              <GlossLine word={word} dir={dir} />
            </li>
          );
        })}
      </ol>
      <PersonsNote persons={undefined} registers={ex.registers} situation={ex.situation} answered={answered} prompt={ex.canonical} />
      <TypedAnswer
        props={props}
        label={t.format("exercise.answer.input-label", { language: props.language })}
        answer={ex.canonical}
        parts={["prompt"]}
      />
    </div>
  );
};

// ------------------------------------------------------------------------------------ pairs

/**
 * Match-pairs: pick one word and one meaning; right pairs lock, wrong ones count as mistakes. For the
 * keyboard and screen readers (P10): a pair that locks hands the focus on to the next open word in
 * its column (never back to the page), and each try is announced, a miss with its sound too.
 */
export const MatchPairsView = (props: Props<MatchPairs>): JSX.Element => {
  const { ex, dispatch, locked } = props;
  const t = useTranslator();
  const [picked, setPicked] = useState<{
    readonly side: "left" | "right";
    readonly index: number;
  } | null>(null);
  const [miss, setMiss] = useState<readonly [number, number] | null>(null);
  // What the last try was, for the live region; `n` makes the same news twice in a row news again.
  const [news, setNews] = useState<{
    readonly n: number;
    readonly kind: "match" | "miss";
  } | null>(null);
  const pairsRef = useRef<HTMLDivElement>(null);
  const focusNext = useRef<string | null>(null);
  const matched = props.draft.tag === "pairs" ? props.draft.matched : [];
  const mistakes = props.draft.tag === "pairs" ? props.draft.mistakes : 0;
  const matchedRight = new Set(matched.map((l) => ex.pairs[l]));
  // A word says itself when tapped, if it has a clip and sound is on; the clips load with the card.
  const voice = useRef<HTMLAudioElement | null>(null);
  const voices = useClipElements();
  const { element: voiceFor, release } = voices;
  const clipOf = (i: number) => props.course.audio[ex.parts[i] ?? ""]?.normal;
  const { imageUrl, sound } = props;
  useEffect(() => {
    if (sound === false) return;
    for (const part of ex.parts) {
      const clip = props.course.audio[part]?.normal;
      if (clip !== undefined) voiceFor(clip, imageUrl(clip.path));
    }
  }, [ex.parts, imageUrl, props.course.audio, sound, voiceFor]);
  useEffect(() => release, [release]);
  const say = (i: number): void => {
    const clip = clipOf(i);
    if (clip === undefined || props.sound === false) return;
    voice.current?.pause();
    const el = voiceFor(clip, props.imageUrl(clip.path));
    el.currentTime = 0;
    voice.current = el;
    void el.play().catch(() => undefined);
  };

  useLayoutEffect(() => {
    const next = focusNext.current;
    focusNext.current = null;
    if (next !== null)
      pairsRef.current
        ?.querySelector<HTMLElement>(`[data-pair="${next}"]`)
        ?.focus({ preventScroll: true });
  });

  /** The next open word after `index` in a column (else before it), once `left` and `right` are matched. */
  const openAfter = (
    side: "left" | "right",
    index: number,
    left: number,
    right: number,
  ): string | undefined => {
    const open = (side === "left" ? ex.left : ex.right)
      .map((_, i) => i)
      .filter((i) =>
        side === "left"
          ? i !== left && !matched.includes(i)
          : i !== right && !matchedRight.has(i),
      );
    const next = open.find((i) => i > index) ?? open.findLast((i) => i < index);
    return next === undefined ? undefined : `${side}-${next}`;
  };
  const attempt = (left: number, right: number, by: "left" | "right"): void => {
    setPicked(null);
    setNews((n) => ({
      n: (n?.n ?? 0) + 1,
      kind: ex.pairs[left] === right ? "match" : "miss",
    }));
    if (ex.pairs[left] === right) {
      const next = [...matched, left];
      // The button pressed locks. The focus goes where the next pair starts: the next open item in the
      // column the learner picked from first (a word, usually), else in the other one.
      const first = by === "left" ? "right" : "left";
      focusNext.current =
        openAfter(first, first === "left" ? left : right, left, right) ??
        openAfter(by, by === "left" ? left : right, left, right) ??
        null;
      dispatch({
        tag: "input",
        draft: { tag: "pairs", matched: next, mistakes },
      });
      if (next.length === ex.left.length) dispatch({ tag: "submit" });
    } else {
      setMiss([left, right]);
      if (props.sound !== false) playFeedbackSound("wrong");
      dispatch({
        tag: "input",
        draft: { tag: "pairs", matched, mistakes: mistakes + 1 },
      });
    }
  };
  const pick = (side: "left" | "right", index: number): void => {
    if (locked) return;
    if (side === "left") say(index);
    setMiss(null);
    if (picked === null || picked.side === side) setPicked({ side, index });
    else
      attempt(
        side === "left" ? index : picked.index,
        side === "right" ? index : picked.index,
        side,
      );
  };
  const column = (
    side: "left" | "right",
    items: readonly TaggedText[],
    label: string,
  ): JSX.Element => (
    <div
      className={styles.pairColumn}
      role="group"
      aria-label={label}
      aria-describedby={
        side === "left" ? describedBy(props.ids, []) : undefined
      }
      data-pair-column={side}
    >
      {items.map((item, i) => {
        const done =
          side === "left" ? matched.includes(i) : matchedRight.has(i);
        const isPicked = picked?.side === side && picked.index === i;
        const isMiss =
          miss !== null && (side === "left" ? miss[0] === i : miss[1] === i);
        return (
          <button
            key={i}
            type="button"
            className={styles.pair}
            disabled={locked || done}
            aria-pressed={isPicked}
            autoFocus={side === "left" && i === 0}
            data-pair={`${side}-${i}`}
            data-clip={side === "left" ? clipOf(i)?.path : undefined}
            data-matched={done || undefined}
            data-miss={isMiss || undefined}
            data-ink-container="tile"
            onClick={() => pick(side, i)}
          >
            <T
              text={item}
              ruby={side === "left" ? props.ruby : false}
              marks={props.marks}
            />
          </button>
        );
      })}
    </div>
  );
  return (
    <div className={styles.body}>
      <div ref={pairsRef} className={styles.pairs}>
        {column(
          "left",
          ex.left,
          t.format("player.pairs.words", { language: props.language }),
        )}
        {column("right", ex.right, t.format("player.pairs.meanings"))}
      </div>
      <p
        className={styles.spokenName}
        role="status"
        data-pairs-news={news?.kind}
      >
        {news !== null && (
          <span key={news.n}>
            {t.format(
              news.kind === "match"
                ? "player.pairs.match"
                : "player.pairs.miss",
            )}
          </span>
        )}
      </p>
    </div>
  );
};

// ------------------------------------------------------------------------------------ speaking

/**
 * Speak, tier 0 (§10.4): hear the model, read the sentence aloud, optionally record and play it
 * back, then rate yourself. Nothing is checked automatically and nothing is stored: the recording
 * lives in this component only. Record has the focus, so a stray Enter never rates the card.
 */
export const SpeakView = (props: Props<Speak>): JSX.Element => {
  const { ex, dispatch, locked } = props;
  const t = useTranslator();
  // The last recording, to play back: an object URL for as long as the recorder is idle.
  const [last, setLast] = useState<string | undefined>(undefined);
  const recorder = useRecording(true, (blob) =>
    setLast(URL.createObjectURL(blob)),
  );
  const played = recorder.state === "idle" ? last : undefined;
  const recording = played !== undefined ? "done" : recorder.state;
  // A finished recording's URL is freed when another recording starts or the card goes away.
  useEffect(
    () => () => {
      if (played !== undefined) URL.revokeObjectURL(played);
    },
    [played],
  );
  const rate = (rating: SelfRating): void => {
    if (locked) return;
    dispatch({ tag: "input", draft: { tag: "self-rating", rating } });
    dispatch({ tag: "submit" });
  };
  const ratings: readonly [
    SelfRating,
    (
      | "player.speak.rate.good"
      | "player.speak.rate.hard"
      | "player.speak.rate.again"
    ),
  ][] = [
    ["good", "player.speak.rate.good"],
    ["hard", "player.speak.rate.hard"],
    ["again", "player.speak.rate.again"],
  ];
  const description = describedBy(props.ids, ["prompt", "hint"]);
  return (
    <div className={styles.body}>
      {/* The sentence's clip is the model to imitate: said as the card opens and again once rated. */}
      <TargetPrompt
        text={ex.prompt}
        props={props}
        labelId="player.prompt.say"
        gloss="always"
        sayOnOpen
      />
      <div className={styles.hint} id={partId(props.ids, "hint")}>
        <T as="p" text={ex.translation} />
      </div>
      <div className={styles.recorder} data-recorder={recording}>
        {!recorder.supported || recording === "unavailable" ? (
          <p className={styles.muted}>{t.format("player.speak.unavailable")}</p>
        ) : recording === "recording" ? (
          <>
            <span role="status">{t.format("player.speak.recording")}</span>
            <button
              type="button"
              className={styles.secondary}
              onClick={recorder.stop}
              data-action="stop"
            >
              {t.format("player.speak.stop")}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className={styles.secondary}
              disabled={locked}
              autoFocus={!locked}
              aria-describedby={description}
              onClick={() => void recorder.start()}
              data-action="record"
            >
              {t.format("player.speak.record")}
            </button>
            {played !== undefined && (
              <button
                type="button"
                className={styles.secondary}
                onClick={() => void new Audio(played).play()}
                data-action="play-recording"
              >
                {t.format("player.speak.play")}
              </button>
            )}
          </>
        )}
      </div>
      <div
        className={styles.ratings}
        role="group"
        aria-label={t.format("player.speak.rate")}
      >
        <p className={styles.label}>{t.format("player.speak.rate")}</p>
        {ratings.map(([rating, message], i) => (
          <button
            key={rating}
            type="button"
            className={styles.secondary}
            disabled={locked}
            autoFocus={i === 0 && !recorder.supported}
            aria-describedby={
              i === 0 && !recorder.supported ? description : undefined
            }
            data-rating={rating}
            onClick={() => rate(rating)}
          >
            {t.format(message)}
          </button>
        ))}
      </div>
    </div>
  );
};

// ------------------------------------------------------------------------------------ scored speaking (Phase 9)

/** silent: no voice in the recording; partial: voice, but too little for every syllable. */
type Scoring = "idle" | "scoring" | "silent" | "partial";

/** One syllable's feedback: the syllable (its reading) and what was heard. */
const SyllableNote = ({
  syllable,
  score,
  system,
  ex,
}: {
  syllable: ToneScore["syllables"][number];
  score: ToneScore;
  system: ToneSystem;
  ex: SpeakScored | ListenSpeak;
}): JSX.Element => {
  const t = useTranslator();
  const lang = (readingScheme(system.scheme)?.lang ??
    "und-Latn") as TaggedText["lang"];
  const reading: TaggedText = {
    lang,
    orthography: ex.orthography as TaggedText["orthography"],
    tokens: [{ surface: syllable.syllable, kind: "lexical" }],
  };
  const expected = system.tones[syllable.tone]?.shape ?? "level";
  return (
    <li
      data-syllable={syllable.syllable}
      data-heard={syllable.heard?.tone ?? syllable.heard?.shape ?? "-"}
    >
      <T text={reading} />{" "}
      {score.calibrated && syllable.heard?.tone !== undefined
        ? t.format("player.speech.tone-off", {
            heard: Number(syllable.heard.tone),
            expected: Number(syllable.tone),
          })
        : t.format("player.speech.contour-off", {
            expected: t.format(`player.speech.contour.${expected}`),
          })}
    </li>
  );
};

/**
 * Speak, scored (§10.4): record, and the device scores tones where the course has them while the
 * server (if the app has one) scores words and phones; the recording is dropped after. Without a
 * microphone, the learner rates themselves as at tier 0.
 */
export const SpeechView = (
  props: Props<SpeakScored | ListenSpeak>,
): JSX.Element => {
  const { ex, dispatch, locked, outcome } = props;
  const t = useTranslator();
  const services = useSpeech();
  const [scoring, setScoring] = useState<Scoring>("idle");
  const recorder = useRecorder((audio: Decoded) => {
    setScoring("scoring");
    void (async () => {
      // Voice or silence; tones and the pitch range only where the device scores them (off: ADR 0093).
      const device = hearOnDevice(
        audio.samples,
        audio.sampleRate,
        ex.prompt,
        services.calibration,
      );
      if (device.tag !== "heard") {
        setScoring(device.tag);
        return;
      }
      const server =
        services.score === undefined
          ? undefined
          : await toPcm16k(audio)
              .then((pcm) => services.score?.(ex, pcm))
              .catch(() => undefined);
      if (device.calibration !== undefined)
        services.onCalibration?.(device.calibration);
      const result: SpeechResult = {
        silent: false,
        tone: device.tone,
        words: server?.words,
        phones: server?.phones,
      };
      setScoring("idle");
      dispatch({ tag: "input", draft: { tag: "speech", result } });
      dispatch({ tag: "submit" });
    })();
  });
  const result = props.draft.tag === "speech" ? props.draft.result : null;
  const off = result?.tone?.syllables.filter((s) => !s.ok) ?? [];
  // Where the device scored tones: the tone system the prompt's readings carry (its scheme's data).
  const system =
    result?.tone === undefined ? undefined : toneSystemOf(ex.prompt);
  const heard = (result?.words as { heard?: TaggedText } | undefined)?.heard;
  const rate = (rating: SelfRating): void => {
    if (locked) return;
    dispatch({ tag: "input", draft: { tag: "self-rating", rating } });
    dispatch({ tag: "submit" });
  };
  const description = describedBy(
    props.ids,
    ex.template === "speak" ? ["prompt", "hint"] : [],
  );
  return (
    <div className={styles.body}>
      {ex.template === "listen-speak" ? (
        <ListenPrompt
          audio={ex.audio}
          props={props}
          transcript={ex.prompt}
          translation={ex.translation}
        />
      ) : (
        <TargetPrompt
          text={ex.prompt}
          props={props}
          labelId="player.prompt.say"
          gloss="always"
        />
      )}
      {ex.template === "speak" && (
        <div className={styles.hint} id={partId(props.ids, "hint")}>
          <T as="p" text={ex.translation} />
        </div>
      )}
      {outcome === undefined && (
        <div
          className={styles.recorder}
          data-recorder={recorder.state}
          data-scoring={scoring}
        >
          {recorder.state === "unavailable" ? (
            <div
              className={styles.ratings}
              role="group"
              aria-label={t.format("player.speech.rate-instead")}
            >
              <p className={styles.label}>
                {t.format("player.speech.rate-instead")}
              </p>
              {(["good", "hard", "again"] as const).map((rating, i) => (
                <button
                  key={rating}
                  type="button"
                  className={styles.secondary}
                  disabled={locked}
                  autoFocus={i === 0 && !locked}
                  aria-describedby={i === 0 ? description : undefined}
                  data-rating={rating}
                  onClick={() => rate(rating)}
                >
                  {t.format(`player.speak.rate.${rating}`)}
                </button>
              ))}
            </div>
          ) : recorder.state === "recording" ? (
            <>
              <span role="status">{t.format("player.speak.recording")}</span>
              <button
                type="button"
                className={styles.secondary}
                onClick={recorder.stop}
                data-action="stop"
              >
                {t.format("player.speak.stop")}
              </button>
            </>
          ) : (
            <button
              type="button"
              className={styles.secondary}
              disabled={locked || scoring === "scoring"}
              // Record has the focus, as on a self-rated card: a stray Enter never rates anything.
              autoFocus={!locked}
              aria-describedby={description}
              onClick={() => {
                setScoring("idle");
                void recorder.start();
              }}
              data-action="record"
            >
              {t.format("player.speak.record")}
            </button>
          )}
          <p
            className={styles.muted}
            role="status"
            data-speech-status={scoring}
          >
            {scoring === "scoring"
              ? t.format("player.speech.checking")
              : scoring === "silent"
                ? t.format("player.speech.silent")
                : scoring === "partial"
                  ? t.format("player.speech.partial")
                  : ""}
          </p>
        </div>
      )}
      {outcome !== undefined && result !== null && (
        <div
          className={styles.solution}
          data-speech-result=""
          data-ink-container="speech"
        >
          {heard !== undefined && (
            <>
              <span className={styles.label}>
                {t.format("player.speech.heard")}
              </span>
              <T as="p" text={heard} />
            </>
          )}
          {result.tone !== undefined && !result.tone.calibrated && (
            <p className={styles.muted}>
              {t.format("player.speech.calibrating")}
            </p>
          )}
          {result.tone !== undefined &&
            system !== undefined &&
            off.length > 0 && (
              <ul className={styles.notes} data-tone-feedback="">
                {off.map((s, i) => (
                  <SyllableNote
                    key={i}
                    syllable={s}
                    score={result.tone as ToneScore}
                    system={system}
                    ex={ex}
                  />
                ))}
              </ul>
            )}
        </div>
      )}
    </div>
  );
};

/** Which tone? Hear one syllable, pick its tone; the syllable and its reading show after. */
export const ToneIdentifyView = (props: Props<ToneIdentify>): JSX.Element => {
  const { ex } = props;
  const t = useTranslator();
  useShortcuts(props, (i) => chooseByKey(props, i, ex.tones.length));
  // The tone and the name of its pitch, from the scheme's data (ADR 0109): 1 · high level.
  const label = (tone: string): string => {
    const name = toneName(
      t,
      readingScheme(toneSystemById(ex.system)?.scheme ?? "")?.names,
      tone,
    );
    return name === undefined
      ? tone
      : t.format("player.tone.label", { tone, name });
  };
  return (
    <div className={styles.body}>
      <ListenPrompt
        audio={ex.audio}
        props={props}
        transcript={ex.syllable}
        translation={ex.translation}
      />
      <Options
        describedBy={describedBy(props.ids, [])}
        options={ex.tones.map((tone) => (
          <span key={tone} data-tone={tone}>
            {label(tone)}
          </span>
        ))}
        selected={selectedOf(props)}
        answer={ex.answer}
        outcome={props.outcome}
        locked={props.locked}
        grid
        onSelect={(i) => choose(props, i)}
      />
    </div>
  );
};

// ------------------------------------------------------------------------------------ listening

/**
 * The clip of a listening exercise: plays once when the exercise opens (with sound on), again on
 * request (normal or slow), and again once answered, as the transcript appears and follows it. Once
 * answered, the translation shows under the transcript: what was heard, and what it means.
 */
const ListenPrompt = ({
  audio,
  props,
  transcript,
  translation,
}: {
  audio: AudioRef;
  props: Props<ViewProps["ex"]>;
  transcript?: TaggedText | undefined;
  translation?: TaggedText | undefined;
}): JSX.Element => {
  const t = useTranslator();
  const player = useClipPlayer(audio, props.imageUrl, { preload: true });
  const { play } = player;
  const answered = props.outcome !== undefined;
  // It starts by itself unless nothing may (sound off: P6); its big button plays it either way.
  const { sound } = props;
  useEffect(() => {
    if (sound !== false) play("normal");
  }, [play, sound]);
  useSayWhenAnswered(player, props, audio);
  return (
    <div
      className={styles.listen}
      role="group"
      aria-label={t.format("player.audio.label")}
      data-listen-prompt=""
    >
      <AudioButtons player={player} audio={audio} size="large" />
      {answered && transcript !== undefined && (
        <div
          className={styles.transcript}
          dir={directionOf(transcript.lang)}
          data-transcript=""
        >
          <T
            as="p"
            text={transcript}
            ruby={props.ruby}
            marks={props.marks}
            current={player.token}
            {...tapsOn(props, "transcript", transcript, "answered")}
          />
          {translation !== undefined && (
            <T as="p" text={translation} className={styles.translation} />
          )}
        </div>
      )}
    </div>
  );
};

/** Hear a sentence, build it from tiles: the word bank of TilesView under a clip instead of a prompt. */
export const ListenTapView = (props: Props<ListenTap>): JSX.Element => {
  const { ex } = props;
  return (
    <div className={styles.body}>
      <ListenPrompt
        audio={ex.audio}
        props={props}
        transcript={ex.canonical}
        translation={ex.translation}
      />
      <WordBank props={props} ex={ex} parts={[]} />
    </div>
  );
};

export const ListenTypeView = (props: Props<ListenType>): JSX.Element => {
  const { ex } = props;
  const t = useTranslator();
  return (
    <div className={styles.body}>
      <ListenPrompt
        audio={ex.audio}
        props={props}
        transcript={ex.canonical}
        translation={ex.translation}
      />
      <TypedAnswer
        props={props}
        label={t.format("player.listen.type-label", {
          language: props.language,
        })}
        answer={ex.canonical}
        parts={[]}
      />
    </div>
  );
};

/** Hear a word, choose how it is written (listen-select), or which of two near-homophones it is (minimal-pair). */
export const ListenChoiceView = (
  props: Props<ListenSelect | MinimalPair>,
): JSX.Element => {
  const { ex } = props;
  useShortcuts(props, (i) => chooseByKey(props, i, ex.options.length));
  const optionTaps = useOptionTaps(props, ex.options);
  return (
    <div className={styles.body}>
      <ListenPrompt
        audio={ex.audio}
        props={props}
        transcript={ex.options[ex.answer]}
        translation={ex.translation}
      />
      <Options
        texts={ex.options}
        lookUp={optionTaps.lookUp}
        describedBy={describedBy(props.ids, [])}
        options={ex.options.map((o, i) => (
          <T key={i} text={o} {...optionTaps.taps(o, i)} ruby={props.ruby} marks={props.marks} />
        ))}
        selected={selectedOf(props)}
        answer={ex.answer}
        outcome={props.outcome}
        locked={props.locked}
        onSelect={(i) => choose(props, i)}
      />
    </div>
  );
};

// ------------------------------------------------------------------------------------ stories (Phase 6)

/** A support-language prompt (a question, or a line's translation). */
const SupportPrompt = ({
  text,
  ids,
  labelId,
}: {
  text: TaggedText;
  ids: ViewProps["ids"];
  labelId: MessageId;
}): JSX.Element => {
  const t = useTranslator();
  return (
    <div
      className={styles.prompt}
      role="group"
      aria-label={t.format(labelId)}
      id={partId(ids, "prompt")}
      data-ink-container="prompt"
    >
      <T as="p" text={text} />
    </div>
  );
};

/** A comprehension question about the story, in the support language. */
export const StoryChooseView = (props: Props<StoryChoose>): JSX.Element => {
  const { ex } = props;
  useShortcuts(props, (i) => chooseByKey(props, i, ex.options.length));
  const optionTaps = useOptionTaps(props, ex.options);
  return (
    <div className={styles.body}>
      <SupportPrompt
        text={ex.prompt}
        ids={props.ids}
        labelId="player.prompt.question"
      />
      <Options
        texts={ex.options}
        lookUp={optionTaps.lookUp}
        describedBy={describedBy(props.ids, ["prompt"])}
        options={ex.options.map((o, i) => (
          <T key={i} text={o} {...optionTaps.taps(o, i)} />
        ))}
        selected={selectedOf(props)}
        answer={ex.answer}
        outcome={props.outcome}
        locked={props.locked}
        onSelect={(i) => choose(props, i)}
      />
    </div>
  );
};

/** The story's next line with a word missing: choose it. */
export const StoryCompleteView = (props: Props<StoryComplete>): JSX.Element => {
  const { ex } = props;
  const selected = selectedOf(props);
  useShortcuts(props, (i) => chooseByKey(props, i, ex.options.length));
  const optionTaps = useOptionTaps(props, ex.options);
  return (
    <div className={styles.body}>
      <GapSentence
        before={ex.before}
        after={ex.after}
        fill={selected === null ? undefined : ex.options[selected]}
        options={ex.options}
        props={props}
      />
      <Options
        texts={ex.options}
        lookUp={optionTaps.lookUp}
        grid
        describedBy={describedBy(props.ids, ["gap"])}
        options={ex.options.map((o, i) => (
          <T key={i} text={o} {...optionTaps.taps(o, i)} ruby={props.ruby} marks={props.marks} />
        ))}
        selected={selected}
        answer={ex.answer}
        outcome={props.outcome}
        locked={props.locked}
        onSelect={(i) => choose(props, i)}
      />
    </div>
  );
};

/** The story's next line, given its translation: build it from its words. */
export const StoryArrangeView = (props: Props<StoryArrange>): JSX.Element => {
  const { ex } = props;
  return (
    <div className={styles.body}>
      <SupportPrompt
        text={ex.prompt}
        ids={props.ids}
        labelId="exercise.prompt.label"
      />
      <WordBank props={props} ex={ex} parts={["prompt"]} />
    </div>
  );
};
