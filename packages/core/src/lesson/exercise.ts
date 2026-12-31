/**
 * Exercise instances, learner responses and outcomes (gameplan §8.1, §8.6).
 * Instances are plain data: everything a template needs to render and to
 * grade is in them, so a lesson can be serialized, replayed and tested.
 */
import type { BundleAudioItem, LexemeId, PartId, Persons, Question, SchemeId, Skill, TaggedText } from "@nabu/schema";
import type { AlignOp, MissLabel, Verdict } from "../match/grade.ts";
import type { LeipzigPiece } from "./gloss-line.ts";
import type { SpeechResult } from "../speech/score.ts";

export type TemplateId =
  | "select-image"
  | "match-pairs"
  | "choose-translation"
  | "translate-tap.l2-l1"
  | "translate-tap.l1-l2"
  | "translate-type.l1-l2"
  | "complete-translation"
  | "gap-fill"
  | "spelling-choice"
  | "char-read"
  | "reading-feature"
  | "reading-disambiguation"
  | "vocalize"
  | "vocalize-build"
  | "transcribe"
  | "speak.tier-0"
  | "speak"
  | "listen-speak"
  | "tone-identify"
  | "listen-tap"
  | "listen-type"
  | "listen-select"
  | "minimal-pair"
  | "story-choose"
  | "story-complete"
  | "story-arrange"
  // Script tracks (ADR 0088): reading and writing an alphabet.
  | "letter-read"
  | "letter-pairs"
  | "word-read"
  | "word-write"
  // A word and its parts (ADR 0152): built from them, and taken apart.
  | "parts-whole"
  | "word-build"
  | "tell-apart"
  | "whole-parts"
  // Sentences composed by the rules (ADR 0171): one changed, and one asked by its words' glosses.
  | "transform"
  | "compose-gloss"
  // A sentence said again in another speech level (ADR 0175, the owner's answer 3: "owahana dadi basa krama").
  | "level-change"
  // The gate (ADR 0173): a sentence never seen, produced from its meaning or understood, unaided.
  | "gate-produce"
  | "gate-understand";

/**
 * The ways a lexeme, a rule or a letter is known (§9.1): each pair of one with a facet is its own
 * memory. A feature value is known by the two skills beside these (ADR 0146): choosing it when
 * producing, and reading it off a word.
 */
export type Facet = "recognize" | "produce" | "listen" | "speak" | "read-script" | "write-script";

export type { Skill };

/** A part with the skill a card exercises it by: what a card of the learner's memory is keyed by. */
export interface SkillRef {
  readonly part: PartId;
  readonly skill: Skill;
}

interface Common {
  /** Unique within a lesson; a retried exercise gets a new id. */
  readonly id: string;
  /** The sentence, lexeme or letter the exercise is built from. */
  readonly item: string;
  /** The parts it exercises (ADR 0146): lexemes, feature values, rules and letters. */
  readonly parts: readonly PartId[];
  /** The orthography the learner answers in (target or support). */
  readonly orthography: string;
  /** Older material a lesson brings back because it is due (ADR 0097): the player marks the card. */
  readonly review?: true | undefined;
}

/** A support-language gloss; pick the picture and word that match it. */
export interface SelectImage extends Common {
  readonly template: "select-image";
  readonly prompt: TaggedText;
  /** `image` is a bundle path; the shell maps it to a URL. */
  readonly options: readonly { readonly text: TaggedText; readonly image: string }[];
  readonly answer: number;
}

/** Match each target word with its gloss (or, on a script track, each letter with its Latin value). */
export interface MatchPairs extends Common {
  readonly template: "match-pairs" | "letter-pairs";
  /** The words: left[i] is the spelling of parts[i], so its clip is the course's audio of parts[i]. */
  readonly left: readonly TaggedText[];
  readonly right: readonly TaggedText[];
  /** pairs[i] is the index in `right` that belongs with left[i]. */
  readonly pairs: readonly number[];
}

/** A target sentence; choose its translation. */
export interface ChooseTranslation extends Common {
  readonly template: "choose-translation";
  readonly prompt: TaggedText;
  readonly options: readonly TaggedText[];
  readonly answer: number;
}

/**
 * Build the translation from word-bank tiles (§11.6), in either direction; or, on a script track
 * (word-write, ADR 0088), a word from its letters, given its Latin spelling.
 */
export interface TranslateTap extends Common {
  readonly template: "translate-tap.l2-l1" | "translate-tap.l1-l2" | "word-write";
  readonly prompt: TaggedText;
  /** Answer tiles and distractors, shuffled. */
  readonly tiles: readonly TaggedText[];
  /** Tile indexes that spell the canonical answer, in order. */
  readonly solution: readonly number[];
  /**
   * Placed tiles are joined with this before grading (" " where the script spaces words), except
   * two that follow each other as in the answer, which keep its separator (tilesText).
   */
  readonly joiner: string;
  readonly accept: string;
  readonly canonical: TaggedText;
  /** Who speaks and who is spoken to, where the target marks it and the prompt cannot (writing into the target). */
  readonly persons?: Persons | undefined;
  /** What else the answer must say and the meaning leaves open, as the author wrote it in the support language (ADR 0147): "of someone you respect". */
  readonly notes?: readonly TaggedText[] | undefined;
  /** The speech levels the answer is in, where the course teaches several and the sentence is not right in every one (ADR 0175): register ids, krama-alus. */
  readonly registers?: readonly string[] | undefined;
  /** A situation that calls for one of `registers`, named in their place until answered (ADR 0175). */
  readonly situation?: string | undefined;
}

/** Type the translation of a support-language sentence. */
export interface TranslateType extends Common {
  readonly template: "translate-type.l1-l2";
  readonly prompt: TaggedText;
  readonly accept: string;
  readonly canonical: TaggedText;
  /** Who speaks and who is spoken to, where the target marks it and the prompt cannot (writing into the target). */
  readonly persons?: Persons | undefined;
  /** What else the answer must say and the meaning leaves open, as the author wrote it in the support language (ADR 0147): "of someone you respect". */
  readonly notes?: readonly TaggedText[] | undefined;
  /** The speech levels the answer is in, where the course teaches several and the sentence is not right in every one (ADR 0175): register ids, krama-alus. */
  readonly registers?: readonly string[] | undefined;
  /** A situation that calls for one of `registers`, named in their place until answered (ADR 0175). */
  readonly situation?: string | undefined;
}

/** The translation with one word missing; type the missing word. */
export interface CompleteTranslation extends Common {
  readonly template: "complete-translation";
  readonly prompt: TaggedText;
  readonly before: TaggedText;
  readonly after: TaggedText;
  readonly blank: TaggedText;
  readonly accept: string;
  readonly canonical: TaggedText;
  /** Who speaks and who is spoken to, where the target marks it and the prompt cannot (writing into the target). */
  readonly persons?: Persons | undefined;
  /** What else the answer must say and the meaning leaves open, as the author wrote it in the support language (ADR 0147): "of someone you respect". */
  readonly notes?: readonly TaggedText[] | undefined;
  /** The speech levels the answer is in, where the course teaches several and the sentence is not right in every one (ADR 0175): register ids, krama-alus. */
  readonly registers?: readonly string[] | undefined;
  /** A situation that calls for one of `registers`, named in their place until answered (ADR 0175). */
  readonly situation?: string | undefined;
}

/**
 * A target sentence with a gap; choose what fits. It asks one thing (ADR 0132): which word (every
 * option in the answer's form and part of speech) or which form (the answer's own word in other
 * forms the course writes).
 */
/**
 * A sentence with a gap: choose the word that fills it. A spelling choice (`spelling-choice`, ADR
 * 0142) asks the same of one word's spelling: its options are the word and the word with a letter
 * (or character) traded for one that sounds alike, the sound given (`reading`) where a scheme writes it.
 */
export interface GapFill extends Common {
  readonly template: "gap-fill" | "spelling-choice";
  readonly hint: TaggedText;
  readonly before: TaggedText;
  readonly after: TaggedText;
  readonly options: readonly TaggedText[];
  readonly answer: number;
  /**
   * Which lexeme or which form (ADR 0132); it decides the instruction, what the answer credits and
   * what feedback says. Absent on a spelling-choice, which asks neither.
   */
  readonly asks?: Question | undefined;
  /**
   * Where a form question asks one place of the word (ADR 0159 step 4, cards from competitors): the lexeme merged into
   * the answer that every other option has a competitor in place of, the rest of the word the same. The card credits it
   * alone. Absent: the options are the word's other attested forms, and the card credits the form's every part.
   */
  readonly place?: LexemeId | undefined;
  /**
   * Who speaks and who is spoken to: the options are often the word in other persons (بدّك, بدكن),
   * which the hint alone cannot choose between.
   */
  readonly persons?: Persons | undefined;
  /** What else the answer must say and the meaning leaves open, as the author wrote it in the support language (ADR 0147): "of someone you respect". */
  readonly notes?: readonly TaggedText[] | undefined;
  /** The speech levels the answer is in, where the course teaches several and the sentence is not right in every one (ADR 0175): register ids, krama-alus. */
  readonly registers?: readonly string[] | undefined;
  /** A situation that calls for one of `registers`, named in their place until answered (ADR 0175). */
  readonly situation?: string | undefined;
  /** A spelling choice's word as read (its Jyutping), where the course's first reading scheme writes it. */
  readonly reading?: TaggedText | undefined;
}

/**
 * A word without its reading; choose the reading (Jyutping). On a script track (ADR 0088): a letter
 * or a word, and its Latin spelling to choose. A feature card (`reading-feature`, ADR 0139) asks the
 * same in one place only: its options differ there alone, in every way the script leaves open.
 */
export interface CharRead extends Common {
  readonly template: "char-read" | "reading-feature" | "letter-read" | "word-read";
  /** A char-read card's sentence without ruby (ADR 0098); a script track's letter or word. */
  readonly prompt: TaggedText;
  /** char-read: the word asked about, its token in the prompt, and what the sentence means. */
  readonly word?: number | undefined;
  readonly translation?: TaggedText | undefined;
  readonly options: readonly TaggedText[];
  readonly answer: number;
  /**
   * The reading tradition asked (ADR 0138), where the orthography is read in more than one (lzh:
   * pinyin, jyutping, baxter): its read-script card is that tradition's. Absent otherwise.
   */
  readonly tradition?: SchemeId | undefined;
  /**
   * Who speaks and who is spoken to, where the sentence says (a word's marks or reading can be its
   * person: كيفَك to a man, كيفِك to a woman), shown under its meaning.
   */
  readonly persons?: Persons | undefined;
  /** What else the answer must say and the meaning leaves open, as the author wrote it in the support language (ADR 0147): "of someone you respect". */
  readonly notes?: readonly TaggedText[] | undefined;
}

/** A polyphonic character in a word; choose the reading it has there (行 in 銀行 vs 行路). */
export interface ReadingDisambiguation extends Common {
  readonly template: "reading-disambiguation";
  /** The word, with `focus` the ruby segment (character) asked about. */
  readonly context: TaggedText;
  readonly focus: { readonly token: number; readonly segment: number };
  readonly options: readonly TaggedText[];
  readonly answer: number;
  /**
   * The reading tradition asked (ADR 0138), where the orthography is read in more than one (lzh:
   * pinyin, jyutping, baxter): its read-script card is that tradition's. Absent otherwise.
   */
  readonly tradition?: SchemeId | undefined;
}

/**
 * A word of a sentence, in context, without its vowel marks: choose it with its marks among wrong
 * ones (ADR 0054; in context, ADR 0095; multiple choice, ADR 0098). The sentence says which form the
 * word takes; typing an abjad's marks is a chore, and a word has few plausible vocalizations.
 */
export interface Vocalize extends Common {
  readonly template: "vocalize";
  /** The sentence without vowel marks, as a reader of the script sees it. */
  readonly prompt: TaggedText;
  /** The word asked about: its token in the prompt. */
  readonly word: number;
  /** What the sentence means. */
  readonly translation: TaggedText;
  /** The word with its vowel marks (the course's vocalization). */
  readonly vocalized: TaggedText;
  /** The vocalized word among other vocalizations of its letters; `answer` is its index. */
  readonly options: readonly TaggedText[];
  readonly answer: number;
  /**
   * The word as another orthography of the course writes it, vowels and all (the profile's
   * `marks.spelledIn`: Arabizi for Lebanese Arabic): typing it so is a vocalization too.
   */
  readonly spelled?: TaggedText | undefined;
  /**
   * Who speaks and who is spoken to, where the sentence says (a word's marks or reading can be its
   * person: كيفَك to a man, كيفِك to a woman), shown under its meaning.
   */
  readonly persons?: Persons | undefined;
  /** What else the answer must say and the meaning leaves open, as the author wrote it in the support language (ADR 0147): "of someone you respect". */
  readonly notes?: readonly TaggedText[] | undefined;
}

/** A profile's `optionalBefore` rule as an exercise carries it (JSON): marks and letters NFC, `unless` marks. */
export interface OptionalBeforeRule {
  readonly marks: readonly string[];
  readonly letters: readonly string[];
  readonly bare?: true | undefined;
  readonly unless?: readonly string[] | undefined;
}

/**
 * Vowel marks put on a word's letters (ADR 0137): the sentence without marks, one word marked; its
 * letters are given and the learner puts the profile's marks on them from buttons, once a vocalize
 * card has shown the word's marks. The answer is the word with its marks, as text.
 */
export interface VocalizeBuild extends Common {
  readonly template: "vocalize-build";
  /** The sentence without vowel marks, as a reader of the script sees it. */
  readonly prompt: TaggedText;
  /** The word asked about: its token in the prompt. */
  readonly word: number;
  /** What the sentence means. */
  readonly translation: TaggedText;
  /** The word with its vowel marks (the course's vocalization): the answer. */
  readonly vocalized: TaggedText;
  /** The word's letters without marks, grapheme by grapheme: what the marks go on. */
  readonly letters: readonly string[];
  /** The marks the learner may put on them: the profile's mark set, in its order. */
  readonly marks: readonly string[];
  /** Marks of the set a word may have or not (sukun, ADR 0054): never counted either way. */
  readonly optional: readonly string[];
  /**
   * Marks a letter may have or not before certain letters (the fatha before an alif, the kasra
   * before a bare ya; ADR 0054 as amended): the profile's rules, never counted either way there.
   * Absent where the profile has none.
   */
  readonly optionalBefore?: readonly OptionalBeforeRule[] | undefined;
  /** Marks a letter keyed may have or not, saying them already (the kasra under إ). Absent where the profile has none. */
  readonly optionalOn?: Readonly<Record<string, readonly string[]>> | undefined;
  /**
   * For each letter, the marks the course's words give that letter where it stands (attested, as
   * the vocalize card's variants are; ADR 0098): while a letter's marks are part of a longer one,
   * it stays the letter being marked (a dagesh, then its vowel).
   */
  readonly combos: readonly (readonly string[])[];
  /**
   * Who speaks and who is spoken to, where the sentence says (a word's marks or reading can be its
   * person: كيفَك to a man, كيفِك to a woman), shown under its meaning.
   */
  readonly persons?: Persons | undefined;
  /** What else the answer must say and the meaning leaves open, as the author wrote it in the support language (ADR 0147): "of someone you respect". */
  readonly notes?: readonly TaggedText[] | undefined;
}

/** A Han word of a sentence, in context: type its reading (Jyutping) (ADR 0054; in context, ADR 0095). */
export interface Transcribe extends Common {
  readonly template: "transcribe";
  /** The sentence without ruby: the word's reading is the answer. */
  readonly prompt: TaggedText;
  /** The word asked about: its token in the prompt. */
  readonly word: number;
  /** What the sentence means. */
  readonly translation: TaggedText;
  readonly scheme: string;
  /** The word's pinned reading, tagged as the scheme (yue-Latn-HK-jyutping). */
  readonly reading: TaggedText;
  /**
   * The reading tradition asked (ADR 0138), where the orthography is read in more than one (lzh:
   * pinyin, jyutping, baxter): its read-script card is that tradition's. Absent otherwise.
   */
  readonly tradition?: SchemeId | undefined;
  /**
   * Who speaks and who is spoken to, where the sentence says (a word's marks or reading can be its
   * person: كيفَك to a man, كيفِك to a woman), shown under its meaning.
   */
  readonly persons?: Persons | undefined;
  /** What else the answer must say and the meaning leaves open, as the author wrote it in the support language (ADR 0147): "of someone you respect". */
  readonly notes?: readonly TaggedText[] | undefined;
}

/**
 * A part of a word a learner is shown (ADR 0152): a lexeme (the word's own, a clitic or a particle
 * written with it), shown as the course cites it, or a form the word takes there, named by its
 * label. The cards ask the forms and are credited to them; the lexemes are given.
 */
export interface WordPart {
  /** What tells it from every other part offered: a lexeme's id, or a named form's (its values, and its part of speech where the name is one's). */
  readonly id: string;
  /**
   * What it is credited to: a lexeme, or the feature values a form's label names (each a part; a
   * label of several values is one thing to pick and several to credit).
   */
  readonly parts: readonly PartId[];
  /** A lexeme: its first spelling in the orthography being learned. Absent for a form, which is named, not written. */
  readonly text?: TaggedText | undefined;
  /** What the lexeme means, or which form it is, in the support language. */
  readonly gloss: TaggedText;
  /** The word's base lexeme, which the other parts are added to. */
  readonly base?: true | undefined;
  /** A lexeme that writes nothing (ADR 0159: a zero, heard only beside what could stand in its place): shown as ∅ before its gloss. */
  readonly zero?: true | undefined;
}

/**
 * Parts to whole (ADR 0152): a sentence with one word left out, what the sentence means, and that
 * word's parts (its base lexeme, and the form and other lexemes it carries here). The learner types the word.
 * The parts say which form it is; putting them together is what is asked.
 */
export interface PartsWhole extends Common {
  readonly template: "parts-whole";
  /** What the sentence means. */
  readonly hint: TaggedText;
  readonly before: TaggedText;
  readonly after: TaggedText;
  /** The word's parts, in the word's order. */
  readonly wordParts: readonly WordPart[];
  /** The word itself: the answer. */
  readonly whole: TaggedText;
  /** The word, and the spellings of it the course accepts (a token's variants), as an accept set. */
  readonly accept: string;
  /** Who speaks and who is spoken to, where the target marks it and the hint cannot. */
  readonly persons?: Persons | undefined;
  /** What else the answer must say and the meaning leaves open, as the author wrote it in the support language (ADR 0147): "of someone you respect". */
  readonly notes?: readonly TaggedText[] | undefined;
}

/**
 * A word built from its parts that the course never writes (ADR 0172 §4, 3): a word the learner knows, with
 * endings met on other words. It stands alone: no sentence of the course has it (`item` is its id in its unit's `builds`).
 */
export interface WordBuild extends Common {
  readonly template: "word-build";
  /** The word's parts, in the word's order. */
  readonly wordParts: readonly WordPart[];
  /** The word itself: the answer. */
  readonly whole: TaggedText;
  /** The word, and the spellings of it the orthography takes, as an accept set. */
  readonly accept: string;
}

/** A word with its endings, beside its own word: *park*, *parkka*. */
export interface MetWord {
  readonly base: TaggedText;
  readonly whole: TaggedText;
}

/**
 * A word told apart from what it would be with one of its rules come out otherwise (ADR 0172 §4, 2): its parts, and
 * options that differ only there (*parkka*, *parkga*). It stands alone, as a word to build does (`item`: its id in its
 * unit's `contrasts`).
 */
export interface TellApart extends Common {
  readonly template: "tell-apart";
  /**
   * Words met before to meet the rule on (§4, 1): some that take it, and one that does not. Shown above, crediting
   * nothing; absent where the course has written no other word that takes it by then.
   */
  readonly meet?: { readonly like: readonly MetWord[]; readonly unlike?: MetWord | undefined } | undefined;
  /** The word's parts, in the word's order. */
  readonly wordParts: readonly WordPart[];
  /** The word, and spellings that are none of it: no reading shown on any, which only the word would have. */
  readonly options: readonly TaggedText[];
  readonly answer: number;
}

/**
 * Whole to parts (ADR 0152): a sentence with one word marked. The learner picks that word's parts
 * (its base lexeme, and the form and other lexemes it carries here) among others; every part, and no other.
 * What the sentence means is shown once the card is answered: before, it would name the parts.
 */
export interface WholeParts extends Common {
  readonly template: "whole-parts";
  /** The sentence. */
  readonly prompt: TaggedText;
  /** The word asked about: its token in the prompt. */
  readonly word: number;
  /** What the sentence means. */
  readonly translation: TaggedText;
  /** The word's parts among others: other words of its kind, and other forms the course's words take. */
  readonly options: readonly WordPart[];
  /** The options that are the word's parts, in the word's order. */
  readonly solution: readonly number[];
}

/**
 * A sentence said again in another speech level (ADR 0175, the owner's answer to its third question): a sentence of
 * the course in one level, what it means, and the level (or a situation) it is now to be said in; the learner types
 * it there. Javanese schools drill it as "owahana dadi basa krama".
 */
export interface LevelChange extends Common {
  readonly template: "level-change";
  /** The sentence shown, the same meaning in another level (`item` is the sentence asked). */
  readonly from: string;
  /** The sentence as the course writes it in the level shown. */
  readonly prompt: TaggedText;
  /** The levels the sentence shown is in. */
  readonly fromRegisters: readonly string[];
  /** What it means. */
  readonly translation: TaggedText;
  /** Who speaks and who is spoken to. */
  readonly persons?: Persons | undefined;
  /** What else the answer must say and the meaning leaves open, as the author wrote it in the support language (ADR 0147): "of someone you respect". */
  readonly notes?: readonly TaggedText[] | undefined;
  /** The levels the answer is in. */
  readonly registers: readonly string[];
  /** A situation that calls for one of `registers`, named in their place until answered. */
  readonly situation?: string | undefined;
  readonly accept: string;
  readonly canonical: TaggedText;
  /** The tokens of `canonical` whose lexemes the sentence shown does not write: what the card asks. */
  readonly changed: readonly number[];
}

/**
 * A transformation (ADR 0171): a sentence of the course, what it means, and who or what it is now about (a
 * lexeme the rules put in place of one of its words, by its gloss). The learner types the sentence the rules
 * then make: the word put in, and its head made again (män kättim → siz kättiŋiz).
 */
export interface Transform extends Common {
  readonly template: "transform";
  /** The composed sentence asked (its id in its unit's `composed`); `item` is the sentence it is made from. */
  readonly composed: string;
  /** The sentence as the course writes it. */
  readonly prompt: TaggedText;
  /** What it means. */
  readonly translation: TaggedText;
  /** Who speaks and who is spoken to in the sentence shown (its tags; the composed sentence's may differ). */
  readonly persons?: Persons | undefined;
  /** The speech levels the answer is in, where the course teaches several and the sentence is not right in every one (ADR 0175): register ids, krama-alus. */
  readonly registers?: readonly string[] | undefined;
  /** A situation that calls for one of `registers`, named in their place until answered (ADR 0175). */
  readonly situation?: string | undefined;
  /** The word the change is about: its token in the prompt. */
  readonly word: number;
  /** What it is now about: the lexeme put in, by what it means. */
  readonly about: TaggedText;
  readonly swap: { readonly replaced: LexemeId; readonly lexeme: LexemeId };
  readonly accept: string;
  readonly canonical: TaggedText;
  /** The tokens of `canonical` that are not the sentence's: what the card asks (its other words are shown). */
  readonly changed: readonly number[];
  /** Known to be absurd (ADR 0186: its swap's `absurd`): once answered, the card says it is deliberately silly. */
  readonly absurd?: true | undefined;
}

/** A word of a sentence by its glosses (ADR 0171): each piece's, in the word's order, a bound lexeme by its label. */
export interface GlossedWord {
  readonly pieces: readonly { readonly gloss: readonly LeipzigPiece[]; readonly clitic?: true | undefined }[];
}

/**
 * A composed sentence asked by its words' glosses (ADR 0171: glosses stand in for a translation): each word in
 * the sentence's order, glossed as the Leipzig line glosses it. The learner types the sentence.
 */
export interface ComposeGloss extends Common {
  readonly template: "compose-gloss";
  /** The composed sentence asked; `item` is the sentence it is made from. */
  readonly composed: string;
  /** Its words, glossed, in its order: the prompt. */
  readonly glosses: readonly GlossedWord[];
  /** The speech levels the answer is in, where the course teaches several and the sentence is not right in all (ADR 0175). */
  readonly registers?: readonly string[] | undefined;
  /** A situation that calls for one of `registers`, named in their place until answered. */
  readonly situation?: string | undefined;
  readonly accept: string;
  readonly canonical: TaggedText;
  /** Known to be absurd (ADR 0186: its swap's `absurd`): once answered, the card says it is deliberately silly. */
  readonly absurd?: true | undefined;
}

/** What a gate card tests (ADR 0173): a target its sentence's tests name, in one direction. */
export interface GateAsk {
  /** As the gate sentence's test names it: lexeme:dat|after.endsIn=k, rule:chg-linking-vowel|y, lexeme:man. */
  readonly target: string;
  readonly direction: "production" | "understanding";
  /** The word it stands on, where its gate needs a word never seen with it. */
  readonly host?: LexemeId | undefined;
  /** Of a rule of a phrase, the word that decides it: `host` was never seen beside it so. */
  readonly with?: LexemeId | undefined;
  /**
   * The sentence's other tests a pass also counts for (#101): each target ready, its other parts as its test
   * needs, the sentence new for it. A production gate's lists the words each stands on, as `tested` does.
   */
  readonly also?: readonly GateAlso[] | undefined;
}

/** Another target a gate's sentence tests, which a pass counts for too (#101). */
export interface GateAlso {
  readonly target: string;
  readonly host?: LexemeId | undefined;
  readonly with?: LexemeId | undefined;
  /** The words of the production gate's `canonical` it stands on; none for understanding. */
  readonly tested?: readonly number[] | undefined;
}

/**
 * A gate in production (ADR 0173 §2): a sentence the learner has never seen, given only what it means, typed
 * whole. It never says what it tests, and nothing shows the answer: no options, no glosses, no clip, no right
 * answer after a miss. On the retry after a miss of what it tests, at most one hint: a word the learner has
 * learned that the target treats alike ("qishloq works like park"), both quoted in the course's orthography.
 */
export interface GateProduce extends Common {
  readonly template: "gate-produce";
  readonly gate: GateAsk;
  readonly prompt: TaggedText;
  /** Who speaks and who is spoken to, where the target marks it and the prompt cannot. */
  readonly persons?: Persons | undefined;
  /** What else the answer must say and the meaning leaves open, as the author wrote it in the support language (ADR 0147): "of someone you respect". */
  readonly notes?: readonly TaggedText[] | undefined;
  /** The speech levels the answer is in, where the course teaches several and the sentence is not right in every one (ADR 0175): register ids, krama-alus. */
  readonly registers?: readonly string[] | undefined;
  /** A situation that calls for one of `registers`, named in their place until answered (ADR 0175). */
  readonly situation?: string | undefined;
  readonly accept: string;
  /** The first accepted answer: what the grader aligns against, never shown. */
  readonly canonical: TaggedText;
  /** The words of `canonical` the target stands on: a miss there is a miss of what the gate tests (§3). */
  readonly tested: readonly number[];
  readonly hint?: { readonly word: TaggedText; readonly like: TaggedText } | undefined;
}

/**
 * A gate in understanding (ADR 0173 §2): a sentence the learner has never seen, in the course's orthography;
 * they type what it means, graded against its translations. Nothing shows the answer.
 */
export interface GateUnderstand extends Common {
  readonly template: "gate-understand";
  readonly gate: GateAsk;
  readonly prompt: TaggedText;
  readonly accept: string;
  readonly canonical: TaggedText;
}

/** Speak tier 0 (§10.4): say it, record it, compare, rate yourself. */
export interface Speak extends Common {
  readonly template: "speak.tier-0";
  readonly prompt: TaggedText;
  readonly translation: TaggedText;
}

/**
 * Speak, scored (§10.4 tiers 1–3): say the sentence; the device judges tones where the course
 * has them, and the speech service (when there is one) the words and phones. Feedback, not verdicts.
 */
export interface SpeakScored extends Common {
  readonly template: "speak";
  readonly prompt: TaggedText;
  readonly translation: TaggedText;
  /** The sentence's clip, to compare with after answering. */
  readonly audio?: AudioRef | undefined;
}

/** Listen, then say it (§8.1 listen-speak): the transcript appears after the answer. */
export interface ListenSpeak extends Common {
  readonly template: "listen-speak";
  readonly audio: AudioRef;
  readonly prompt: TaggedText;
  readonly translation: TaggedText;
}

/** Which tone is it? (§16 Phase 9, tonal courses): hear one syllable, choose its tone. */
export interface ToneIdentify extends Common {
  readonly template: "tone-identify";
  readonly audio: AudioRef;
  /** The syllable heard, revealed after the answer. */
  readonly syllable: TaggedText;
  /** The tone system's id (yue-jyutping) and its tones, in order. */
  readonly system: string;
  readonly tones: readonly string[];
  readonly answer: number;
  /** The syllable's support-language translation, shown with it after the answer. */
  readonly translation?: TaggedText | undefined;
}

/** A clip to play: normal and slow speed, token timings for karaoke (bundle paths; the shell maps them to URLs). */
export type AudioRef = BundleAudioItem;

/** Hear a target sentence; build what you heard from tiles (§8.1 listen-tap). */
export interface ListenTap extends Common {
  readonly template: "listen-tap";
  readonly audio: AudioRef;
  readonly tiles: readonly TaggedText[];
  readonly solution: readonly number[];
  readonly joiner: string;
  readonly accept: string;
  /** What was said: shown with the feedback, highlighted as the clip plays. */
  readonly canonical: TaggedText;
  /** The sentence's support-language translation, shown with the feedback. */
  readonly translation: TaggedText;
}

/** Hear a target sentence; type what you heard (§8.1 listen-type). */
export interface ListenType extends Common {
  readonly template: "listen-type";
  readonly audio: AudioRef;
  readonly accept: string;
  readonly canonical: TaggedText;
  readonly translation: TaggedText;
}

/** Hear a word; choose how it is written (§8.1 listen-select). */
export interface ListenSelect extends Common {
  readonly template: "listen-select";
  readonly audio: AudioRef;
  readonly options: readonly TaggedText[];
  readonly answer: number;
  /** The word's meaning in the support language (its gloss), shown with it after the answer. */
  readonly translation?: TaggedText | undefined;
}

/** Hear one of two words that differ in a single sound or tone; choose which (§8.1 minimal-pair). */
export interface MinimalPair extends Common {
  readonly template: "minimal-pair";
  readonly audio: AudioRef;
  readonly options: readonly TaggedText[];
  readonly answer: number;
  /** The word's meaning in the support language (its gloss), shown with it after the answer. */
  readonly translation?: TaggedText | undefined;
}

/** A comprehension question about a story, in the support language (Phase 6). */
export interface StoryChoose extends Common {
  readonly template: "story-choose";
  readonly prompt: TaggedText;
  readonly options: readonly TaggedText[];
  readonly answer: number;
}

/** The next line of a story with one word missing: choose the word, or its form (ADR 0132). */
export interface StoryComplete extends Common {
  readonly template: "story-complete";
  readonly before: TaggedText;
  readonly after: TaggedText;
  readonly options: readonly TaggedText[];
  readonly answer: number;
  /** As GapFill's: which lexeme, or which form. */
  readonly asks?: Question | undefined;
}

/** The next line of a story, given its translation: build it from its tiles. */
export interface StoryArrange extends Common {
  readonly template: "story-arrange";
  readonly prompt: TaggedText;
  readonly tiles: readonly TaggedText[];
  /** Tile indexes in the line's order; tiles that read the same are interchangeable. */
  readonly solution: readonly number[];
  readonly joiner: string;
  readonly canonical: TaggedText;
}

export type Exercise =
  | SelectImage
  | MatchPairs
  | ChooseTranslation
  | TranslateTap
  | TranslateType
  | CompleteTranslation
  | GapFill
  | CharRead
  | ReadingDisambiguation
  | Vocalize
  | VocalizeBuild
  | Transcribe
  | PartsWhole
  | WordBuild
  | TellApart
  | WholeParts
  | Transform
  | ComposeGloss
  | LevelChange
  | GateProduce
  | GateUnderstand
  | Speak
  | SpeakScored
  | ListenSpeak
  | ToneIdentify
  | ListenTap
  | ListenType
  | ListenSelect
  | MinimalPair
  | StoryChoose
  | StoryComplete
  | StoryArrange;

export type SelfRating = "good" | "hard" | "again";

/** What the learner submits. Text is the settled text, after compositionend. */
export type Response =
  | { readonly tag: "choice"; readonly index: number }
  | { readonly tag: "tiles"; readonly order: readonly number[] }
  | { readonly tag: "text"; readonly text: string }
  | { readonly tag: "pairs"; readonly mistakes: number }
  | { readonly tag: "self-rating"; readonly rating: SelfRating }
  /** What the device and the speech service heard; never the audio. */
  | { readonly tag: "speech"; readonly result: SpeechResult };

export type SkipReason = "skip" | "cant-listen" | "cant-speak";

export interface Outcome {
  readonly verdict: Verdict;
  /** Feedback note ids (MF2 feedback.note.<id>). */
  readonly notes: readonly string[];
  /** The answer to show: the canonical one, or the right option. */
  readonly solution?: TaggedText | undefined;
  /** For typed and tiled answers: how the answer lines up with the closest accepted one (§11.6). */
  readonly alignment?: readonly AlignOp[] | undefined;
  /**
   * For typed and tiled answers: false when the accepted answer closest to the response is another
   * wording than the solution (我嘅書喺邊度呀 for 我嘅書呢), which the alignment then lines up with.
   */
  readonly closestIsSolution?: boolean | undefined;
  /**
   * For typed and tiled answers: the units of the optional parts (`[x]`) the closest accepted answer
   * leaves out, words the learner was free not to type (`Grade.omitted`).
   */
  readonly omitted?: readonly string[] | undefined;
  /** For answers graded through an accept set: what the miss is (ADR 0148), worst first; none for an answer accepted as it is. */
  readonly labels?: readonly MissLabel[] | undefined;
  /** The fixed correspondences an orthographic miss differed by (`<orthography id>:<id>`). */
  readonly correspondences?: readonly string[] | undefined;
  readonly skipped?: SkipReason | undefined;
  /**
   * The learner rated their own speaking (tier 0, or no microphone for scored speaking): nothing was
   * checked, so it is no verdict. It goes to scheduling (Again for "Couldn't say it") but not to the
   * score, the perfect bonus or the gate, and the feedback is neutral.
   */
  readonly selfRated?: true | undefined;
  /**
   * For a whole-parts answer (ADR 0152): the options picked, in the order they were picked. Credit
   * reads each asked part off them: right where its tile was picked, whatever else was.
   */
  readonly picked?: readonly number[] | undefined;
  /** Speech: tokens of the prompt said wrong (their lexemes are debited, the others credited). */
  readonly offTokens?: readonly number[] | undefined;
}

/** Correct verdicts move on; the rest bring the exercise back later in the lesson. */
export const isCorrect = (verdict: Verdict): boolean =>
  verdict === "CORRECT" ||
  verdict === "CORRECT_ALT" ||
  verdict === "CORRECT_MARKS" ||
  verdict === "CORRECT_VARIANT" ||
  verdict === "CORRECT_WITH_TYPO" ||
  verdict === "CORRECT_PROVISIONAL";
