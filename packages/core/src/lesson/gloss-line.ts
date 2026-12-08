/**
 * The Leipzig line of a tapped word (ADR 0164): the word as the pieces its lexemes write, each glossed below it. A
 * bound lexeme by its label (the bundle's `label`: PST.IPFV, 3SG.M.POSS), any other by its meaning (its gloss's first
 * sense); a lexeme that writes nothing in the word with the piece that says it (below). The pieces are the token's `morphs`, which the compiler parted as the
 * orthography spells the word; where it could not (a defective spelling, an ezafe written only as a mark), the word
 * stands whole over its glosses joined by "." (a portmanteau, Leipzig's rule 4), its base's first.
 */
import type { LexemeId, TaggedText, Token } from "@nabu/schema";
import { asciiLowercase } from "../text/index.ts";
import { surfaceOf, textOfSurface } from "../text/tagged-text.ts";
import { lexemesById, type CourseView } from "./course.ts";
import { lexemesOfToken } from "./paradigms.ts";
import { baseIdOf, lexemesOf } from "./lexemes.ts";
import type { GlossedWord } from "./exercise.ts";
import { cardGloss } from "./templates.ts";

/** A lexeme's gloss in the line: its label, or what it means. */
export type LeipzigPiece = { readonly label: string } | { readonly meaning: TaggedText };

/** One piece of the word, and its gloss: one lexeme's, or the whole word's where it is not parted. */
export interface LeipzigCell {
  readonly lexemes: readonly LexemeId[];
  /** What it writes, in the word's orthography; absent for a zero (shown ∅). */
  readonly text?: TaggedText;
  /** It joins the word as a clitic (=); else an affix (-), or it is the first. */
  readonly clitic?: true;
  /** Its gloss, the pieces joined by "." (one, but where the word stands whole). */
  readonly gloss: readonly LeipzigPiece[];
}

export interface LeipzigLine {
  readonly cells: readonly LeipzigCell[];
  /** The word stands whole: the compiler could not part what it writes. */
  readonly whole?: true;
}

/**
 * The Leipzig line of the word at token `at` of `text`, where it is made of several lexemes and each has a label or a
 * meaning in the course's support language. Undefined for a word of one lexeme.
 */
export const leipzigLine = (course: CourseView, text: TaggedText, at: number): LeipzigLine | undefined => {
  const token: Token | undefined = text.tokens[at];
  if (token === undefined) return undefined;
  const byId = lexemesById(course);
  const piece = (id: LexemeId): LeipzigPiece | undefined => {
    const entry = byId.get(id);
    if (entry === undefined) return undefined;
    if (entry.label !== undefined) return { label: entry.label };
    const gloss = entry.gloss?.[course.supportKey];
    return gloss === undefined ? undefined : { meaning: cardGloss(gloss) };
  };
  const tag = { lang: text.lang, orthography: text.orthography };
  if (token.morphs !== undefined) {
    // A lexeme that writes nothing here is glossed with a piece that is written (Leipzig's rule 4), never as a ∅ of
    // its own. One the lexicon gives a form elsewhere is written by the piece before it, a stored form or a stem
    // (mr आहेस be.PRS.2SG, राहुल-चे Rahul.OBL.SG-GEN). A zero (`zero`) is said by an affix's allomorph beside it: the
    // affix before it (जा-ते-स go-PRS.F-2SG), else the ending after the stem (es habl-aba speak-PST.IPFV.SG, mr
    // जा-ईन go-FUT.1SG). Where no piece is on that side, the other.
    const base = baseIdOf(token);
    const cells: { lexemes: LexemeId[]; text?: TaggedText; clitic?: true; gloss: LeipzigPiece[] }[] = [];
    const pending: { lexemes: LexemeId[]; gloss: LeipzigPiece[] } = { lexemes: [], gloss: [] };
    for (const m of token.morphs) {
      const gloss = piece(m.lexeme);
      if (gloss === undefined) return undefined;
      if (m.text === "") {
        const host = cells.at(-1);
        const zero = byId.get(m.lexeme)?.zero === true;
        if (host !== undefined && pending.lexemes.length === 0 && (!zero || host.lexemes[0] !== base)) {
          host.lexemes.push(m.lexeme);
          host.gloss.push(gloss);
        } else {
          pending.lexemes.push(m.lexeme);
          pending.gloss.push(gloss);
        }
        continue;
      }
      cells.push({
        lexemes: [...pending.lexemes.splice(0), m.lexeme],
        text: textOfSurface(tag, m.text),
        ...(m.clitic === true && { clitic: true as const }),
        gloss: [...pending.gloss.splice(0), gloss],
      });
    }
    const last = cells.at(-1);
    if (last === undefined) return undefined;
    last.lexemes.push(...pending.lexemes);
    last.gloss.push(...pending.gloss);
    if (cells.length === 1) return { cells, whole: true };
    return { cells };
  }
  const ids = lexemesOfToken(token, (id) => byId.get(id)?.at === "before");
  if (ids.length < 2 || lexemesOf(token).length === 0) return undefined;
  const base = baseIdOf(token);
  const ordered = base === undefined ? ids : [base, ...ids.filter((id) => id !== base)];
  const gloss: LeipzigPiece[] = [];
  for (const id of ordered) {
    const p = piece(id);
    if (p === undefined) return undefined;
    gloss.push(p);
  }
  return { cells: [{ lexemes: ordered, text: textOfSurface(tag, token.surface), gloss }], whole: true };
};

/** A label's abbreviations and the signs between them (3SG.F.POSS: 3, SG, ., F, ., POSS), each with its name's message key. */
export type LabelPart = { readonly abbr: string; readonly key: string } | { readonly sign: string };

/** A gloss label as its abbreviations (a person and number run together are two: 3SG), each named by `gloss.abbr.<it>`. */
export const labelParts = (label: string): readonly LabelPart[] =>
  Array.from(label.matchAll(/[0-9]+(?=[A-Z])|[A-Z0-9]+|[./]/gu), (m): LabelPart => (m[0] === "." || m[0] === "/" ? { sign: m[0] } : { abbr: m[0], key: `gloss.abbr.${asciiLowercase(m[0])}` }));

const cardGlossCounts = new WeakMap<CourseView, ReadonlyMap<string, number>>();

/**
 * What a lexeme means, short enough for a card (`cardGloss`), unless another lexeme of the course has the same card
 * gloss: then its whole gloss, whose notes tell them apart (chg sän "you (to one person you know well)" beside siz
 * "you (polite, to one person or several)"). A prompt made of glosses then says which to write.
 */
export const distinctGloss = (course: CourseView, id: LexemeId): TaggedText | undefined => {
  const gloss = lexemesById(course).get(id)?.gloss?.[course.supportKey];
  if (gloss === undefined) return undefined;
  let counts = cardGlossCounts.get(course);
  if (counts === undefined) {
    const built = new Map<string, number>();
    for (const entry of course.lexicon.lexemes) {
      const g = entry.gloss?.[course.supportKey];
      if (g === undefined || entry.label !== undefined) continue;
      const key = surfaceOf(cardGloss(g));
      built.set(key, (built.get(key) ?? 0) + 1);
    }
    counts = built;
    cardGlossCounts.set(course, counts);
  }
  const short = cardGloss(gloss);
  return (counts.get(surfaceOf(short)) ?? 0) > 1 ? gloss : short;
};

/**
 * A sentence's words by their glosses (ADR 0170: glosses stand in for a translation), in its order: each word as
 * its Leipzig line glosses it (`leipzigLine`), a word of one lexeme by what it means, each meaning told apart from
 * another lexeme's (`distinctGloss`). Undefined where a word has no gloss in the course's support language.
 */
export const sentenceGloss = (course: CourseView, text: TaggedText): readonly GlossedWord[] | undefined => {
  const byId = lexemesById(course);
  const meaning = (id: LexemeId): LeipzigPiece | undefined => {
    const entry = byId.get(id);
    if (entry?.label !== undefined) return { label: entry.label };
    const gloss = distinctGloss(course, id);
    return gloss === undefined ? undefined : { meaning: gloss };
  };
  const out: GlossedWord[] = [];
  for (const [at, token] of text.tokens.entries()) {
    if (token.kind !== "lexical" && token.kind !== "number") continue;
    const line = leipzigLine(course, text, at);
    if (line !== undefined) {
      const pieces: { gloss: LeipzigPiece[]; clitic?: true }[] = [];
      for (const cell of line.cells) {
        const gloss = cell.lexemes.map(meaning);
        if (gloss.some((g) => g === undefined)) return undefined;
        pieces.push({ gloss: gloss as LeipzigPiece[], ...(cell.clitic === true && { clitic: true as const }) });
      }
      out.push({ pieces });
      continue;
    }
    const ids = lexemesOfToken(token, (id) => byId.get(id)?.at === "before");
    if (ids.length === 0) return undefined;
    const gloss = ids.map(meaning);
    if (gloss.some((g) => g === undefined)) return undefined;
    out.push({ pieces: [{ gloss: gloss as LeipzigPiece[] }] });
  }
  return out;
};
